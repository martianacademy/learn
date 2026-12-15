/* /preface/ — "Start here": what an LLM is, and why understanding one needs linear algebra, calculus, probability and
   ML basics. Imported by tools/build.mjs; zero dependencies. Not a lesson: it is not in content/course.js, so it never
   counts toward progress ("N/62 done"). The course tree lists it above Track 1; its Next is the optional Python & NumPy
   primer (tools/pages/primer.mjs), whose Next is lesson 1.1.

   Every number on the page comes from a checked source (kept in sync with the lessons):
   - next-token probabilities for "The capital of France is": assets/llm-data/sampling.json (Qwen2.5-0.5B-Instruct,
     softmax over the full vocabulary at T = 1): " Paris" 0.3022, " ______" 0.1232, ":\n" 0.06598, ":\n\n" 0.05826;
     the same 30.2% is quoted in lesson 9.11
   - Qwen2.5-0.5B: 494,032,768 weights, 24 layers, vectors of 896 numbers, vocabulary 151,936 (lessons 9.2, 9.11, 9.12)
   - tiny X-ray model: 1,768 weights, 19 stages, 24-token vocabulary (lessons 9.9, 9.12)
   - cross-entropy uses the natural log, −ln p (lessons 6.4, 9.9): −ln 0.302 ≈ 1.20, −ln 0.9 ≈ 0.11
   - track lesson counts and minutes: computed from content/course.js at build time */

import { PRIMER_PATH, PRIMER_LABEL } from './primer.mjs';

export const PREFACE_PATH = 'preface/';
export const PREFACE_LABEL = 'Introduction';

/* one line per track: what it is and why an LLM needs it (keyed by track slug; the build fails if a track is missing) */
const WHY = {
  foundations: 'Numbers, graphs and straight lines. The warm-up that every later idea is written in.',
  vectors: 'Lists of numbers and the dot product. An LLM stores the meaning of every token as a vector and measures similarity with dot products.',
  matrices: 'Tables of numbers that transform vectors. Every layer of an LLM is matrix × vector.',
  'linear-algebra-for-ml': 'Least squares, eigenvectors, SVD, PCA and tensor shapes: the linear algebra machine learning uses every day.',
  'calculus-for-ml': 'Slopes and gradients. This is how a model learns: nudge every number to make fewer mistakes.',
  'probability-for-ml': 'Averages, distributions, softmax and cross-entropy. An LLM answers with a probability for every possible next token.',
  'machine-learning': 'Data, models, loss and the training loop. You train real models in the browser, including a small neural network.',
  'modern-ai': 'Embeddings, attention and a tiny transformer: the parts of an LLM, built from what you learned.',
  'how-llms-work': 'Tokens, attention, the MLP, sampling, training and chat models, traced through a real tiny transformer.',
};

const pct = p => `${(100 * p).toFixed(1)}%`;
const NEXT = [ // [label shown, probability] — assets/llm-data/sampling.json
  ['“ Paris”', 0.3022],
  ['“ ______” (a blank to fill in)', 0.1232],
  ['“:” then a new line', 0.06598],
  ['“:” then a blank line', 0.05826],
];
const VOCAB = 151936;

function body({ href, esc, COURSE, lessonPath, minutes, PRIMER_MIN }) {
  const first = COURSE.tracks[0].lessons[0];
  const rest = 1 - NEXT.reduce((a, [, p]) => a + p, 0);
  const bars = [...NEXT, [`all other ${(VOCAB - NEXT.length).toLocaleString('en-US')} tokens together`, rest]];
  const total = COURSE.tracks.flatMap(t => t.lessons).reduce((a, l) => a + l.minutes, 0);
  const nLessons = COURSE.tracks.reduce((a, t) => a + t.lessons.length, 0);
  const hours = Math.round(total / 60);
  const roadmap = COURSE.tracks.map(t => {
    if (!WHY[t.slug]) throw new Error(`preface: no road-map line for track "${t.slug}"`);
    const m = t.lessons.reduce((a, l) => a + l.minutes, 0);
    return `<li><a href="${href(`tracks/${t.slug}/`)}"><span class="tn">${t.num}</span><span class="tt">${esc(t.title)}<small>${esc(WHY[t.slug])}</small></span><span class="tc">${t.lessons.length} lessons · ${m} min</span></a></li>`;
  }).join('\n  ');

  return `<article class="preface">
<header class="lesson-head col">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${href('')}">Home</a><span aria-hidden="true">/</span><a href="${href('course/')}">Course</a></nav>
  <h1><span class="lnum">Start here</span>What is an LLM, and what math do you need to understand it?</h1>
  <div class="lesson-meta"><span>Introduction</span><span>${minutes} min read</span><span>no exercises</span></div>
  <p class="lede">You want to understand how ChatGPT, Claude or Gemini work. So why does this course start with numbers and straight lines? This page answers that in plain words: what an LLM is, what is inside it, and which piece of math explains which part.</p>
</header>
<div class="lesson-body">

<div class="blk blk-text col">
<h2 id="before-you-start">Before you start</h2>
<ul>
  <li><b>What you need:</b> school arithmetic (adding, multiplying, fractions, negative numbers) and a web browser. Nothing to install.</li>
  <li><b>Python is optional.</b> Almost every lesson has a small Python task, but you finish a lesson with its practice problems and quiz alone. Every lesson can be completed without writing any code; the code tasks are a bonus.</li>
  <li><b>Want to try the code tasks?</b> If you have never programmed, read the <a href="${href(PRIMER_PATH)}">Python &amp; NumPy primer</a> first${PRIMER_MIN ? ` (about ${PRIMER_MIN} minutes)` : ''}. It teaches just enough Python and NumPy, from zero, with examples you run right in your browser.</li>
</ul>
</div>

<div class="blk blk-text col">
<h2 id="what-is-an-llm">1. What an LLM is</h2>
<p>An <b>LLM</b> (large language model) is a computer program that reads some text and guesses what comes next. ChatGPT, Claude, Gemini and Qwen are all LLMs.</p>
<p>It does not guess a whole answer at once. It guesses one small piece of text, called a <b>token</b> (a word or a part of a word). Then it adds that token to the text and guesses the next one. Again and again. A long answer is just many of these small guesses in a row.</p>
<p>Here is a real example. We gave the text <span class="m">The capital of France is</span> to Qwen2.5-0.5B, a small open LLM. Before writing anything, it gives every possible next token a chance. These are its top four:</p>
</div>

<figure class="blk col pf-fig">
  <div class="pf-prompt">The capital of France is <span class="pf-cursor" aria-hidden="true">▍</span></div>
  <ol class="pf-bars">${bars.map(([label, p], i) => `<li class="${i === bars.length - 1 ? 'rest' : ''}"><span class="pf-l">${label}</span><span class="pf-b"><span style="width:${(100 * p).toFixed(1)}%"></span></span><span class="pf-p">${pct(p)}</span></li>`).join('')}</ol>
  <figcaption>Real next-token chances from Qwen2.5-0.5B-Instruct (as plain text, no chat). “Paris” wins, but it gets only 30.2%. The model also thinks the text might be a fill-in-the-blank exercise. The chances of all ${VOCAB.toLocaleString('en-US')} tokens add up to 100%.</figcaption>
</figure>

<div class="blk blk-text col">
<p>That is the whole job: <b>turn text into chances for the next token, pick one, repeat.</b> Everything else on this page is about how it computes those chances, and how it learned to make them good.</p>

<h2 id="only-numbers">2. Inside, there are only numbers</h2>
<p>A computer cannot work with words directly. So an LLM turns everything into numbers:</p>
<ul>
  <li><b>Each token becomes a list of numbers</b>, called a <b>vector</b>. In Qwen2.5-0.5B every token becomes a list of 896 numbers.</li>
  <li><b>What the model knows is stored in big tables of numbers</b>, called <b>matrices</b>. All these stored numbers together are the model’s <b>weights</b> (also called parameters).</li>
  <li><b>Answering means doing arithmetic</b>: multiplying and adding those numbers, layer after layer, until a chance comes out for every possible next token.</li>
</ul>
</div>

<figure class="blk col pf-fig">
  <ol class="pf-flow" aria-label="From text to the next token">
    <li><b>Text</b><span>The capital of France is</span></li>
    <li><b>Tokens</b><span>The · capital · of · France · is</span></li>
    <li><b>Vectors</b><span>one list of 896 numbers per token</span></li>
    <li class="hot"><b>24 layers</b><span>matrix × vector, again and again</span></li>
    <li><b>Chances</b><span>one per token, ${VOCAB.toLocaleString('en-US')} in all</span></li>
    <li><b>Next token</b><span>“ Paris”</span></li>
  </ol>
  <figcaption>The path of one guess through Qwen2.5-0.5B. Track 9 follows exactly this path, step by step.</figcaption>
</figure>

<div class="blk blk-text col">
<p>How many numbers? Qwen2.5-0.5B, one of the smaller LLMs, has <b>494,032,768</b> weights: about half a billion. The big chat models have far more. But the kind of work is the same: multiply and add.</p>
<p>So to understand an LLM, you need to understand what these numbers mean and how they are combined. That is exactly what the math in this course is for.</p>

<h2 id="why-linear-algebra">3. Why linear algebra</h2>
<p><b>Linear algebra</b> is the math of vectors (lists of numbers) and matrices (tables of numbers). It is the language an LLM is written in.</p>
<p><b>A vector can hold meaning.</b> During training, tokens that are used in similar ways end up with similar vectors. A small picture helps. Below are made-up vectors with just 2 numbers each, so we can draw them as arrows:</p>
</div>

<figure class="blk col pf-fig pf-vec">
  <svg viewBox="-40 -150 260 175" role="img" aria-label="Three arrows from the origin: cat (3, 1) and kitten (3, 2) point in almost the same direction; car (−1, 3) points at a right angle to cat.">
    <line class="ax" x1="-40" y1="0" x2="215" y2="0"/><line class="ax" x1="0" y1="20" x2="0" y2="-148"/>
    <line class="v1" x1="0" y1="0" x2="120" y2="-40"/><text x="126" y="-30">cat (3, 1)</text>
    <line class="v2" x1="0" y1="0" x2="120" y2="-80"/><text x="126" y="-82">kitten (3, 2)</text>
    <line class="v3" x1="0" y1="0" x2="-40" y2="-120"/><text x="-30" y="-128">car (−1, 3)</text>
    <circle class="d1" cx="120" cy="-40" r="3.5"/><circle class="d2" cx="120" cy="-80" r="3.5"/><circle class="d3" cx="-40" cy="-120" r="3.5"/>
  </svg>
  <figcaption>Made-up 2-number vectors (real ones in Qwen2.5-0.5B have 896 numbers). “cat” and “kitten” point almost the same way; “car” points somewhere else.</figcaption>
</figure>

<div class="blk blk-text col">
<p><b>The dot product says “how similar”.</b> Multiply the matching numbers and add them up. Big result: similar. Zero: unrelated.</p>
<ul>
  <li>cat · kitten = 3·3 + 1·2 = <b>11</b> (similar)</li>
  <li>cat · car = 3·(−1) + 1·3 = <b>0</b> (unrelated)</li>
</ul>
<p><b>Matrix × vector is what every layer does.</b> A matrix takes a vector and turns it into a new vector. For example:</p>
</div>

<div class="blk blk-math col">
  <div class="formula"><table class="mat"><tbody><tr><td>2</td><td>0</td></tr><tr><td>1</td><td>1</td></tr></tbody></table> × <table class="mat"><tbody><tr><td>3</td></tr><tr><td>1</td></tr></tbody></table> = <table class="mat"><tbody><tr><td>2·3 + 0·1</td></tr><tr><td>1·3 + 1·1</td></tr></tbody></table> = <table class="mat"><tbody><tr><td>6</td></tr><tr><td>4</td></tr></tbody></table></div>
  <div class="formula-cap">Each new number is a dot product: one row of the matrix with the vector.</div>
</div>

<div class="blk blk-text col">
<p>An LLM does exactly this, only with much bigger matrices (hundreds or thousands of rows and columns) and millions of times per answer. It is well known that almost all the computing time inside an LLM is spent multiplying matrices. That is why LLMs run on graphics cards (GPUs), which are built to multiply matrices fast.</p>
<p><b>Attention</b>, the famous part of a transformer (the design that LLMs use), is also linear algebra. To decide which earlier words matter for the current word, the model takes dot products between their vectors, turns those scores into chances with <b>softmax</b> (section 5), and mixes the vectors by those chances.</p>
<p>You learn all of this in Tracks 2 to 4: vectors, the dot product, matrices and the tools machine learning uses every day.</p>

<h2 id="why-calculus">4. Why calculus</h2>
<p>Where do the half a billion numbers come from? Nobody writes them by hand. The model <b>learns</b> them.</p>
<p>Learning works like this. Start with random numbers. Show the model some text and let it guess each next token. Measure how wrong the guesses were. Then <b>nudge every number a tiny bit</b> in the direction that makes the mistake smaller. Repeat this many, many times.</p>
<p>The hard part is knowing which way to nudge each number. <b>Calculus</b> answers that. The <b>derivative</b> (the slope) tells you how the mistake changes when you change one number a little. The <b>gradient</b> is the list of these slopes, one for every number. Moving each number a small step against its slope is called <b>gradient descent</b>.</p>
<p>A tiny example. Say the mistake is <span class="m">(w − 3)²</span> and we start at <span class="m">w = 0</span>. The mistake is 9. The slope there is <span class="m">2·(w − 3) = −6</span>: negative, so making <span class="m">w</span> bigger lowers the mistake. Take a step of 0.1 × 6: now <span class="m">w = 0.6</span> and the mistake is 5.76. Keep stepping and <span class="m">w</span> gets closer and closer to 3. An LLM does the same thing for all of its weights at once.</p>
<p>Track 5 teaches just enough calculus for this: slopes, derivative rules, the gradient and gradient descent.</p>

<h2 id="why-probability">5. Why probability</h2>
<p>An LLM never says “the answer is Paris” for sure. It gives a <b>probability</b> (a chance between 0 and 1) to every possible next token, like the bars at the top of this page. So you need a little probability to read what it says.</p>
<ul>
  <li><b>Softmax</b> turns a list of scores into chances that are all positive and add up to 1. The last step of every LLM is a softmax.</li>
  <li><b>Cross-entropy</b> measures how wrong a guess was. If the right next token got chance <span class="m">p</span>, the mistake is <span class="m">−ln p</span>. When the model gave “ Paris” 30.2%, the mistake is <span class="m">−ln 0.302 ≈ 1.20</span>. If it had given 90%, the mistake would be only <span class="m">−ln 0.9 ≈ 0.11</span>. Training makes this number small. This is the “mistake” from section 4.</li>
  <li><b>Sampling and temperature</b>: the model does not always pick the top token. It can draw one at random according to the chances. A low <b>temperature</b> makes the top choice even more likely (safer, more repetitive); a high temperature spreads the chances out (more varied, more surprising).</li>
</ul>
<p>Track 6 covers averages, distributions, softmax and cross-entropy.</p>

<h2 id="why-ml-basics">6. Why machine learning basics</h2>
<p>An LLM is one example of <b>machine learning</b>: a program that learns from examples instead of being told the rules. Every machine learning project has the same parts:</p>
<ul>
  <li><b>Data</b>: the examples. For an LLM, a huge amount of text.</li>
  <li><b>Model</b>: a formula with adjustable numbers (the weights).</li>
  <li><b>Loss</b>: one number that says how wrong the model is on the data (for an LLM, the cross-entropy above).</li>
  <li><b>Training loop</b>: guess, measure the loss, nudge the weights with gradient descent, repeat.</li>
  <li><b>Overfitting</b>: a model can memorise its training examples and still fail on new ones, like a student who learns the answers to last year’s test by heart. That is why we always test a model on data it has never seen.</li>
</ul>
<p>Track 7 teaches these with small models you train yourself, in your browser, from a straight-line fit up to a small neural network. A neural network is many layers of matrix × vector with a simple bend between them. An LLM is a very large neural network.</p>

<h2 id="road-map">7. The road map</h2>
<p>Here is the whole course: ${COURSE.tracks.length} tracks, ${nLessons} lessons, about ${hours} hours in total (${total.toLocaleString('en-US')} minutes). Each track builds on the ones before it.</p>
</div>

<div class="blk col">
<ol class="path pf-road">
  ${roadmap}
</ol>
</div>

<div class="blk blk-text col">
<p>Already know some of it? Skip ahead: the <a href="${href('course/')}">course map</a> shows every lesson.</p>

<h2 id="what-you-need">8. What you need</h2>
<ul>
  <li><b>Only school arithmetic.</b> Adding, multiplying, fractions and negative numbers. Lesson 1.1 even reviews those.</li>
  <li><b>A browser. Nothing to install.</b> Graphs, tools and even Python with NumPy run inside this page. Python downloads once (about 9 MB) the first time you press Run, then stays cached.</li>
  <li><b>No account.</b> Your progress is saved in this browser, on your device. Another browser or device starts fresh.</li>
  <li><b>Practice is there to help you.</b> Every practice problem is checked instantly. Stuck? Open the hint. Still stuck? Show the step-by-step solution, then try the next one. A skill counts as mastered after 3 first-try correct answers in a row. The <a href="${href('practice/')}">practice page</a> has every skill.</li>
  <li><b>Play with the tools.</b> The <a href="${href('playground/')}">linear algebra playground</a>, the <a href="${href('python-sandbox/')}">Python sandbox</a>, the <a href="${href('llm-xray/')}">LLM X-ray</a> and the <a href="${href('glossary/')}">glossary</a> of new words are open any time.</li>
</ul>

<h2 id="honest-note">9. An honest note</h2>
<p>You will not build ChatGPT here. Real chat models are trained on enormous amounts of text with thousands of GPUs, and that takes a team and a lot of money.</p>
<p>What you will get is understanding. By lesson 9.12 you can take one real prediction of a tiny transformer (1,768 weights, small enough to show every number) and follow it through all 19 stages, from the input tokens to the final chance of the next token, and say what every number does. Qwen2.5-0.5B runs the same 19 stages; only the sizes are bigger. After that, an LLM is no longer magic. It is math you know.</p>
<p>Ready? Start with <a href="${href(lessonPath(first))}">lesson ${esc(first.num)}: ${esc(first.title)}</a>. Want to do the optional code tasks too? Read the <a href="${href(PRIMER_PATH)}">Python &amp; NumPy primer</a> first.</p>
</div>

</div>
<footer class="lesson-foot col">
  <nav class="pager" aria-label="Lessons">
    <span></span>
    <a class="pager-link next" href="${href(PRIMER_PATH)}"><span class="lbl">Next (optional)</span><span>${esc(PRIMER_LABEL)}</span></a>
  </nav>
  <p class="more"><a href="${href('course/')}">Course map</a> · <a href="${href('practice/')}">Practice problems</a> · <a href="${href('glossary/')}">Glossary</a></p>
</footer>
</article>`;
}

/* "On this page" entries (ids match the h2s above) */
export const PREFACE_TOC = [
  ['before-you-start', 'Before you start'], ['what-is-an-llm', 'What an LLM is'], ['only-numbers', 'Inside, only numbers'], ['why-linear-algebra', 'Why linear algebra'],
  ['why-calculus', 'Why calculus'], ['why-probability', 'Why probability'], ['why-ml-basics', 'Why ML basics'],
  ['road-map', 'The road map'], ['what-you-need', 'What you need'], ['honest-note', 'An honest note'],
].map(([id, html]) => ({ id, html, level: 1 }));

const plainWords = html => html.replace(/<(svg|style|script)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').split(/\s+/).filter(w => /[A-Za-z0-9]/.test(w)).length;

/* reading time from the page text at 200 words per minute (so the home link and the page never disagree) */
export function prefaceMinutes(ctx) {
  return Math.max(1, Math.round(plainWords(body({ ...ctx, minutes: 0 })) / 200));
}

export function buildPrefacePage(ctx) {
  const { layout, abs, crumbsLD, ORG, fileDate } = ctx;
  const minutes = prefaceMinutes(ctx);
  const html = body({ ...ctx, minutes });
  for (const { id } of PREFACE_TOC) if (!html.includes(`id="${id}"`)) throw new Error(`preface: TOC id "${id}" has no heading`);
  const title = 'What Is an LLM, and What Math Do You Need? | Martian Academy';
  const description = 'New to AI? What a large language model (LLM) is, in plain words, and why understanding one needs linear algebra, calculus, probability and ML basics.';
  const page = layout({
    file: `${PREFACE_PATH}index.html`, urlPath: PREFACE_PATH, page: 'preface', nav: 'course', ogType: 'article',
    title, description, body: html, css: ['css/preface.css'],
    tree: { preface: true }, toc: PREFACE_TOC,
    jsonld: [
      {
        '@context': 'https://schema.org', '@type': 'LearningResource', name: 'What is an LLM, and what math do you need to understand it?', description,
        url: abs(PREFACE_PATH), learningResourceType: 'introduction', educationalLevel: 'Beginner', timeRequired: `PT${minutes}M`, inLanguage: 'en',
        isAccessibleForFree: true, provider: ORG,
        teaches: ['What a large language model is', 'Why LLMs need linear algebra', 'Why LLMs need calculus', 'Why LLMs need probability', 'Machine learning basics'],
        isPartOf: { '@type': 'Course', '@id': `${abs('course/')}#course`, url: abs('course/') },
      },
      crumbsLD([['Home', ''], ['Course', 'course/'], ['Introduction', PREFACE_PATH]]),
    ],
  });
  return { page, urlPath: PREFACE_PATH, lastmod: [fileDate('tools/pages/preface.mjs'), fileDate('content/course.js')].sort().pop() };
}
