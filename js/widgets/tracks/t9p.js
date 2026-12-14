/* LLM playgrounds (tokenizer, sampling, logit lens) — extra widgets. Only this part's author edits this file.
   To add one: import its class from the widget module (one folder up) and export it here as  'widget-name': WidgetClass.
   Configs (all fields optional):
     'tokenizer-playground': { text, merges, corpus, height, alt }        pure JS BPE trained in the browser
     'sampling-playground':  { prompt, temperature, topK, topP, height, alt }  data: assets/llm-data/sampling.json
     'logit-lens':           { prompt, height, alt }                        data: assets/llm-data/logit-lens.json
   The two data files come from tools/llm-data/export_qwen_data.py (Qwen2.5-0.5B-Instruct, offline). */
import { TokenizerPlaygroundWidget } from '../tokenizer-playground.js';
import { SamplingPlaygroundWidget } from '../sampling-playground.js';
import { LogitLensWidget } from '../logit-lens.js';

export default {
  'tokenizer-playground': TokenizerPlaygroundWidget,
  'sampling-playground': SamplingPlaygroundWidget,
  'logit-lens': LogitLensWidget,
};
