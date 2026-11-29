// Checks the Live2D and the battle sprite of every Arknights piece that has a Live2D, on the
// operator's own page, at two sizes:
//
//   desktop  Live2D is on, plays, and carries the recorded fit; its first frame lies on the still;
//            the sprite plays; the viewer plays it too, hides it zoomed in and shows it again at
//            fit; the switch off takes it from the page and the viewer, and on brings it back.
//   phone    Live2D is off, the sprite plays under the art, and the switch turns Live2D on.
//
//   node scripts/ak-l2d-check.mjs <site-url> [operator-id ...] [--spa] [--out <dir>]
//        <site-url> is the site's root, the deployed one (https://seangcs27.github.io/dossier/)
//        or a local build served over http; --spa for the webpack build's hash routes.
//        With no ids, every operator whose payload in src/shared/generated has a Live2D.
//        --out keeps each piece's pair of shots there.
//
// Exits 1 if any piece fails. Needs Chrome or Edge (CHROME_PATH names one). Fetches each Live2D
// from the wiki or GitHub, 1 to 10 MB each, so a full run is some hundreds of MB and some minutes.
import { readdirSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
import { executablePath, grey } from './lib/shot-fit.mjs';

const DETAILS = 'src/shared/generated/operator-details';
const SCALE_TOLERANCE = 0.04; // 4% larger or smaller
const SHIFT_TOLERANCE = 0.03; // 3% of the picture's width or height
const GAIN = 0.1; // correlation the best fit has to gain over the picture as it is
const MAGENTA = 105; // the ground's grey level
const LOAD_TIMEOUT = 90000;
const DESKTOP = { width: 1400, height: 900 };
const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true };

const args = process.argv.slice(2);
const spa = args.includes('--spa');
const outAt = args.indexOf('--out');
const out = outAt >= 0 ? args[outAt + 1] : null;
const [site, ...named] = args.filter((a, i) => !a.startsWith('--') && (outAt < 0 || i !== outAt + 1));
if (!site) {
  console.error('usage: node scripts/ak-l2d-check.mjs <site-url> [operator-id ...] [--spa] [--out <dir>]');
  process.exit(2);
}

const artsOf = id => JSON.parse(readFileSync(`${DETAILS}/${id}.json`, 'utf8')).arts ?? [];
const animatedOperators = () => readdirSync(DETAILS).map(f => f.slice(0, -5)).filter(id => artsOf(id).some(a => a.l2d));
const urlOf = id => spa ? `${site.replace(/\/?(index\.html)?$/, '/index.html')}#/op/${id}` : `${site.replace(/\/?$/, '/')}op/${id}/`;

if (out) await mkdir(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath, headless: true, protocolTimeout: 120000 });

// The page at a size, with the switch as a first visit has it: a new tab, since a hash route
// does not reload the module that holds it.
async function open(id, viewport) {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  await page.goto(urlOf(id), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.splash', { timeout: 30000 });
  return page;
}

async function showArt(page, index) {
  await page.evaluate(i => document.querySelector(`.splash-thumb[data-value="${i}"]`)?.click(), index);
}

// Waits until the video has a frame and its time moves.
async function plays(page, selector) {
  await page.waitForFunction(s => {
    const v = document.querySelector(s);
    return v && (v.error || (v.readyState >= 2 && v.currentTime > 0.1 && !v.paused));
  }, { timeout: LOAD_TIMEOUT }, selector).catch(() => { throw new Error(`${selector} does not play`); });
  const error = await page.$eval(selector, v => v.error && (v.error.message || 'media error'));
  if (error) throw new Error(`${selector}: ${error}`);
}

const sourceOf = (page, selector) => page.$eval(selector, v => v.src);
const pause = ms => new Promise(r => setTimeout(r, ms));
const expect = (ok, what) => { if (!ok) throw new Error(what); };
const sameUrl = (a, b) => new URL(a).href === new URL(b).href;

const hasFit = (page, selector, [k, x, y]) => page.$eval(selector, (v, want) => {
  const probe = document.createElement('i');
  probe.style.transform = want;
  return v.style.transform === probe.style.transform;
}, `translate(${x}%, ${y}%) scale(${k})`);

// The recording's first frame over magenta and then its still over magenta, in the still's box.
async function shootPair(page) {
  await page.waitForFunction(() => {
    const i = document.querySelector('.splash-backdrop');
    return i.complete && i.naturalWidth > 0;
  }, { timeout: LOAD_TIMEOUT });
  await page.evaluate(async () => {
    const v = document.querySelector('.splash-video');
    v.pause();
    const seeked = new Promise(r => v.addEventListener('seeked', r, { once: true }));
    v.currentTime = 0.01;
    await seeked;
    const style = Object.assign(document.createElement('style'), { id: 'ak-l2d-check' });
    style.textContent = `body *:not(:has(.splash-live)):not(.splash-live):not(.splash-live *) { visibility: hidden !important; }
      .splash-live { background: #f0f !important; }`;
    document.head.append(style);
  });
  const show = (video, still) => page.evaluate((v, s) => {
    document.querySelector('.splash-video').style.opacity = v;
    document.querySelector('.splash-backdrop').style.opacity = s;
  }, video, still);
  const clip = await page.$eval('.splash-backdrop', i => {
    i.scrollIntoView({ block: 'center' });
    const b = i.getBoundingClientRect();
    return { x: b.x + scrollX, y: b.y + scrollY, width: b.width, height: b.height };
  });
  await show('1', '0');
  await pause(300);
  const video = await page.screenshot({ clip });
  await show('0', '1');
  await pause(300);
  const still = await page.screenshot({ clip });
  return { video, still };
}

// How the recording's opaque part correlates with the still where it would lie scaled by k about
// the centre and moved by (dx, dy) pixels. Not a colour difference: the game lights a recording
// otherwise than its still, and by difference Ines's dark figure matched best drawn small.
function correlation(video, still, k, dx, dy, step) {
  const { w, h } = video;
  let [n, sa, sb, saa, sbb, sab] = [0, 0, 0, 0, 0, 0];
  for (let y = 0; y < h; y += step) {
    const sy = Math.round((y - h / 2) * k + dy + h / 2);
    for (let x = 0; x < w; x += step) {
      if (!video.art[y * w + x]) continue;
      const sx = Math.round((x - w / 2) * k + dx + w / 2);
      const a = video.g[y * w + x];
      const b = sx < 0 || sx >= w || sy < 0 || sy >= h ? MAGENTA : still.g[sy * w + sx];
      n++;
      sa += a;
      sb += b;
      saa += a * a;
      sbb += b * b;
      sab += a * b;
    }
  }
  return (n * sab - sa * sb) / Math.sqrt((n * saa - sa * sa) * (n * sbb - sb * sb));
}

// The scale and shift that best lay the recording over the still: coarsely, then round the best.
function bestFit(video, still) {
  const asIs = correlation(video, still, 1, 0, 0, 1);
  let coarse = { r: -1 };
  for (let i = -10; i <= 16; i++) {
    for (let dy = -40; dy <= 40; dy += 2) {
      for (let dx = -40; dx <= 40; dx += 2) {
        const r = correlation(video, still, 1 + i * 0.03, dx, dy, 3);
        if (r > coarse.r) coarse = { r, k: 1 + i * 0.03, dx, dy };
      }
    }
  }
  let best = { r: asIs, k: 1, dx: 0, dy: 0 };
  for (let i = -3; i <= 3; i++) {
    const k = coarse.k + i / 100;
    for (let dy = coarse.dy - 2; dy <= coarse.dy + 2; dy++) {
      for (let dx = coarse.dx - 2; dx <= coarse.dx + 2; dx++) {
        const r = correlation(video, still, k, dx, dy, 1);
        if (r > best.r) best = { r, k, dx, dy };
      }
    }
  }
  return { scale: best.k, x: best.dx / video.w, y: best.dy / video.h, r: best.r, asIs };
}

async function checkFit(page, name) {
  const { video, still } = await shootPair(page);
  if (out) {
    await writeFile(`${out}/${name}-video.png`, video);
    await writeFile(`${out}/${name}-still.png`, still);
  }
  // Compared over the recording's own opaque part, since it has only the figure and the effects.
  const fit = bestFit(await grey(video), await grey(still));
  const off = (Math.abs(fit.scale - 1) > SCALE_TOLERANCE || Math.abs(fit.x) > SHIFT_TOLERANCE || Math.abs(fit.y) > SHIFT_TOLERANCE)
    && fit.r - fit.asIs > GAIN;
  const pct = n => `${(n * 100).toFixed(1)}%`;
  expect(!off, `off by scale ${fit.scale.toFixed(3)}, x ${pct(fit.x)}, y ${pct(fit.y)} (correlation ${fit.asIs.toFixed(2)} as is, ${fit.r.toFixed(2)} fitted)`);
}

// By the element's own click, since the sprite and the rail lie over parts of the art.
const press = (page, selector) => page.$eval(selector, e => e.click());

async function closeViewer(page) {
  await press(page, '.art-viewer [data-av="close"]');
  await page.waitForFunction(() => !document.querySelector('.art-viewer[open]'), { timeout: 10000 });
}

async function checkViewer(page, art) {
  const opacity = () => page.$eval('.art-viewer .av-l2d', v => getComputedStyle(v).opacity);
  await press(page, '.splash-img');
  try {
    await page.waitForSelector('.art-viewer[open] .av-l2d', { timeout: 10000 }).catch(() => { throw new Error('has no Live2D'); });
    expect(sameUrl(await sourceOf(page, '.art-viewer .av-l2d'), art.l2d), 'plays another file');
    expect(await hasFit(page, '.art-viewer .av-l2d', art.l2dFit), 'lacks the recorded fit');
    await plays(page, '.art-viewer .av-l2d');
    await press(page, '.art-viewer [data-av="in"]');
    await pause(500);
    expect(await opacity() === '0', 'keeps the Live2D zoomed in');
    await press(page, '.art-viewer [data-av="fit"]');
    await pause(500);
    expect(await opacity() === '1', 'hides the Live2D at fit');
  } finally {
    await closeViewer(page);
  }
}

const switchState = page => page.$eval('.splash-motion', b => b.getAttribute('aria-checked'));
const toggle = page => press(page, '.splash-motion');

async function checkSwitch(page) {
  await toggle(page);
  expect(await switchState(page) === 'false', 'does not turn off');
  expect(!await page.$('.splash-video'), 'leaves the Live2D');
  await page.waitForFunction(() => {
    const i = document.querySelector('img.splash-img');
    return i?.complete && i.naturalWidth > 0;
  }, { timeout: LOAD_TIMEOUT }).catch(() => { throw new Error('off, no still'); });
  await press(page, '.splash-img');
  await page.waitForSelector('.art-viewer[open]');
  const viewerPlays = await page.$('.art-viewer .av-l2d');
  await closeViewer(page);
  expect(!viewerPlays, 'off, the viewer still plays');
  await toggle(page);
  expect(await switchState(page) === 'true' && await page.$('.splash-video'), 'does not turn on again');
}

// A check that fails is kept and the next one still runs.
async function collect(failures, where, run) {
  try {
    await run();
  } catch (e) {
    failures.push(`${where}: ${String(e.message || e).split('\n')[0]}`);
  }
}

async function checkDesktop(page, art, index, name, failures) {
  await showArt(page, index);
  const at = (what, run) => collect(failures, `desktop ${what}`, run);
  await at('Live2D', async () => {
    expect(await switchState(page) === 'true', 'switch is off');
    expect(sameUrl(await sourceOf(page, '.splash-video'), art.l2d), 'plays another file');
    expect(await hasFit(page, '.splash-video', art.l2dFit), 'lacks the recorded fit');
    await plays(page, '.splash-video');
  });
  await at('sprite', async () => {
    if (!art.sprite) return;
    expect(sameUrl(await sourceOf(page, '.splash-sprite video'), art.sprite), 'plays another file');
    await plays(page, '.splash-sprite video');
  });
  await at('viewer', () => checkViewer(page, art));
  await at('switch', () => checkSwitch(page));
  await at('fit', async () => {
    await plays(page, '.splash-video');
    await checkFit(page, name);
  });
  await page.evaluate(() => document.getElementById('ak-l2d-check')?.remove());
}

async function checkPhone(page, art, index, failures) {
  await showArt(page, index);
  const at = (what, run) => collect(failures, `phone ${what}`, run);
  await at('Live2D', async () => {
    expect(await switchState(page) === 'false', 'switch is on at first');
    expect(!await page.$('.splash-video'), 'plays at first');
  });
  await at('sprite', async () => {
    if (!art.sprite) return;
    await plays(page, '.splash-sprite video');
    const overlap = await page.evaluate(() => document.querySelector('.splash-img').getBoundingClientRect().bottom
      - document.querySelector('.splash-sprite').getBoundingClientRect().top);
    expect(overlap <= 1, `over the art by ${Math.round(overlap)}px`);
  });
  await at('switch', async () => {
    await toggle(page);
    expect(await switchState(page) === 'true', 'does not turn on');
    await plays(page, '.splash-video');
    await toggle(page);
  });
}

let failed = 0;
let total = 0;
for (const id of named.length ? named : animatedOperators()) {
  const pieces = artsOf(id).map((art, index) => ({ art, index })).filter(p => p.art.l2d);
  const pages = [];
  try {
    for (const viewport of [DESKTOP, PHONE]) pages.push(await open(id, viewport));
    const [desktop, phone] = pages;
    for (const { art, index } of pieces) {
      const failures = [];
      // A tab in the background holds its videos back.
      await desktop.bringToFront();
      await checkDesktop(desktop, art, index, `${id}-${index}`, failures);
      await phone.bringToFront();
      await checkPhone(phone, art, index, failures);
      total++;
      if (failures.length) failed++;
      console.log(`${id}-${index}\t${failures.length ? 'FAIL' : 'ok'}\t${art.label}${failures.map(f => `\n    ${f}`).join('')}`);
    }
  } catch (e) {
    total++;
    failed++;
    console.log(`${id}\tERROR\t${String(e.message || e).split('\n')[0]}`);
  }
  for (const page of pages) await page.close();
}
await browser.close();
console.log(`${total - failed} of ${total} pieces pass`);
process.exit(failed ? 1 : 0);
