// Generates src/shared/generated/talent/: talents.json, the Talent section's roster, and
// outfits/, every talent's full-body outfit art.
//
// One source: hololive's official site (hololive.hololivepro.com/en/talents/). Its list page
// names every talent; a name with a bracket before it is not active: "[Alum]" and "[Affiliate]"
// are kept as graduated and as affiliates (21 December 2026, the owner's ask), with the dates
// lib/talent-past.mjs records by hand; "[Retirement]" (two of the staff) is left out. That file
// also adds three who left and whom the site no longer lists, from hololive.wiki, and mekPark's
// trainees (UNIT B and ACHRORA), from mekpark.com. Each talent's own page has her outfits as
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
import { LEFT, MEKPARK, MEKPARK_SITE, UNLISTED } from './lib/talent-past.mjs';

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

// The official site's group slugs, as the group is written, for a talent the roster lacks (holoAN,
// and every graduate); Council and Project: HOPE are Promise, as the game names them.
const GROUPS = {
  'gen-0': 'Gen 0', '1stgen': 'Gen 1', 'gen-2': 'Gen 2', gamers: 'GAMERS', 'gen-3': 'Gen 3', 'gen-4': 'Gen 4',
  'gen-5': 'Gen 5', holox: 'holoX', area15: 'ID Gen 1', holoro: 'ID Gen 2', holoh3ro: 'ID Gen 3', myth: 'Myth',
  council: 'Promise', 'project-hope': 'Promise', promise: 'Promise', advent: 'Advent', justice: 'Justice',
  regloss: 'ReGLOSS', 'flow-glow': 'FLOW GLOW', 'asobi-mawari-tai': 'ASOBI★MAWARI-TAI!', holoan: 'holoAN',
};
// A group's branch, for the same talent, as the game names its branches.
const branchOfGroup = group => (/^(Myth|Promise|Advent|Justice)$/.test(group) ? 'hololive EN'
  : group.startsWith('ID ') ? 'hololive ID'
    : /^(ReGLOSS|FLOW GLOW|ASOBI★MAWARI-TAI!)$/.test(group) ? 'DEV_IS' : 'hololive');

const fold = name => name.toLowerCase().replace(/[^a-z0-9+]/g, '');
const unescape = text => text
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, "'");

async function getText(url) {
  const res = await timedFetch(url);
  if (!res.ok) throw new Error(`${res.status} from ${url}`);
  return res.text();
}

// The talent on the list page, in its order: [slug, name, Japanese name, status], the status
// 'active', 'alum' or 'affiliate' from the bracket before the name; "[Retirement]" is left out.
function readList(html) {
  const list = html.slice(html.indexOf('talent_list'));
  const rows = [...list.matchAll(/<a href="https:\/\/hololive\.hololivepro\.com\/en\/talents\/([^/"]+)\/">.*?<h3>\s*(.*?)<span>(.*?)<\/span>/gs)];
  return rows.map(([, slug, name, jp]) => {
    const [, tag = '', rest] = /^(?:\[([^\]]+)\]\s*)?(.*)$/s.exec(unescape(name.trim()));
    return [slug, rest.trim(), unescape(jp.trim()), tag.toLowerCase() || 'active'];
  }).filter(([, , , status]) => status === 'active' || status === 'alum' || status === 'affiliate');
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
    // her group in the breadcrumb, whichever order its link's attributes come in (the site swapped them
    // by December 2026, which left holoAN unnamed), and not the "alum" tag a graduate also has
    gp: [...html.matchAll(/<a[^>]*class="taxonomy gp"[^>]*>/g)].map(([a]) => /\?gp=([\w-]+)/.exec(a)?.[1] ?? '')
      .find(g => g && g !== 'alum' && !g.startsWith('tag_')) ?? '',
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

// An outfit as the talent page shows it: cut to the figure and no taller than the stage. One on a
// white ground (`key: 'white'`) has the white that reaches its edges made transparent first.
const toOutfit = async (original, img) => sharp(img?.key === 'white' ? await keyWhite(original, img.seeds) : original)
  .trim().resize({ height: HEIGHT, withoutEnlargement: true }).webp({ quality: 82, effort: 4 }).toBuffer();

// The white ground of a picture, found by flooding in from its border (and any seed points given) over
// near-white pixels, so the figure's own whites, closed off by its outline, stay; the flood's last ring is faded by how white
// it is, so the cut edge is soft.
async function keyWhite(original, seeds = []) {
  const { data, info } = await sharp(original).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const white = i => Math.min(data[i], data[i + 1], data[i + 2]);
  const seen = new Uint8Array(w * h), queue = [];
  const push = (x, y) => { const k = y * w + x; if (!seen[k] && white(k * 4) >= 236) { seen[k] = 1; queue.push(k); } };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  // and from inside any ground the figure closes off
  for (const [sx, sy] of seeds) push(Math.round(sx * (w - 1)), Math.round(sy * (h - 1)));
  while (queue.length) {
    const k = queue.pop(), x = k % w, y = (k - x) / w;
    data[k * 4 + 3] = Math.round(255 * Math.max(0, Math.min(1, (255 - white(k * 4)) / 19)));
    if (x > 0) push(x - 1, y); if (x < w - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < h - 1) push(x, y + 1);
  }
  return sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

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

  // the off-list graduates' and the trainees' pictures, baked the same way
  const trainees = MEKPARK.flatMap(u => u.members.map(m => ({ ...m, unit: u })));
  const extra = [
    ...UNLISTED.flatMap(u => u.outfits.map(o => ({ name: `${u.slug}-${o.no}`, url: o.url, label: `${u.name} ${o.no}`, key: o.key, seeds: o.seeds }))),
    ...trainees.map(m => ({ name: `${m.slug}-01`, url: m.img, label: `${m.name} 01` })),
  ];
  const bakedExtra = await bakeImages('talent: graduates the site no longer lists, and mekPark', outfitDir, extra, toOutfit);
  const outfitOf = async (file, no, rest = {}) => {
    const { width, height } = await sharp(path.join(outfitDir, `${file}.webp`)).metadata();
    return { no, art: `${OUTFIT_PATH}/${file}.webp`, ratio: +(width / height).toFixed(3), ...rest };
  };

  const unmatched = [], undated = [];
  const talents = await Promise.all(list.map(async ([slug, name, jp, status], i) => {
    const page = pages[i];
    const active = status === 'active';
    const member = active ? roster.get(fold(name)) : undefined;
    if (active && !member && page.gp !== 'holoan') unmatched.push(name);
    const left = active ? undefined : LEFT[slug];
    if (!active && !left) undated.push(name);
    const names = OUTFIT_NAMES[slug] ?? {};
    const outfits = [];
    for (const { no, wiki } of page.outfits) {
      const file = `${slug}-${no}`;
      if (!baked.has(file)) continue;
      const { width, height } = await sharp(path.join(outfitDir, `${file}.webp`)).metadata();
      const label = no.startsWith('01') ? MAIN : names[no];
      outfits.push({ no, art: `${OUTFIT_PATH}/${file}.webp`, ratio: +(width / height).toFixed(3), ...(label ? { name: label } : {}), ...(wiki ? { wiki } : {}) });
    }
    const group = member?.groups[0] ?? GROUPS[page.gp] ?? page.gp;
    return {
      slug, name, jp,
      ...(member ? { id: member.id } : {}),
      status: active ? 'active' : left?.affiliate || status === 'affiliate' ? 'affiliate' : 'graduated',
      ...(left ? { left: left.left, how: 'graduated', debut: left.debut, birthday: left.birthday } : {}),
      group,
      branch: member?.branch ?? branchOfGroup(group),
      quote: page.quote, youtube: page.youtube, x: page.x,
      outfits,
    };
  }));
  for (const u of UNLISTED) {
    const outfits = await Promise.all(u.outfits.filter(o => bakedExtra.has(`${u.slug}-${o.no}`))
      .map(o => outfitOf(`${u.slug}-${o.no}`, o.no, { wiki: true })));
    talents.push({
      slug: u.slug, name: u.name, jp: u.jp, status: 'graduated', left: u.left, how: u.how, debut: u.debut, birthday: u.birthday,
      group: u.group, branch: u.branch, quote: '', youtube: '', x: '', profile: u.wiki, outfits,
    });
  }
  for (const m of trainees) {
    const outfits = bakedExtra.has(`${m.slug}-01`) ? [await outfitOf(`${m.slug}-01`, '01', { name: MAIN })] : [];
    talents.push({
      slug: m.slug, name: m.name, jp: m.jp, status: 'trainee', birthday: m.birthday, color: m.color,
      ...(m.unit.start ? { debut: m.unit.start } : {}), ...(m.unit.note ? { note: m.unit.note } : {}),
      group: m.unit.unit, branch: 'mekPark', quote: '', youtube: m.unit.youtube, x: m.unit.x, profile: MEKPARK_SITE, outfits,
    });
  }
  for (const slug of [...Object.keys(OUTFIT_NAMES), ...Object.keys(WIKI_OUTFITS)]) {
    if (!list.some(([s]) => s === slug)) console.warn(`talent-outfit-names: ${slug} is on no talent's page`);
  }
  if (unmatched.length) console.warn(`talent: not on the roster, so no birthday: ${unmatched.join(', ')}`);
  if (undated.length) console.warn(`talent: no line in lib/talent-past.mjs, so no date they left: ${undated.join(', ')}`);
  return talents;
}

await mkdir(outDir, { recursive: true });
try {
  const talents = await buildTalents();
  await writeFile(TALENTS_FILE, JSON.stringify(talents));
  const outfits = talents.reduce((n, t) => n + t.outfits.length, 0);
  const by = s => talents.filter(t => t.status === s).length;
  console.log(`talent: ${by('active')} active, ${by('affiliate')} affiliates, ${by('graduated')} graduated, ${by('trainee')} trainees; ${outfits} outfits -> ${path.relative(process.cwd(), TALENTS_FILE)}`);
} catch (err) {
  // The pages import this file, so one has to exist for the bundle to build at all.
  const kept = await readFile(TALENTS_FILE, 'utf8').then(() => true, () => false);
  if (!kept) await writeFile(TALENTS_FILE, '[]');
  console.warn(`talent/talents.json ${kept ? 'kept from the last build' : 'written empty'}: ${err.message}`);
}
