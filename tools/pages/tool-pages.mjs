/* Tool pages (LLM X-ray and the LLM playgrounds), plus the shared "tools" link lists used by the site footer and the
   home page. Imported by tools/build.mjs; zero dependencies.

   Each tool page mounts one widget by name (js/app.js → page "tool"). The widget modules are written separately
   (js/widgets/…); until a widget exists in js/widgets/index.js the page keeps its static fallback text and shows a
   short "not available yet" note — it never throws. When the build can see the widget (ctx.WIDGET_SRC[name]) it
   writes data-src/data-export so the page imports only that module, and reserves the widget height. */

/* every tool page of the site, in footer order. `page` = new page built here; others already exist in build.mjs */
export const TOOL_LINKS = [
  { path: 'llm-xray/', label: 'LLM X-ray' },
  { path: 'tokenizer-playground/', label: 'Tokenizer playground' },
  { path: 'llm-sampling-playground/', label: 'Sampling playground' },
  { path: 'logit-lens/', label: 'Logit lens' },
  { path: 'playground/', label: 'Linear algebra playground' },
  { path: 'python-sandbox/', label: 'Python sandbox' },
  { path: 'glossary/', label: 'Glossary' },
  { path: 'learn-llms-in-60-minutes/', label: 'Learn LLMs in 60 minutes' },
];

/* the four new tool pages. intro/see = what the learner will look at (concepts, not widget internals);
   fallback = the text shown until (or if) the widget mounts; lessons = related lesson ids from content/course.js */
const TOOLS = [
  {
    path: 'llm-xray/', widget: 'llm-xray', nav: 'xray', height: 720,
    title: 'LLM X-ray: See Inside a Tiny Transformer | Martian Academy',
    description: 'Follow one prompt through a real tiny transformer, step by step: tokens, embeddings, attention, the MLP and the final next-token probabilities.',
    h1: 'LLM X-ray: look inside a tiny transformer',
    lede: 'Type a short prompt and follow it through a small language model, one step at a time, until it gives a probability to every possible next token.',
    see: [
      ['Tokens', 'the prompt is cut into tokens, and each token becomes an integer ID.'],
      ['Embeddings', 'each ID picks one row of the embedding table: the token’s starting vector.'],
      ['Attention', 'every token compares its query with the keys of the tokens before it, turns the scores into weights with softmax, and mixes their values.'],
      ['The MLP', 'each token’s vector goes through a small feed-forward network on its own.'],
      ['The residual stream', 'each layer adds its result to the token’s running vector instead of replacing it.'],
      ['The prediction', 'the last vector becomes one score (logit) per vocabulary token, and softmax turns the scores into next-token probabilities.'],
    ],
    fallback: 'The interactive X-ray loads here. It shows each stage listed above, with the actual numbers of a small transformer.',
    alt: 'Interactive LLM X-ray: a tiny transformer’s tokens, vectors, attention weights and next-token probabilities.',
    lessons: ['llm-9-12-capstone', 'ai-8-2-attention', 'ai-8-3-transformer-block', 'llm-9-4-one-head', 'llm-9-5-residual-stream'],
  },
  {
    path: 'tokenizer-playground/', widget: 'tokenizer-playground', height: 520,
    title: 'LLM Tokenizer Playground: Text to Tokens | Martian Academy',
    description: 'Type any text and see how a tokenizer splits it into tokens and token IDs, the first step a large language model takes before it can read a prompt.',
    h1: 'Tokenizer playground: how LLMs split text into tokens',
    lede: 'A language model never sees letters or words, only token IDs. Type some text and watch where a tokenizer cuts it.',
    see: [
      ['Token boundaries', 'common words are often one token; rare words, names and numbers break into several pieces.'],
      ['Token IDs', 'each piece maps to an integer ID in the tokenizer’s vocabulary — that list of IDs is what the model reads.'],
      ['Counting tokens', 'context windows and API prices are measured in tokens, not words or characters.'],
    ],
    fallback: 'The interactive tokenizer loads here: type text and see its tokens and token IDs.',
    alt: 'Interactive tokenizer: text split into tokens with their IDs.',
    lessons: ['llm-9-1-tokenization', 'llm-9-2-embedding-table'],
  },
  {
    path: 'llm-sampling-playground/', widget: 'sampling-playground', height: 520,
    title: 'LLM Sampling Playground: Temperature, Top-k and Top-p',
    description: 'Change temperature, top-k and top-p and watch how a language model’s next-token probabilities change, and why one prompt can give different answers.',
    h1: 'Sampling playground: temperature, top-k and top-p',
    lede: 'A model does not output one word: it outputs a probability for every token. Sampling settings decide which one gets written.',
    see: [
      ['Temperature', 'divides the scores before softmax. Low values make the top token dominate; high values flatten the distribution.'],
      ['Top-k', 'keeps only the k most likely tokens and rescales their probabilities.'],
      ['Top-p (nucleus)', 'keeps the smallest set of likely tokens whose probabilities add up to p.'],
      ['Greedy decoding', 'always takes the most likely token, so the same prompt gives the same text every time.'],
    ],
    fallback: 'The interactive sampling playground loads here: move the temperature, top-k and top-p controls and watch the probabilities change.',
    alt: 'Interactive bar chart of next-token probabilities that changes with temperature, top-k and top-p.',
    lessons: ['llm-9-7-sampling', 'prob-6-3-softmax'],
  },
  {
    path: 'logit-lens/', widget: 'logit-lens', height: 560,
    title: 'Logit Lens: Watch an LLM’s Prediction Form | Martian Academy',
    description: 'Use the logit lens to read a transformer’s best guess for the next token after every layer, and see how the prediction forms as it moves up the model.',
    h1: 'Logit lens: watch the prediction form layer by layer',
    lede: 'The logit lens reads a model’s intermediate vectors as if each layer were the last one, so you can see when the final answer first appears.',
    see: [
      ['One row per layer', 'after each layer, the token’s vector in the residual stream is passed through the final normalization and output layer.'],
      ['Top guesses', 'each row shows which tokens that layer would predict, and how confident it is.'],
      ['Where the answer forms', 'early layers often guess something generic; the right token usually rises in later layers.'],
    ],
    fallback: 'The interactive logit lens loads here: a table of the model’s top next-token guesses after every layer.',
    alt: 'Interactive logit lens: the top next-token guesses of a transformer after each layer.',
    lessons: ['llm-9-11-inside', 'llm-9-5-residual-stream'],
  },
];

/* the home-page section: descriptive links to the LLM tools, the 60-minute path and Track 9 */
export function homeLlmSectionHTML({ href, esc, trackPath, track }) {
  const card = (p, t, d) => `<a class="tool-card" href="${href(p)}"><span class="tool-card-t">${esc(t)}</span><span class="tool-card-d">${esc(d)}</span></a>`;
  return `<section class="col llm-home" aria-labelledby="llm-home-h">
  <h2 class="sec" id="llm-home-h">Understand how LLMs work</h2>
  <p class="muted">Large language models are built from the same vectors, matrices and softmax this course teaches. See the whole machine, then learn each part.</p>
  <div class="tool-cards">
    ${card('llm-xray/', 'Open the LLM X-ray', 'Follow one prompt through a tiny transformer, from tokens to the next-word probabilities.')}
    ${card('learn-llms-in-60-minutes/', 'Learn how LLMs work in 60 minutes', 'A guided path of ten short steps, from the dot product to chat assistants.')}
    ${card(trackPath(track), `Track ${track.num}: ${track.title}`, 'Lesson by lesson: tokenizers, embeddings, attention, the MLP, sampling and training.')}
    ${card('tokenizer-playground/', 'Try the tokenizer playground', 'See how text is split into the tokens a language model actually reads.')}
    ${card('llm-sampling-playground/', 'Play with temperature, top-k and top-p', 'Watch how sampling settings change which word a model writes next.')}
    ${card('logit-lens/', 'Watch a prediction form with the logit lens', 'Read the model’s best guess after every layer.')}
  </div>
  <p class="more">New words? Look them up in the <a href="${href('glossary/')}">AI and LLM glossary</a>.</p>
</section>`;
}

/* the footer "Tools" column */
export const footerToolsHTML = ({ href, esc }) =>
  `<div><div class="lbl">Tools</div><ul>${TOOL_LINKS.map(t => `<li><a href="${href(t.path)}">${esc(t.label)}</a></li>`).join('')}</ul></div>`;

/* → [{ page, urlPath, lastmod }] */
export function buildToolPages(ctx) {
  const { layout, href, abs, esc, attrJSON, crumbsHTML, crumbsLD, ORG, M, lessonInfo, WIDGET_SRC, maxDate, existing } = ctx;
  return TOOLS.map(t => {
    const src = WIDGET_SRC[t.widget] || null;
    const cfg = { height: t.height, alt: t.alt };
    const related = t.lessons.map(id => {
      const l = lessonInfo(id);
      if (!l) throw new Error(`tool page ${t.path}: unknown lesson id "${id}"`);
      return l;
    });
    const others = TOOL_LINKS.filter(x => x.path !== t.path && x.path !== 'glossary/' && x.path !== 'learn-llms-in-60-minutes/');
    const body = `<div class="page wide-page tool-page">
<div class="col">
${crumbsHTML([['Home', '']])}
<h1 class="title">${esc(t.h1)}</h1>
<p class="lede">${esc(t.lede)}</p>
<h2 class="sec">What you will see</h2>
<dl class="tool-see">${t.see.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v[0].toUpperCase() + v.slice(1))}</dd></div>`).join('')}</dl>
</div>
<h2 class="sr-only">Interactive tool</h2>
<div class="tool-host" data-tool-widget="${esc(t.widget)}" data-config="${attrJSON(cfg)}"${src ? ` data-src="${esc(src[0])}" data-export="${esc(src[1])}" style="--wh:${M.widgetReserve(t.widget, cfg)}px"` : ''}>
  <div class="col w-fallback"><p>${esc(t.fallback)}</p><p class="tool-pending" data-tool-pending hidden>This interactive tool is not available yet. The list above describes what it will show, and the lessons below teach each idea.</p></div>
</div>
<div class="col">
<h2 class="sec">Learn each step</h2>
<ol class="lrows">${related.map(l => M.lessonRowHTML(l, ctx.BASE)).join('')}</ol>
<p class="more">More tools: ${others.map(x => `<a href="${href(x.path)}">${esc(x.label)}</a>`).join(' · ')}. New words: <a href="${href('glossary/')}">glossary</a>. Short on time: <a href="${href('learn-llms-in-60-minutes/')}">learn how LLMs work in 60 minutes</a>.</p>
</div>
</div>`;
    const jsonld = [
      {
        '@context': 'https://schema.org', '@type': 'WebApplication', name: t.h1, description: t.description, url: abs(t.path),
        applicationCategory: 'EducationalApplication', operatingSystem: 'Any (runs in a web browser)', browserRequirements: 'Requires JavaScript',
        isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, inLanguage: 'en', publisher: ORG,
      },
      crumbsLD([['Home', ''], [t.h1.split(':')[0], t.path]]),
    ];
    const page = layout({
      file: `${t.path}index.html`, urlPath: t.path, page: 'tool', nav: t.nav || '', title: t.title, description: t.description,
      body, jsonld, css: ['js/widgets/widgets.css', 'css/llm-pages.css'],
    });
    return { page, urlPath: t.path, lastmod: maxDate(existing(['tools/pages/tool-pages.mjs', src && `js/widgets/${src[0]}`])) };
  });
}
