#!/usr/bin/env node
/* SEO / link checker for the built site — zero dependencies.

   node tools/check-seo.mjs --dir dist --base /learn/ [--site https://martianacademy.github.io/learn/]

   Fails (exit 1) on: missing or duplicate <title> / meta description; title > 65 chars; description outside 70–170
   chars; not exactly one <h1>; missing or relative canonical; JSON-LD that does not parse; a broken internal link or
   asset reference (href/src/srcset, og:image, static JS imports — resolved against --base); a sitemap URL without a
   file; noindex pages in the sitemap; indexable pages missing from the sitemap; pages for planned lessons.
   Warns (no failure) when a title is > 60 chars or a description is outside 120–160 chars. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const o = { dir: 'dist', base: '/', site: '' };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) {
  const k = argv[i].replace(/^--/, '');
  if (!(k in o) || argv[i + 1] === undefined) { console.error(`bad flag ${argv[i]}`); process.exit(2); }
  o[k] = argv[i + 1];
}
if (!o.base.endsWith('/')) o.base += '/';
const DIR = path.resolve(o.dir);

const errors = [], warnings = [];
const err = (f, m) => errors.push(`${f}: ${m}`);
const warn = (f, m) => warnings.push(`${f}: ${m}`);

function walk(d, out = []) {
  for (const n of fs.readdirSync(d).sort()) {
    const p = path.join(d, n);
    if (fs.statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
const files = walk(DIR);
const rel = f => path.relative(DIR, f).split(path.sep).join('/');
const htmlFiles = files.filter(f => f.endsWith('.html'));

const decode = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const meta = (html, attr, name) => {
  const m = html.match(new RegExp(`<meta\\s+${attr}="${name}"\\s+content="([^"]*)"`, 'i'));
  return m ? decode(m[1]) : null;
};

/* site origin + path, to recognise absolute URLs that point into this site */
let SITE = o.site;
if (!SITE) {
  const home = path.join(DIR, 'index.html');
  const m = fs.existsSync(home) && fs.readFileSync(home, 'utf8').match(/<link rel="canonical" href="([^"]+)"/);
  SITE = m ? m[1] : '';
}

/* URL path (from the site root, e.g. "/learn/lessons/x/") → file in DIR, or null when outside the base */
function fileFor(urlPath) {
  let p = decodeURIComponent(urlPath.split('#')[0].split('?')[0]);
  if (!p.startsWith(o.base)) return { outside: true };
  p = p.slice(o.base.length);
  if (p === '' || p.endsWith('/')) p += 'index.html';
  const f = path.join(DIR, p);
  return { file: f, ok: fs.existsSync(f) && fs.statSync(f).isFile() };
}

/* resolve a reference found in `fromFile` (whose URL path is fromUrl) */
function checkRef(fromRel, fromUrl, ref, what) {
  if (!ref || ref.startsWith('#') || /^(mailto:|tel:|data:|javascript:)/i.test(ref)) return;
  let target;
  if (/^https?:\/\//i.test(ref)) {
    if (!SITE || !ref.startsWith(SITE)) return; // external
    target = new URL(ref).pathname;
  } else {
    target = new URL(ref, `http://x${fromUrl}`).pathname;
  }
  const r = fileFor(target);
  if (r.outside) { err(fromRel, `${what} "${ref}" points outside the base ${o.base}`); return; }
  if (!r.ok) err(fromRel, `broken ${what} "${ref}" (no file ${rel(r.file)})`);
}

const urlOf = r => o.base + (r === 'index.html' ? '' : r.endsWith('/index.html') ? r.slice(0, -'index.html'.length) : r);

const titles = new Map(), descs = new Map();
const indexable = new Set();

for (const f of htmlFiles) {
  const r = rel(f), html = fs.readFileSync(f, 'utf8'), url = urlOf(r);
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1];
  const desc = meta(html, 'name', 'description');
  const robots = meta(html, 'name', 'robots') || '';
  const noindex = /noindex/i.test(robots);
  if (!noindex) indexable.add(url);

  if (!title) err(r, 'missing <title>');
  else {
    const t = decode(title);
    if (t.length > 65) err(r, `title is ${t.length} chars (> 65): "${t}"`);
    else if (t.length > 60) warn(r, `title is ${t.length} chars (> 60): "${t}"`);
    if (titles.has(t)) err(r, `duplicate title (also ${titles.get(t)})`); else titles.set(t, r);
  }
  if (!desc) err(r, 'missing meta description');
  else {
    if (desc.length < 70 || desc.length > 170) err(r, `description is ${desc.length} chars (needs 70–170)`);
    else if (desc.length < 120 || desc.length > 160) warn(r, `description is ${desc.length} chars (aim 120–160)`);
    if (descs.has(desc)) err(r, `duplicate description (also ${descs.get(desc)})`); else descs.set(desc, r);
  }
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) err(r, `has ${h1} <h1> elements (needs exactly 1)`);
  const can = (html.match(/<link rel="canonical" href="([^"]*)"/) || [])[1];
  if (!can) err(r, 'missing canonical');
  else if (!/^https?:\/\//.test(can)) err(r, `canonical is not absolute: "${can}"`);
  else if (SITE && !noindex && can !== SITE + url.slice(o.base.length)) err(r, `canonical "${can}" does not match the page URL ${url}`);
  if (!/<html lang="en"/.test(html)) err(r, 'missing <html lang="en">');
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let data;
    try { data = JSON.parse(m[1]); } catch (e) { err(r, `JSON-LD does not parse: ${e.message}`); continue; }
    const urls = [];
    (function walkLD(v) {
      if (typeof v === 'string') { if (SITE && v.startsWith(SITE)) urls.push(v); }
      else if (v && typeof v === 'object') Object.values(v).forEach(walkLD);
    })(data);
    urls.forEach(u => checkRef(r, url, u, 'JSON-LD URL'));
  }
  for (const m of html.matchAll(/\s(href|src)="([^"]*)"/g)) checkRef(r, url, decode(m[2]), m[1]);
  for (const m of html.matchAll(/\ssrcset="([^"]*)"/g)) m[1].split(',').forEach(s => checkRef(r, url, s.trim().split(/\s+/)[0], 'srcset'));
  const og = meta(html, 'property', 'og:image');
  if (!og) err(r, 'missing og:image'); else if (!/^https?:\/\//.test(og)) err(r, 'og:image is not absolute'); else checkRef(r, url, og, 'og:image');
}

/* static ES-module imports in shipped JS (catches files the build forgot to copy) */
for (const f of files.filter(x => x.endsWith('.js'))) {
  const r = rel(f), src = fs.readFileSync(f, 'utf8'), url = o.base + r;
  const refs = [...src.matchAll(/(?:^|[\s;])(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]/gm), ...src.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g),
    ...src.matchAll(/new URL\(\s*['"](\.[^'"]+)['"]\s*,\s*import\.meta\.url/g), ...src.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)];
  for (const m of refs) if (m[1].startsWith('.')) checkRef(r, url, m[1], 'import');
}

/* sitemap */
const smFile = path.join(DIR, 'sitemap.xml');
const inSitemap = new Set();
if (!fs.existsSync(smFile)) err('sitemap.xml', 'missing');
else {
  for (const m of fs.readFileSync(smFile, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const u = m[1];
    if (!/^https?:\/\//.test(u)) { err('sitemap.xml', `relative URL ${u}`); continue; }
    const p = new URL(u).pathname;
    inSitemap.add(p);
    const r = fileFor(p);
    if (r.outside || !r.ok) err('sitemap.xml', `URL without a file: ${u}`);
    else if (!indexable.has(p)) err('sitemap.xml', `noindex page listed: ${u}`);
  }
  for (const p of indexable) if (!inSitemap.has(p)) err('sitemap.xml', `indexable page missing: ${p}`);
}
const robots = path.join(DIR, 'robots.txt');
if (!fs.existsSync(robots) || !/^Sitemap: https?:\/\//m.test(fs.readFileSync(robots, 'utf8'))) err('robots.txt', 'missing or has no absolute Sitemap line');

/* planned lessons must not have pages */
const { LESSONS } = await import(pathToFileURL(path.join(ROOT, 'content/course.js')).href);
for (const l of LESSONS) {
  const exists = fs.existsSync(path.join(DIR, 'lessons', l.slug, 'index.html'));
  if (l.status !== 'ready' && exists) err(`lessons/${l.slug}/`, `page exists for planned lesson ${l.id}`);
  if (l.status === 'ready' && !exists) err(`lessons/${l.slug}/`, `ready lesson ${l.id} has no page`);
}

warnings.forEach(w => console.log(`warn  ${w}`));
errors.forEach(e => console.log(`FAIL  ${e}`));
console.log(`checked ${htmlFiles.length} pages, ${files.filter(x => x.endsWith('.js')).length} JS files, ${inSitemap.size} sitemap URLs — ${errors.length} errors, ${warnings.length} warnings`);
process.exit(errors.length ? 1 : 0);
