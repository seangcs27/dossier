// Holojang's characters' profile text and awakening illustrations, from Gamerch's wiki for the
// game (gamerch.com/holo-jong/), run by hand:
//   node scripts/bake-holojong-profiles.mjs [--force]
// Each character has a page there with her in-game profile (three or four lines, which Game8's
// character page prints word for word) and two illustrations, before and after her awakening,
// 714px JPEGs cut from the game. The text is written to src/web/holojong-profiles.ts, in
// Japanese as the game has it, and the pictures baked to icons/holojong/awaken/<id>-1.webp
// (before) and -2.webp (after), 640px. A character is matched to the hololive Dreams roster id
// by her Japanese name in src/web/holojong-members.ts. Not part of the build: a wiki that
// changed its markup would fail it, and the art does not change. The English beside the text
// is ours (src/web/holojong-profiles-en.ts), by hand.

import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const force = process.argv.includes('--force');
const UA = { 'user-agent': 'Mozilla/5.0 (dossier bake)' };
const WIKI = 'https://gamerch.com/holo-jong/';
const pause = ms => new Promise(r => setTimeout(r, ms));
const exists = file => stat(file).then(() => true, () => false);

const get = async url => {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${url} ${r.status}`);
  return r;
};
const plain = html => html
  .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '')
  .replace(/<br\s*\/?>/g, '\n')
  .replace(/<[^>]+>/g, '|')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/(\|\s*)+/g, '|');

const top = await (await get(WIKI)).text();
const pages = new Map();
for (const [, href, inner] of top.matchAll(/<a[^>]+href="(https:\/\/gamerch\.com\/holo-jong\/\d+)"[^>]*>([\s\S]*?)<\/a>/g)) {
  const name = inner.replace(/<[^>]+>/g, '').trim();
  if (name && !pages.has(name)) pages.set(name, href);
}

const members = [...(await readFile(path.join(root, 'src/web/holojong-members.ts'), 'utf8'))
  .matchAll(/\['([\w-]+)', '[^']*', '([^']*)', '\w+'\]/g)];
const profiles = {};
let missing = 0;

for (const [, id, nameJa] of members) {
  const href = pages.get(nameJa);
  if (!href) { console.warn(`no page for ${id} ${nameJa}`); missing++; continue; }
  const html = await (await get(href)).text();
  await pause(400);

  // The profile: the lines between its heading and the items'.
  const text = plain(html);
  // The page's own section is the last of its name: the contents list above it names it too.
  const from = text.lastIndexOf(`${nameJa}のプロフィール|`);
  const to = from < 0 ? -1 : text.indexOf('のアイテム', from);
  if (to < 0) { console.warn(`no profile for ${id}`); missing++; continue; }
  const p = [, text.slice(from + `${nameJa}のプロフィール|`.length, to).replace(/\|[^|]*$/, '')];
  const lines = p[1].split(/[|\n]/).map(s => s.trim()).filter(Boolean);

  // The two illustrations, in order, from the table under the "イラスト" heading.
  const at = html.indexOf('のイラスト</h2>');
  const seg = html.slice(at, html.indexOf('<h2', at + 10) > 0 ? html.indexOf('<h2', at + 10) : at + 20000);
  const imgs = [...seg.matchAll(/data-original="(https:\/\/cdn\.gamerch\.com\/contents\/[^"]+)"/g)].map(m => m[1]);
  if (imgs.length < 2) { console.warn(`${id}: ${imgs.length} illustrations`); missing++; }

  profiles[id] = { ja: lines, source: href };
  for (const [n, src] of imgs.slice(0, 2).entries()) {
    const file = path.join(root, 'icons/holojong/awaken', `${id}-${n + 1}.webp`);
    if (!force && await exists(file)) continue;
    const r = await get(src);
    await mkdir(path.dirname(file), { recursive: true });
    await sharp(Buffer.from(await r.arrayBuffer())).resize({ width: 640, withoutEnlargement: true }).webp({ quality: 82 }).toFile(file);
    await pause(250);
  }
}

const body = Object.entries(profiles)
  .map(([id, { ja, source }]) => `  '${id}': { ja: ${JSON.stringify(ja)}, source: '${source}' },`)
  .join('\n');
await writeFile(
  path.join(root, 'src/web/holojong-profiles.ts'),
  `// Written by scripts/bake-holojong-profiles.mjs from Gamerch's wiki for the game: each
// character's in-game profile as the lines it is printed in, and her page there. Do not edit by
// hand. The English is src/web/holojong-profiles-en.ts.
export const PROFILES: Record<string, { ja: string[]; source: string }> = {
${body}
};
`,
);
console.log(`${Object.keys(profiles).length} profiles, ${missing} problems`);
