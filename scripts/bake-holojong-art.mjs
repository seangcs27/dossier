// Holojang's character pages' art and links, from the official site (holo-jong.com), run by hand:
//   node scripts/bake-holojong-art.mjs [--force]
// The home page carries each character's popup as one JSON blob (`js-char-popup-data`): the
// full-length art (`big`, 700x1000 on transparency), the name lettering (`nameImg`, 670x250),
// her mahjong tile (`hai2x`, her chibi face on a white tile, 754x1016), her X and YouTube. The art is baked to icons/holojong/full/<roster id>.webp (560 wide) and
// icons/holojong/name/<roster id>.webp (480 wide) and icons/holojong/tile/<roster id>.webp (360 wide), tracked, and the links are written to
// src/web/holojong-links.ts. A character is matched to the hololive Dreams roster id by her
// Japanese name in src/web/holojong-members.ts. Not part of the build: it would fail on a site
// that changed, and the art does not.

import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const force = process.argv.includes('--force');
const SITE = 'https://www.holo-jong.com';

const res = await fetch(`${SITE}/`, { headers: { 'user-agent': 'Mozilla/5.0 (dossier bake)' } });
if (!res.ok) throw new Error(`home ${res.status}`);
const html = await res.text();
const blob = /<script[^>]*js-char-popup-data[^>]*>([\s\S]*?)<\/script>/.exec(html);
if (!blob) throw new Error('no popup data: the site has changed');
const popups = JSON.parse(blob[1]);

const members = (await readFile(path.join(root, 'src/web/holojong-members.ts'), 'utf8')).matchAll(
  /\['([\w-]+)', '[^']*', '([^']*)', '\w+'\]/g,
);
const links = {};
const exists = file => stat(file).then(() => true, () => false);

for (const [, id, nameJa] of members) {
  const key = Object.keys(popups).find(k => popups[k].name === nameJa);
  if (!key) {
    console.warn(`no popup for ${id} ${nameJa}`);
    continue;
  }
  const p = popups[key];
  links[id] = [key, p.x, p.youtube.replace(/\?sub_confirmation=1$/, '')];
  for (const [dir, src, width] of [['full', p.big, 560], ['name', p.nameImg, 480], ['tile', p.hai2x, 360]]) {
    const file = path.join(root, 'icons/holojong', dir, `${id}.webp`);
    if (!force && await exists(file)) continue;
    const r = await fetch(new URL(src, SITE), { headers: { 'user-agent': 'Mozilla/5.0 (dossier bake)' } });
    if (!r.ok) {
      console.warn(`${id} ${dir}: ${r.status}`);
      continue;
    }
    await mkdir(path.dirname(file), { recursive: true });
    await sharp(Buffer.from(await r.arrayBuffer())).resize({ width }).webp({ quality: 82 }).toFile(file);
  }
}

const body = Object.entries(links)
  .map(([id, [key, x, yt]]) => `  '${id}': ['${key}', '${x}', '${yt}'],`)
  .join('\n');
await writeFile(
  path.join(root, 'src/web/holojong-links.ts'),
  `// Written by scripts/bake-holojong-art.mjs from the official site's character popups: each
// character's key on the site (its address for her), her X and her YouTube channel, by the
// hololive Dreams roster id. Do not edit by hand.
export const LINKS: Record<string, [key: string, x: string, youtube: string]> = {
${body}
};
`,
);
console.log(`${Object.keys(links).length} characters`);
