/* Tell IndexNow search engines (Bing, Yandex, Seznam, Naver …; shared via api.indexnow.org) which pages exist.
   Reads the LIVE sitemap, so run it after a deploy (CI does this in the "indexnow" job).
   Usage: node tools/indexnow.mjs --site https://martianacademy.github.io/learn/ [--dry]
   The key file <site>/<KEY>.txt is written by tools/build.mjs; keyLocation lets a sub-path site (/learn/) submit
   URLs under that path. Zero dependencies (Node ≥ 18 fetch). */
import { INDEXNOW_KEY } from './indexnow-key.mjs';

const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const site = (opt('--site') || 'https://martianacademy.github.io/learn/').replace(/\/?$/, '/');
const dry = args.includes('--dry');
const host = new URL(site).host;
const keyLocation = `${site}${INDEXNOW_KEY}.txt`;

const get = async url => {
  const r = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { 'user-agent': 'martian-academy-learn-indexnow' } });
  if (!r.ok) throw new Error(`GET ${url} → HTTP ${r.status}`);
  return r.text();
};

const key = (await get(keyLocation)).trim();
if (key !== INDEXNOW_KEY) throw new Error(`key file at ${keyLocation} holds "${key.slice(0, 40)}", expected the INDEXNOW_KEY`);
const urlList = [...(await get(`${site}sitemap.xml`)).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim())
  .filter(u => u.startsWith(site));
if (!urlList.length) throw new Error('no URLs found in the sitemap');
console.log(`${urlList.length} URLs from ${site}sitemap.xml, key file OK`);
if (dry) { console.log(urlList.slice(0, 5).join('\n'), '\n… (dry run, nothing sent)'); process.exit(0); }

const r = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST', signal: AbortSignal.timeout(30000),
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation, urlList }),
});
const body = (await r.text()).slice(0, 300);
console.log(`IndexNow → HTTP ${r.status}${body ? `: ${body}` : ''}`);
// 200 = accepted, 202 = accepted, key check pending; anything else is a real failure
if (r.status !== 200 && r.status !== 202) process.exit(1);
