// Bakes the emblem behind a hololive Dreams reveal's line into icons/holodori/mark/<asset>.webp,
// from the mascots' line art in icons/holodori/motif/. Run by hand: node scripts/bake-holodori-marks.mjs
//
// The game stands her mascot's head there, closed at the chin, where the motif is the whole
// keychain. Its own file for it is not on HolodoriDB's CDN, so the heads are cut from the motif by
// the places below, set by eye against a recording of all 54 (youtube.com/watch?v=icYPr_rwmpA,
// 26 December 2026). A mascot with no entry stands whole in the game too.
import { mkdir, readdir } from 'node:fs/promises';
import sharp from 'sharp';

const FROM = 'icons/holodori/motif';
const TO = 'icons/holodori/mark';
const CDN = 'https://cdn.holodori.dev/assets/assetbundles';
const WORK = 1024; // the size the lines are smoothed at
const SIZE = 384;  // the size baked, the emblem's longer side filling it

// In hundredths of the motif's side: `keep`, the polygon of it that stays; `line`, the strokes
// that close it; `fill`, a shape drawn solid.
const CUTS = {
  '00001': { keep: '0,0 100,0 100,42.5 76,42.5 70.5,45.5 67,49 61,51.5 61,59 39,59 39,51.5 33,50 0,50', line: 'M27.3 40Q28.5 49 40 52.5M60 52.5Q71.5 49 72.7 40' },
  '00002': { keep: '0,0 100,0 100,58 0,58' },
  '00005': { keep: '0,0 100,0 100,37 79,39.5 77,43 64,47.5 50,49 36,47.5 24,42.5 21.5,39 0,37' },
  '00006': { keep: '0,0 100,0 100,49 75,49 75.5,59 66,65.5 56,63 44,63 34,65.5 0,60', line: 'M34 64.5Q50 68 66 64.5' },
  '00007': { keep: '0,0 67,0 69.5,19 70,22 78,27 82.7,35 82,45 75,52 69,54 68,50 62,46 38,46 32,50 31,54 0,54', line: 'M31 53Q40 57.5 50 57.5Q60 57.5 69 53' },
  '00012': { keep: '0,0 100,0 100,49 82,49 79.5,54 75,59.5 63,63 50,64 37,63 25,59.5 0,52' },
  '00013': { keep: '0,0 100,0 100,61 0,61', line: 'M37 61Q50 70 63 61' },
  '00014': { keep: '0,0 100,0 100,50 60,50 60,46 40,46 40,50 0,50', line: 'M31 50Q38 57 50 57Q62 57 69 50M57 63.5A7 6.5 0 1 1 43 63.5A7 6.5 0 1 1 57 63.5M50 61.3V65.7M47.8 63.5H52.2' },
  '00015': { keep: '0,0 100,0 100,52 73,52 70,57 60,60.5 50,61 40,60.5 30,57 27,52 0,52' },
  '00016': { keep: '', line: 'M50 14C66 14 84 44 84 60C84 74 70 78 50 78C30 78 16 74 16 60C16 44 34 14 50 14Z', fill: 'M31 51Q31 48 34 48L66 48Q69 48 69 51L69 78L31 78Z' },
  '00018': { keep: '0,0 72,0 72,22 70.3,30 70.3,50 64,51.5 52,55 31,50 26,46.5 0,45', line: 'M30 48.5Q40 56 53 53.5M69 34Q70 44 67 49.5' },
  '00022': { keep: '0,0 100,0 100,55 72,55 62,58.5 60,54 40,54 38,58.5 28,55 0,55', line: 'M39 57Q50 60 61 57' },
  '00023': { keep: '0,0 100,0 100,50 75,50 68,54.5 60,57.5 58,54 42,54 40,57.5 32,54.5 25,50 0,50', line: 'M39 56Q49.5 59 60 56' },
  '00026': { keep: '0,0 100,0 100,58 74,58 66,61 34,61 26,58 0,58', line: 'M34 59.5Q50 68 66 59.5' },
  '00027': {
    keep: '0,0 100,0 100,60 0,60',
    line: 'M24.5 59Q24.5 72 37 72H63Q76 72 76 59M44.5 50.5L48 53.5L50.5 50.5L53 53.5L56 50.5',
    fill: 'M36 52A3 4 0 1 1 42 52A3 4 0 1 1 36 52M58.5 52A3 4 0 1 1 64.5 52A3 4 0 1 1 58.5 52',
  },
  '00028': { keep: '0,0 100,0 100,57 71,57 69.5,61 60,66.5 50,69 40,66.5 30.5,61 29,57 0,57' },
  '00031': { keep: '0,0 100,0 100,57 0,57', line: 'M31.5 56C25 68 32 70 50 70C68 70 75 68 68.5 56' },
  '00035': { keep: '0,0 100,0 100,46 0,46', line: 'M29.5 44Q27 52 36 52Q50 56 64 52Q73 52 70.5 44' },
  '00036': { keep: '0,0 100,0 100,60 81,60 76,65 69,69.5 60,71 40,71 31,69.5 24,65 19,60 0,60' },
  '00037': { keep: '0,0 100,0 100,40 77.5,40 76.5,49 72,52.3 62,54.3 38,54.3 28,52.3 0,50', line: 'M50 64.5L45.5 60A2.7 2.7 0 0 1 50 57.5A2.7 2.7 0 0 1 54.5 60Z' },
  '00039': { keep: '0,0 100,0 100,50 75,50 72,54 64,57.5 50,58.5 40,57.5 34,54 30,50 22,48 0,48', line: 'M25 46Q30 60 50 60Q70 60 74 48' },
  '03002': { keep: '0,0 100,0 100,49 81,49 75,50 69.5,54.5 60,58.4 50,59.4 40,58.4 30.5,54.5 25,50 0,49' },
  '03004': { keep: '0,0 100,0 100,56 72,56 66,59 62,60 60,58.5 40,58.5 38,60 30,57 0,57', line: 'M37 58.5Q50 62 63 58.5' },
  '03006': { keep: '50,0 62,16 69,23 73,33 72,43 68,49 59.5,55 59.5,61 41,61 41,55 33,49 29,43 28,33 32,23 39,16', line: 'M33 48.5Q36 53 41 55.5M59.5 55.5Q64 53 67.5 48.5' },
  '03008': { keep: '0,0 100,0 100,73 0,73' },
  '04002': { keep: '0,0 100,0 100,75 0,75' },
  '04016': { keep: '0,0 100,0 100,62 76,62 73,63.5 66,66.3 50,68.8 34,66.3 27,63.5 0,62' },
  '04017': { keep: '0,0 100,0 100,58 75,58 70,60 60,62.7 50,63.4 40,62.7 30,60 25,58 0,58' },
};

// These two stand as their crest in the game, not their mascot.
const CRESTS = new Set(['06003', '06004']);

// These two are nearly all dark, so their motif is solid, where the game draws the outline: the
// dark to take out, off the mascot's own picture.
const OUTLINED = { '00027': [90, 90, 150], '00034': [96, 84, 84] };

const svg = body => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${WORK}" height="${WORK}" viewBox="0 0 100 100">${body}</svg>`);

/** A crest's light parts, which are what the game draws, as an alpha channel. */
async function crestAlpha(asset) {
  const name = `img_chr_motif_sub_${asset}`;
  const response = await fetch(`${CDN}/${name}/${name}.png`);
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return sharp(Buffer.from(await response.arrayBuffer())).flatten({ background: '#000' })
    .resize(WORK, WORK).greyscale().linear(4, -4 * 128 + 128).raw().toBuffer();
}

/** The motif, or for one of OUTLINED its lines alone, without what the mascot's dark colour fills. */
async function motifArt(asset) {
  const dark = OUTLINED[asset];
  if (!dark) return `${FROM}/${asset}.webp`;
  const name = `img_chr_motif_main_${asset}`;
  const response = await fetch(`${CDN}/${name}/${name}.png`);
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  const { data, info } = await sharp(Buffer.from(await response.arrayBuffer())).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const lines = await sharp(`${FROM}/${asset}.webp`).resize(info.width, info.height).ensureAlpha().raw().toBuffer();
  for (let i = 0; i < data.length; i += 4) {
    if (Math.hypot(...dark.map((c, k) => data[i + k] - c)) < 16) lines[i + 3] = 0;
  }
  return sharp(lines, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

/** The motif enlarged with its edges kept sharp, cut and closed as CUTS says. */
async function mascotAlpha(asset) {
  const cut = CUTS[asset];
  let art = sharp(await motifArt(asset)).resize(WORK, WORK, { kernel: 'cubic' });
  if (cut) {
    art = sharp(await art.png().toBuffer())
      .composite([{ input: svg(`<polygon points="${cut.keep}"/>`), blend: 'dest-in' }]);
    art = sharp(await art.png().toBuffer()).composite([{
      input: svg(`<path d="${cut.line ?? ''}" fill="none" stroke="#000" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="${cut.fill ?? ''}"/>`),
    }]);
  }
  const alpha = await sharp(await art.png().toBuffer()).extractChannel('alpha').blur(3).toColourspace('b-w').raw().toBuffer();
  return sharp(alpha, { raw: { width: WORK, height: WORK, channels: 1 } }).linear(4, -4 * 128 + 128).toColourspace('b-w').raw().toBuffer();
}

await mkdir(TO, { recursive: true });
for (const file of (await readdir(FROM)).sort()) {
  const asset = file.replace('.webp', '');
  const alpha = await (CRESTS.has(asset) ? crestAlpha(asset) : mascotAlpha(asset));
  const mark = await sharp({ create: { width: WORK, height: WORK, channels: 3, background: '#000' } })
    .joinChannel(alpha, { raw: { width: WORK, height: WORK, channels: 1 } }).png().toBuffer();
  await sharp(await sharp(mark).trim().png().toBuffer())
    .resize(SIZE, SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .webp({ alphaQuality: 70, effort: 6 }).toFile(`${TO}/${file}`);
}
