// Generates src/shared/generated/talent/: talents.json, the Talent section's roster, and
// outfits/, every talent's full-body outfit art.
//
// One source: hololive's official site (hololive.hololivepro.com/en/talents/). Its list page
// names every talent; a name with a bracket before it ("[Alum]", "[Retirement]",
// "[Affiliate]") is not active and is left out. Each talent's own page has her outfits as
// `<Name>_pr-img_NN.webp` (2000x2000, the figure on transparency), in the order the page's
// switcher shows them, which is not the order of the numbers (Kronii: 01, 02, 06, 05, 04, 03).
// The address is read from the page each build: a file replaced in place moves to a new upload
// month. The owner approved the download on 8 December 2026 (about 470 files, 98 MB).
//
// Each outfit is baked once, cut to the figure's edges and 1024px tall, as WebP, and kept.
// The site names no outfit; the names are hololive.wiki's, recorded by hand in
// lib/talent-outfit-names.mjs, as are two outfits the site no longer shows, baked from the wiki
// the same way and put after the official ones.
//
// A talent is joined to the roster hololive Dreams reads (the game's 54 and
// lib/holodori-outside.mjs) by her name, which gives her birthday, debut, group and colours.
// One the roster lacks (holoAN, the announcers) stands on the official page's own facts, with
// no birthday.
//
// Nothing here is load-bearing. With the site unreachable the last build's file is kept, or an
// empty one written: the Talent pages then have nobody to list, and the build goes on.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { bakeImages } from './lib/bake-images.mjs';
import { timedFetch } from './lib/fetch.mjs';
import { OUTSIDE } from './lib/holodori-outside.mjs';
import { MAIN, OUTFIT_NAMES, WIKI_OUTFITS } from './lib/talent-outfit-names.mjs';

const generated = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'shared', 'generated');
const outDir = path.join(generated, 'talent');
const TALENTS_FILE = path.join(outDir, 'talents.json');
const outfitDir = path.join(outDir, 'outfits');
// Where webpack.web.js copies that directory to beside the page.
const OUTFIT_PATH = 'talent/outfits';

const SITE = 'https://hololive.hololivepro.com/en/talents/';
// How many talent pages are asked for at a time.
const AT_ONCE = 4;
// A baked outfit's height: the talent page's stage is never taller.
const HEIGHT = 1024;

// The official site's group slugs for a talent the roster lacks, as the group is written.
const GROUPS = { holoan: 'holoAN' };

const fold = name => name.toLowerCase().replace(/[^a-z0-9+]/g, '');
const unescape = text => text
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, "'");

async function getText(url) {
  const res = await timedFetch(url);
  if (!res.ok) throw new Error(`${res.status} from ${url}`);
  return res.text();
}

// The active talent on the list page, in its order: [slug, name, Japanese name].
function readList(html) {
  const list = html.slice(html.indexOf('talent_list'));
  const rows = [...list.matchAll(/<a href="https:\/\/hololive\.hololivepro\.com\/en\/talents\/([^/"]+)\/">.*?<h3>\s*(.*?)<span>(.*?)<\/span>/gs)];
  return rows.map(([, slug, name, jp]) => [slug, unescape(name.trim()), unescape(jp.trim())])
    .filter(([, name]) => !name.startsWith('['));
}

// One talent's page: her outfits in the switcher's order, her quote, her links and her group.
function readPage(html, slug) {
  const start = html.indexOf('id="talent_figure"');
  const top = html.slice(start, html.indexOf('id="talent_bg"', start));
  const outfits = [...top.matchAll(/<img\s+src="([^"]+_pr-img_([^/."]+)\.\w+)"\s+alt="全身画像"/g)]
    .map(([, url, no]) => ({ no, url }));
  if (!outfits.length) throw new Error(`${slug}: no outfit on the page`);
  const quote = /<p class="catch">(.*?)<\/p>/s.exec(top)?.[1];
  const link = name => new RegExp(`<a href="([^"]+)"[^>]*>${name}</a>`).exec(top)?.[1];
  return {
    outfits,
    quote: quote ? unescape(quote).replace(/^[「“]|[」”]$/g, '').trim() : '',
    youtube: link('YouTube')?.replace(/\?sub_confirmation=1$/, '') ?? '',
    x: link('X') ?? '',
    gp: /talents\?gp=([\w-]+)" class="taxonomy gp"/.exec(html)?.[1] ?? '',
  };
}

async function readPages(list) {
  const pages = [];
  for (let i = 0; i < list.length; i += AT_ONCE) {
    pages.push(...await Promise.all(list.slice(i, i + AT_ONCE).map(async ([slug]) => readPage(await getText(`${SITE}${slug}/`), slug))));
  }
  return pages;
}

// The roster hololive Dreams reads: its own file, built before this script, and the talent the
// game lacks.
async function readRoster() {
  const game = JSON.parse(await readFile(path.join(generated, 'holodori', 'characters.json'), 'utf8'));
  return new Map([...game, ...OUTSIDE].map(c => [fold(c.name), c]));
}

// An outfit as the talent page shows it: cut to the figure and no taller than the stage.
const toOutfit = original => sharp(original).trim().resize({ height: HEIGHT, withoutEnlargement: true })
  .webp({ quality: 82, effort: 4 }).toBuffer();

async function buildTalents() {
  const list = readList(await getText(SITE));
  if (!list.length) throw new Error('the list page has no talent');
  const [pages, roster] = await Promise.all([readPages(list), readRoster()]);

  for (const [i, [slug]] of list.entries()) {
    pages[i].outfits.push(...(WIKI_OUTFITS[slug] ?? []).map(o => ({ ...o, wiki: true })));
  }
  const images = list.flatMap(([slug, name], i) => pages[i].outfits.map(o => ({
    name: `${slug}-${o.no}`, url: o.url, label: `${name} ${o.no}`,
  })));
  const baked = await bakeImages('talent outfits', outfitDir, images, toOutfit);

  const unmatched = [];
  const talents = await Promise.all(list.map(async ([slug, name, jp], i) => {
    const page = pages[i];
    const member = roster.get(fold(name));
    if (!member) unmatched.push(name);
    const names = OUTFIT_NAMES[slug] ?? {};
    const outfits = [];
    for (const { no, wiki } of page.outfits) {
      const file = `${slug}-${no}`;
      if (!baked.has(file)) continue;
      const { width, height } = await sharp(path.join(outfitDir, `${file}.webp`)).metadata();
      const label = no.startsWith('01') ? MAIN : names[no];
      outfits.push({ no, art: `${OUTFIT_PATH}/${file}.webp`, ratio: +(width / height).toFixed(3), ...(label ? { name: label } : {}), ...(wiki ? { wiki } : {}) });
    }
    return {
      slug, name, jp,
      ...(member ? { id: member.id } : {}),
      group: member?.groups[0] ?? GROUPS[page.gp] ?? page.gp,
      branch: member?.branch ?? 'hololive',
      quote: page.quote, youtube: page.youtube, x: page.x,
      outfits,
    };
  }));
  for (const slug of [...Object.keys(OUTFIT_NAMES), ...Object.keys(WIKI_OUTFITS)]) {
    if (!list.some(([s]) => s === slug)) console.warn(`talent-outfit-names: ${slug} is no active talent's page`);
  }
  if (unmatched.length) console.warn(`talent: not on the roster, so no birthday: ${unmatched.join(', ')}`);
  return talents;
}

await mkdir(outDir, { recursive: true });
try {
  const talents = await buildTalents();
  await writeFile(TALENTS_FILE, JSON.stringify(talents));
  const outfits = talents.reduce((n, t) => n + t.outfits.length, 0);
  console.log(`talent: ${talents.length} talents, ${outfits} outfits -> ${path.relative(process.cwd(), TALENTS_FILE)}`);
} catch (err) {
  // The pages import this file, so one has to exist for the bundle to build at all.
  const kept = await readFile(TALENTS_FILE, 'utf8').then(() => true, () => false);
  if (!kept) await writeFile(TALENTS_FILE, '[]');
  console.warn(`talent/talents.json ${kept ? 'kept from the last build' : 'written empty'}: ${err.message}`);
}
