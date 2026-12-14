"""Dev-only: train the tiny modern transformer used by the LLM X-ray widget (Track 9).

Not part of the site. Needs PyTorch (CPU). Fully seeded and deterministic.
Run from the repo root:   python3 tools/tiny-llm/train.py

Model (Llama / Qwen style, decoder-only, but tiny):
  word-level tokens over a 10-sentence corpus, every row = <bos> words . <eos>
  x0 = E[token]                           (no learned position table)
  2 x Pre-RMSNorm layer, d_model = 8, eps = 1e-5:
     a = RMSNorm(x) * g1
     GQA: 2 query heads x head_dim 4 share 1 key/value head (head_dim 4)
     RoPE on Q and K (pairs (0,1),(2,3); base 100 -> 1.0 and 0.1 rad per position); V not rotated
     causal softmax(q k^T / sqrt(4)) v  -> concat (8) @ Wo ;  x = x + that
     m = RMSNorm(x) * g2
     SwiGLU MLP 8 -> 24 -> 8: (SiLU(m Wg) * (m Wu)) Wd ;  x = x + that
  h = RMSNorm(x) * gf ; logits = h E^T     (output head tied to E), no biases anywhere

Writes:
  assets/tiny-llm/model.json       config, vocab, corpus, training summary, all weights of seed 0 (rounded to 6 dp)
  assets/tiny-llm/reference.json   torch float64 logits of the EXPORTED (rounded) weights + greedy generations
  js/llm/tiny-llm-weights.js       the same object as model.json, as an ES module (the site build copies js/ but not .json)
  tools/tiny-llm/train_log.txt     per-seed training results
"""
import json, math, os, time
import torch

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CORPUS = [
    "mars is a red planet .",
    "phobos is a moon of mars .",
    "deimos is a small moon of mars .",
    "the moon goes around the earth .",
    "the earth is a blue planet .",
    "jupiter is a big planet .",
    "io is a moon of jupiter .",
    "the sun is a hot star .",
    "mars goes around the sun .",
    "the earth goes around the sun .",
]
D, HQ, HKV, HD, FF, L = 8, 2, 1, 4, 24, 2
EPS, ROPE_BASE = 1e-5, 100.0
INV_FREQ = [ROPE_BASE ** (-2 * i / HD) for i in range(HD // 2)]  # [1.0, 0.1]
LR, STEPS = 1e-2, 3000
SEEDS = [0, 1, 2]
ROUND = 6
PROMPTS = ["mars is a", "phobos is a moon of", "the earth goes around the", "jupiter is",
           "io is a moon", "the sun is a", "deimos", "the moon"]
MAX_LEN = 16
torch.set_default_dtype(torch.float64)
torch.use_deterministic_algorithms(True)


def build():
    vocab = ["<bos>", "<eos>"]
    rows = []
    for s in CORPUS:
        w = s.split()
        for t in w:
            if t not in vocab:
                vocab.append(t)
        rows.append(["<bos>"] + w + ["<eos>"])
    return vocab, rows


def ambiguity_floor(rows):
    """Best possible loss/accuracy on the training targets for ANY model that sees the whole prefix:
    identical prefixes with different next words (e.g. after '<bos>') can't all be right."""
    from collections import Counter, defaultdict
    nxt = defaultdict(Counter)
    for r in rows:
        for t in range(1, len(r)):
            nxt[tuple(r[:t])][r[t]] += 1
    n = sum(sum(c.values()) for c in nxt.values())
    loss = -sum(k * math.log(k / sum(c.values())) for c in nxt.values() for k in c.values()) / n
    acc = sum(max(c.values()) for c in nxt.values()) / n
    return loss, acc, n


def rms(x, g):
    return x / torch.sqrt((x * x).mean(-1, keepdim=True) + EPS) * g


def rope(x, pos0=0):  # x: (..., T, 4)
    T = x.shape[-2]
    ang = torch.arange(pos0, pos0 + T, dtype=torch.float64)[:, None] * torch.tensor(INV_FREQ)[None, :]
    c, s = torch.cos(ang), torch.sin(ang)
    xe, xo = x[..., 0::2], x[..., 1::2]
    return torch.stack([xe * c - xo * s, xe * s + xo * c], -1).reshape(x.shape)


def init(V, seed):
    g = torch.Generator().manual_seed(seed)
    r = lambda *sh, sc: (torch.randn(*sh, generator=g) * sc).requires_grad_()
    P = {"E": r(V, D, sc=0.3), "gf": torch.ones(D, requires_grad=True)}
    for l in range(L):
        P[f"L{l}.g1"] = torch.ones(D, requires_grad=True)
        P[f"L{l}.Wq"] = r(D, HQ * HD, sc=D ** -0.5)
        P[f"L{l}.Wk"] = r(D, HKV * HD, sc=D ** -0.5)
        P[f"L{l}.Wv"] = r(D, HKV * HD, sc=D ** -0.5)
        P[f"L{l}.Wo"] = r(HQ * HD, D, sc=D ** -0.5)
        P[f"L{l}.g2"] = torch.ones(D, requires_grad=True)
        P[f"L{l}.Wg"] = r(D, FF, sc=D ** -0.5)
        P[f"L{l}.Wu"] = r(D, FF, sc=D ** -0.5)
        P[f"L{l}.Wd"] = r(FF, D, sc=FF ** -0.5)
    return P


def forward(P, X):  # X: (B, T) long -> logits (B, T, V)
    B, T = X.shape
    x = P["E"][X]
    mask = torch.triu(torch.full((T, T), float("-inf")), 1)
    for l in range(L):
        p = lambda k: P[f"L{l}.{k}"]
        a = rms(x, p("g1"))
        q = rope((a @ p("Wq")).view(B, T, HQ, HD).transpose(1, 2))      # (B, HQ, T, HD)
        k = rope((a @ p("Wk")).view(B, T, HKV, HD).transpose(1, 2))     # (B, 1, T, HD)
        v = (a @ p("Wv")).view(B, T, HKV, HD).transpose(1, 2)
        att = torch.softmax(q @ k.transpose(-1, -2) / math.sqrt(HD) + mask, -1)  # KV head broadcast = GQA
        o = (att @ v).transpose(1, 2).reshape(B, T, HQ * HD)
        x = x + o @ p("Wo")
        m = rms(x, p("g2"))
        x = x + (torch.nn.functional.silu(m @ p("Wg")) * (m @ p("Wu"))) @ p("Wd")
    return rms(x, P["gf"]) @ P["E"].T


def batch(vocab, rows):
    T = max(len(r) for r in rows) - 1
    X = torch.zeros(len(rows), T, dtype=torch.long)
    Y = torch.zeros(len(rows), T, dtype=torch.long)
    M = torch.zeros(len(rows), T)
    for i, r in enumerate(rows):
        ids = [vocab.index(w) for w in r]
        n = len(ids) - 1
        X[i, :n], Y[i, :n], M[i, :n] = torch.tensor(ids[:-1]), torch.tensor(ids[1:]), 1.0
    return X, Y, M


def evaluate(P, X, Y, M):
    with torch.no_grad():
        lg = forward(P, X)
        ce = torch.nn.functional.cross_entropy(lg.transpose(1, 2), Y, reduction="none")
        loss = float((ce * M).sum() / M.sum())
        acc = float(((lg.argmax(-1) == Y).double() * M).sum() / M.sum())
    return loss, acc


def greedy(P, vocab, ids):
    ids = list(ids)
    with torch.no_grad():
        while len(ids) < MAX_LEN:
            nxt = int(forward(P, torch.tensor([ids]))[0, -1].argmax())
            ids.append(nxt)
            if vocab[nxt] == "<eos>":
                break
    return ids


def main():
    vocab, rows = build()
    X, Y, M = batch(vocab, rows)
    floor_loss, ceil_acc, n_tgt = ambiguity_floor(rows)
    log_lines = []

    def log(s):
        print(s, flush=True)
        log_lines.append(s)

    log(f"torch {torch.__version__} cpu float64 | corpus {len(CORPUS)} sentences | vocab {len(vocab)} | targets {n_tgt}")
    log(f"best possible on these targets (identical prefixes, different next word): loss {floor_loss:.4f}, accuracy {ceil_acc:.4f}")
    results, exported = {}, None
    for seed in SEEDS:
        P = init(len(vocab), seed)
        opt = torch.optim.Adam(P.values(), lr=LR)
        sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, STEPS)
        t0 = time.time()
        for step in range(1, STEPS + 1):
            opt.zero_grad()
            lg = forward(P, X)
            ce = torch.nn.functional.cross_entropy(lg.transpose(1, 2), Y, reduction="none")
            loss = (ce * M).sum() / M.sum()
            loss.backward()
            opt.step()
            sched.step()
            if step % 1000 == 0:
                l_, a_ = evaluate(P, X, Y, M)
                log(f"seed {seed} step {step} loss {l_:.4f} acc {a_:.4f}")
        R = {k: torch.round(v.detach() * 10 ** ROUND) / 10 ** ROUND for k, v in P.items()}
        loss_f, acc_f = evaluate({k: v.detach() for k, v in P.items()}, X, Y, M)
        loss_r, acc_r = evaluate(R, X, Y, M)
        results[seed] = dict(loss=loss_f, acc=acc_f, loss_rounded=loss_r, acc_rounded=acc_r, seconds=time.time() - t0)
        log(f"seed {seed} FINAL loss {loss_f:.4f} acc {acc_f:.4f} ({round(acc_f * n_tgt)}/{n_tgt}) | "
            f"6-dp export: loss {loss_r:.4f} acc {acc_r:.4f} | {time.time() - t0:.1f}s")
        if seed == SEEDS[0]:
            exported = R
    ls = [results[s]["loss"] for s in SEEDS]
    acs = [results[s]["acc"] for s in SEEDS]
    mean = lambda a: sum(a) / len(a)
    log(f"ALL SEEDS n={len(SEEDS)}: loss {mean(ls):.4f} (min {min(ls):.4f}, max {max(ls):.4f}); "
        f"acc {mean(acs):.4f} (min {min(acs):.4f}, max {max(acs):.4f}); ceiling acc {ceil_acc:.4f}")

    nparam = sum(v.numel() for v in exported.values())
    config = dict(d_model=D, n_layers=L, q_heads=HQ, kv_heads=HKV, head_dim=HD, ffn=FF, eps=EPS,
                  rope_base=ROPE_BASE, rope_inv_freq=INV_FREQ, tied_head=True, biases=False,
                  norm="pre-RMSNorm", mlp="SwiGLU", max_len=MAX_LEN, params=nparam,
                  weight_layout="row vectors: y = x @ W (W is in x out)")
    model = dict(
        name="tiny-llm", note="Toy model trained by tools/tiny-llm/train.py (seed 0). Weights rounded to 6 decimals.",
        config=config, vocab=vocab, corpus=CORPUS,
        training=dict(seeds=SEEDS, steps=STEPS, optimizer=f"Adam lr {LR} cosine", targets=n_tgt,
                      best_possible_acc=round(ceil_acc, 6), best_possible_loss=round(floor_loss, 6),
                      per_seed={str(s): {k: round(v, 6) for k, v in r.items()} for s, r in results.items()}),
        weights={k: [round(x, ROUND) for x in v.flatten().tolist()] if v.dim() == 1 else
                 [[round(x, ROUND) for x in row] for row in v.tolist()] for k, v in exported.items()},
    )
    refs = []
    for ptxt in PROMPTS:
        ids = [vocab.index("<bos>")] + [vocab.index(w) for w in ptxt.split()]
        with torch.no_grad():
            lg = forward(exported, torch.tensor([ids]))[0]
        gen = greedy(exported, vocab, ids)
        refs.append(dict(prompt=ptxt, ids=ids, logits=[[float(f"{x:.10g}") for x in row] for row in lg.tolist()],
                         greedy_ids=gen, greedy_text=" ".join(vocab[i] for i in gen)))
        log(f"greedy: {ptxt!r} -> {' '.join(vocab[i] for i in gen)}")
    ref = dict(note="torch float64 forward of the exported (rounded) seed-0 weights", torch=torch.__version__,
               max_len=MAX_LEN, prompts=refs)

    os.makedirs(os.path.join(ROOT, "assets/tiny-llm"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "js/llm"), exist_ok=True)
    mj = json.dumps(model, separators=(",", ":"))
    with open(os.path.join(ROOT, "assets/tiny-llm/model.json"), "w") as f:
        f.write(mj)
    with open(os.path.join(ROOT, "assets/tiny-llm/reference.json"), "w") as f:
        f.write(json.dumps(ref, separators=(",", ":")))
    with open(os.path.join(ROOT, "js/llm/tiny-llm-weights.js"), "w") as f:
        f.write("/* GENERATED by tools/tiny-llm/train.py — same object as assets/tiny-llm/model.json. Do not edit. */\n"
                f"export default {mj};\n")
    with open(os.path.join(ROOT, "tools/tiny-llm/train_log.txt"), "w") as f:
        f.write("\n".join(log_lines) + "\n")
    log(f"params {nparam}; wrote assets/tiny-llm/model.json, reference.json, js/llm/tiny-llm-weights.js")


if __name__ == "__main__":
    main()
