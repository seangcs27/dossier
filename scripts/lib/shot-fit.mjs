// What the two Live2D checks (l2d-check.mjs, ak-l2d-check.mjs) share: the browser they drive, and
// reading a shot.
import { existsSync } from 'node:fs';
import sharp from 'sharp';

const WIDTH = 160; // the shots are compared at this width

const BROWSERS = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

export const executablePath = BROWSERS.find(candidate => candidate && existsSync(candidate));
if (!executablePath) throw new Error('no Chrome or Edge found: set CHROME_PATH');

// Grey levels, and where the picture is: the still is shot over magenta, so its art is every
// pixel that is not. A recording on a card (white, a colour) is then compared on the art alone.
export async function grey(png) {
  const { data, info } = await sharp(png).resize({ width: WIDTH }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const n = info.width * info.height;
  const g = new Float32Array(n);
  const art = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const [r, gr, b] = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
    g[i] = 0.3 * r + 0.59 * gr + 0.11 * b;
    art[i] = Number(255 - r + gr + 255 - b > 90);
  }
  return { g, art, w: info.width, h: info.height };
}
