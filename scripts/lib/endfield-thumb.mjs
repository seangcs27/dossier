// Where an operator's bust sits in their splash art, found by matching the one in the other,
// so that the filmstrip's frame can be cut from the 2048px splash on the bust's own framing
// (the bust is 180px wide, and a frame shown at 104px on a 2x screen wants more).
import sharp from 'sharp';

// Grey levels of an image `width` wide, on white where it is transparent.
async function grey(file, width) {
  const { data, info } = await sharp(file).flatten({ background: '#fff' }).resize({ width })
    .greyscale().raw().toBuffer({ resolveWithObject: true });
  return { px: Float64Array.from(data), w: info.width, h: info.height };
}

// The window of `img` that best matches `tpl` by normalised cross-correlation, searched over
// `xs` × `ys` (lists of top-left corners). Returns { x, y, score }.
function bestWindow(img, tpl, xs, ys) {
  const n = tpl.w * tpl.h;
  let tMean = 0;
  for (const v of tpl.px) tMean += v;
  tMean /= n;
  const t = tpl.px.map(v => v - tMean);
  let tNorm = 0;
  for (const v of t) tNorm += v * v;
  tNorm = Math.sqrt(tNorm) || 1;
  let best = { x: 0, y: 0, score: -Infinity };
  for (const y of ys) {
    if (y < 0 || y + tpl.h > img.h) continue;
    for (const x of xs) {
      if (x < 0 || x + tpl.w > img.w) continue;
      let sum = 0, sq = 0, cross = 0;
      for (let j = 0; j < tpl.h; j++) {
        const row = (y + j) * img.w + x;
        const trow = j * tpl.w;
        for (let i = 0; i < tpl.w; i++) {
          const v = img.px[row + i];
          sum += v; sq += v * v; cross += v * t[trow + i];
        }
      }
      const var_ = sq - (sum * sum) / n;
      const score = cross / (Math.sqrt(Math.max(var_, 1e-9)) * tNorm);
      if (score > best.score) best = { x, y, score };
    }
  }
  return best;
}

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

// The bust's box on the splash, in the splash's own pixels at `splashWidth`:
// { left, top, width, score }, its height twice its width. A coarse search at an eighth of
// 1024px over every size from 10 to 50 wide, then a fine one at half around the best.
export async function findBust(bustFile, splashFile, splashWidth) {
  const coarse = await grey(splashFile, 128);
  let best = { score: -Infinity };
  for (let w = 10; w <= 50; w++) {
    const tpl = await grey(bustFile, w);
    const hit = bestWindow(coarse, tpl, range(0, coarse.w - w), range(0, coarse.h - tpl.h));
    if (hit.score > best.score) best = { ...hit, w };
  }
  const fine = await grey(splashFile, 512);
  const k = 4;
  let found = { score: -Infinity };
  for (let w = best.w * k - 8; w <= best.w * k + 8; w += 2) {
    const tpl = await grey(bustFile, w);
    const hit = bestWindow(fine, tpl, range(best.x * k - 8, best.x * k + 8), range(best.y * k - 8, best.y * k + 8));
    if (hit.score > found.score) found = { ...hit, w };
  }
  const s = splashWidth / fine.w;
  return { left: found.x * s, top: found.y * s, width: found.w * s, score: found.score };
}
