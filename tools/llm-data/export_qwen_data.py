"""Export real next-token data from Qwen2.5-0.5B-Instruct for the Track 9 playground widgets (dev-only).

Writes two JSON files read by the browser widgets:
  assets/llm-data/sampling.json    'sampling-playground': top-50 next tokens (logit + probability) for 6 prompts
  assets/llm-data/logit-lens.json  'logit-lens': top-5 guesses at every layer (embedding + 24 blocks) for 4 prompts

How it works
  * The model and tokenizer are loaded ONLY from the local Hugging Face cache (local_files_only=True and
    HF_HUB_OFFLINE=1), so nothing is downloaded. If the model is not cached, loading fails and the script stops.
  * Prompts are fed as raw text (no chat template, no special tokens added; Qwen adds no BOS token).
  * Everything runs on the CPU in float32, so the numbers are reproducible on the same library versions.
    The JSON contains no timestamps, so re-running gives byte-identical files (same versions, same machine type).
  * Logit lens: forward hooks capture the residual stream after the embedding and after every decoder block
    (before the final norm). Each one is read out exactly like the last layer is: final RMSNorm, then the
    unembedding (lm_head). For the last block this must reproduce the model's own logits; the script checks it
    and stops if the difference is larger than 1e-3.

Run (from the repository root):
  HF_HUB_OFFLINE=1 /path/to/python tools/llm-data/export_qwen_data.py
Versions used for the committed data are written into both JSON files ("meta").
"""
from __future__ import annotations

import json
import math
import os
import platform
import sys
import time
from pathlib import Path
from typing import Any, Dict, List

os.environ.setdefault("HF_HUB_OFFLINE", "1")  # never reach the network, even if the caller forgot

import torch  # noqa: E402
import tokenizers  # noqa: E402
import transformers  # noqa: E402
from huggingface_hub import hf_hub_download  # noqa: E402
from transformers import AutoModelForCausalLM, AutoTokenizer  # noqa: E402

MODEL_ID = "Qwen/Qwen2.5-0.5B-Instruct"
LICENSE = "Apache-2.0"
ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "assets" / "llm-data"

SAMPLING_PROMPTS = [
    "The capital of France is",
    "Once upon a time",
    "2 + 2 =",
    "The best programming language is",
    "I feel",
    "The sky is",
]
LENS_PROMPTS = [
    "The capital of France is",
    "Water is made of hydrogen and",
    "One, two, three, four,",
    "The opposite of hot is cold. The opposite of big is",
]
TOP_SAMPLING = 50
TOP_LENS = 5


def bytes_to_unicode() -> Dict[int, str]:
    """GPT-2 byte-level BPE alphabet: each of the 256 bytes is shown as one printable unicode character.

    Qwen2 uses the same mapping, so its token strings (e.g. 'ĠParis') can be turned back into raw bytes.
    """
    bs = list(range(ord("!"), ord("~") + 1)) + list(range(ord("¡"), ord("¬") + 1)) + list(range(ord("®"), ord("ÿ") + 1))
    cs = bs[:]
    n = 0
    for b in range(256):
        if b not in bs:
            bs.append(b)
            cs.append(256 + n)
            n += 1
    return dict(zip(bs, (chr(c) for c in cs)))


BYTE_DECODER = {c: b for b, c in bytes_to_unicode().items()}


def sig(x: float, digits: int = 4) -> float:
    """Round to a number of significant digits (keeps tiny probabilities non-zero)."""
    return float(f"{x:.{digits}g}")


class TokenTable:
    """Readable text for each token id: raw bytes decoded as UTF-8; partial characters are marked."""

    def __init__(self, tokenizer: Any) -> None:
        self.tok = tokenizer
        self.cache: Dict[int, Dict[str, Any]] = {}

    def info(self, tid: int) -> Dict[str, Any]:
        if tid in self.cache:
            return self.cache[tid]
        piece = self.tok.convert_ids_to_tokens(tid)
        if piece in self.tok.all_special_tokens or any(ch not in BYTE_DECODER for ch in piece):
            entry: Dict[str, Any] = {"text": piece, "special": True}
        else:
            raw = bytes(BYTE_DECODER[ch] for ch in piece)
            try:
                entry = {"text": raw.decode("utf-8")}
            except UnicodeDecodeError:
                # part of a multi-byte character (e.g. one byte of an emoji): keep the bytes visible
                entry = {"text": raw.decode("utf-8", errors="replace"), "bytes": raw.hex(" ")}
        self.cache[tid] = entry
        return entry


def load() -> tuple[Any, Any, str]:
    tok = AutoTokenizer.from_pretrained(MODEL_ID, local_files_only=True)
    model = AutoModelForCausalLM.from_pretrained(MODEL_ID, local_files_only=True, dtype=torch.float32)
    model.eval()
    # the cached snapshot folder is named after the exact Hub commit of the weights
    revision = Path(hf_hub_download(MODEL_ID, "config.json", local_files_only=True)).parent.name
    return tok, model, revision


def encode(tok: Any, text: str) -> List[int]:
    return [int(i) for i in tok.encode(text, add_special_tokens=False)]


@torch.no_grad()
def forward_with_residuals(model: Any, ids: List[int]) -> tuple[torch.Tensor, List[torch.Tensor]]:
    """One forward pass. Returns the model's logits [T, V] and the residual stream [T, D] after the embedding
    and after each decoder block (len = n_layers + 1), captured with forward hooks (pre final norm)."""
    base = model.model
    store: List[torch.Tensor] = []
    handles = [base.embed_tokens.register_forward_hook(lambda _m, _i, out: store.append(out[0].detach().clone()))]
    for layer in base.layers:
        handles.append(layer.register_forward_hook(
            lambda _m, _i, out: store.append((out[0] if isinstance(out, tuple) else out)[0].detach().clone())))
    try:
        logits = model(torch.tensor([ids]), use_cache=False).logits[0].float()
    finally:
        for h in handles:
            h.remove()
    if len(store) != len(base.layers) + 1:
        raise RuntimeError(f"captured {len(store)} residual states, expected {len(base.layers) + 1}")
    return logits, store


@torch.no_grad()
def lens_logits(model: Any, h: torch.Tensor) -> torch.Tensor:
    """Logit lens read-out: final RMSNorm, then the unembedding."""
    return model.lm_head(model.model.norm(h)).float()


def entropy_bits(p: torch.Tensor) -> float:
    p = p[p > 0]
    return float(-(p * torch.log2(p)).sum())


def meta_block(revision: str, model: Any, extra: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "model": MODEL_ID, "revision": revision, "license": LICENSE,
        "layers": int(model.config.num_hidden_layers), "vocab_size": int(model.config.vocab_size),
        "torch": torch.__version__, "transformers": transformers.__version__, "tokenizers": tokenizers.__version__,
        "python": platform.python_version(), "dtype": "float32", "device": "cpu",
        "prompt_format": "raw text, no chat template, no special tokens",
        "generator": "tools/llm-data/export_qwen_data.py", **extra,
    }


def export_sampling(tok: Any, model: Any, table: TokenTable, revision: str) -> Dict[str, Any]:
    prompts = []
    for text in SAMPLING_PROMPTS:
        ids = encode(tok, text)
        logits, _ = forward_with_residuals(model, ids)
        last = logits[-1]
        p = torch.softmax(last, dim=-1)
        top = torch.topk(last, TOP_SAMPLING)
        tokens = []
        for lg, tid in zip(top.values.tolist(), top.indices.tolist()):
            tokens.append({"id": int(tid), **table.info(int(tid)), "logit": round(float(lg), 3), "p": sig(float(p[tid]), 4)})
        mass = float(p[top.indices].sum())
        prompts.append({
            "prompt": text,
            "prompt_tokens": [table.info(i)["text"] for i in ids],
            "top50_mass": round(mass, 5),
            "entropy_bits_full_vocab": round(entropy_bits(p), 4),
            "tokens": tokens,
        })
        t3 = ", ".join(f"{t['text']!r} {t['p']:.4f}" for t in tokens[:3])
        print(f"[sampling] {text!r}: top-50 mass {mass:.4f}, entropy {entropy_bits(p):.3f} bits; top-3 {t3}")
    return {"meta": meta_block(revision, model, {"top_k_stored": TOP_SAMPLING,
            "note": "p = softmax over the FULL vocabulary at temperature 1; only the top 50 tokens are stored"}),
            "prompts": prompts}


def export_lens(tok: Any, model: Any, table: TokenTable, revision: str) -> Dict[str, Any]:
    prompts = []
    for text in LENS_PROMPTS:
        ids = encode(tok, text)
        logits, resid = forward_with_residuals(model, ids)
        final_check = float((lens_logits(model, resid[-1]) - logits).abs().max())
        if final_check > 1e-3:
            raise RuntimeError(f"logit lens of the last block differs from model logits by {final_check}")
        answer = int(torch.argmax(logits[-1]))
        used: Dict[int, Dict[str, Any]] = {}
        layers = []  # layers[l][t] = [[id, p], ...] top-5 at position t after layer l (0 = embedding)
        answer_p, answer_rank = [], []
        for h in resid:
            probs = torch.softmax(lens_logits(model, h), dim=-1)  # [T, V]
            row = []
            for t in range(len(ids)):
                top = torch.topk(probs[t], TOP_LENS)
                row.append([[int(i), sig(float(v), 4)] for v, i in zip(top.values.tolist(), top.indices.tolist())])
                for i in top.indices.tolist():
                    used[int(i)] = table.info(int(i))
            layers.append(row)
            pa = probs[-1, answer]
            answer_p.append(sig(float(pa), 4))
            answer_rank.append(int((probs[-1] > pa).sum()) + 1)
        used[answer] = table.info(answer)
        for i in ids:
            used[i] = table.info(i)
        prompts.append({
            "prompt": text,
            "input_ids": ids,
            "answer_id": answer,
            "answer_p": answer_p,
            "answer_rank": answer_rank,
            "layers": layers,
            "tokens": {str(k): v for k, v in sorted(used.items())},
            "final_check_max_abs_diff": sig(final_check, 3),
        })
        first = next((l for l, r in enumerate(answer_rank) if r == 1), None)
        print(f"[lens] {text!r}: answer {table.info(answer)['text']!r} final p {answer_p[-1]:.4f}; "
              f"first layer where it is top-1: {first}; p by layer 0/12/20/22/24: "
              f"{answer_p[0]:.2g}/{answer_p[12]:.2g}/{answer_p[20]:.2g}/{answer_p[22]:.2g}/{answer_p[24]:.4f}; "
              f"last-block check {final_check:.2e}")
    return {"meta": meta_block(revision, model, {"top_k_stored": TOP_LENS,
            "method": "logit lens: lm_head(final_rmsnorm(residual after layer l)); layer 0 = embedding output",
            "layers_stored": int(model.config.num_hidden_layers) + 1}),
            "prompts": prompts}


def write(name: str, data: Dict[str, Any]) -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    path = OUT_DIR / name
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    path.write_text(text + "\n", encoding="utf-8")
    size = path.stat().st_size
    print(f"wrote {path.relative_to(ROOT)} ({size:,} bytes)")
    return size


def main() -> int:
    t0 = time.perf_counter()
    torch.manual_seed(0)
    tok, model, revision = load()
    print(f"loaded {MODEL_ID} rev {revision} in {time.perf_counter() - t0:.1f}s | torch {torch.__version__}, "
          f"transformers {transformers.__version__}, python {platform.python_version()}")
    table = TokenTable(tok)
    total = write("sampling.json", export_sampling(tok, model, table, revision))
    total += write("logit-lens.json", export_lens(tok, model, table, revision))
    print(f"total {total:,} bytes; runtime {time.perf_counter() - t0:.1f}s")
    if total >= 400_000:
        print("ERROR: data is larger than the 400 KB budget", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
