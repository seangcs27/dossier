import { CDN } from './holodori-cdn';

// The Hololive page's moving parts (render/hololive-html.ts draws the page; this brings it to life):
// Shiori's print (which card, its shape and place, her autograph, the stickers on it, the tilt),
// the Talent line-up, the calendar's dates and Holojang's tiles. Its data is the page's own #hl-data,
// so the page carries nothing from the data stores. The SPA's view and the page built at build time
// both call mountHololiveHub. Everything is measured in the page's unit (--u: a 1440x900 window's
// pixel, so a 1440p screen shows the same drawing, larger), read off .hl-unit.

type Card = { asset: string; name: string; shape: number; focus: number; fig: number[]; lift?: number; parts?: number[][] };
type Data = {
  cards: Card[];
  stickers: string[];
  talents: [string, string, [string, number][]][];
  calendar: [string, string, string, string, string, string][];   // name, short name, birthday, debut, face, colour
  tiles: string[];
};
type Box = { x: number; y: number; w: number; h: number };

const hit = (a: Box, z: Box, pad = 0): boolean => a.x < z.x + z.w + pad && z.x < a.x + a.w + pad && a.y < z.y + z.h + pad && z.y < a.y + a.h + pad;
const overlap = (a: Box, z: Box): number =>
  Math.max(0, Math.min(a.x + a.w, z.x + z.w) - Math.max(a.x, z.x)) * Math.max(0, Math.min(a.y + a.h, z.y + z.h) - Math.max(a.y, z.y));
const lerp = (a: number, b: number, s: number): number => a + (b - a) * s;
const clamp = (x: number): number => Math.min(1, Math.max(0, x));
const sine = (x: number): number => (1 - Math.cos(Math.PI * clamp(x))) / 2;
const smooth = (x: number): number => { x = clamp(x); return x * x * (3 - 2 * x); };
const shuffle = <T>(list: T[], r = Math.random): T[] => list.map(v => [r(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
// A small seeded random, so that a resize puts the stickers back where they were.
const rng = (s: number) => (): number => {
  s |= 0; s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const signUrl = (a: string): string => `${CDN}/resources/mov_card_sign_${a}.usm/mov_card_sign_${a}/mov_card_sign_${a}.h264.mp4`;
// A phone, a portrait window and a short one stack the page into one column (the page's styles,
// $hl-stacked: keep the two queries the same); nothing covers the print there.
const STACKED = '(max-width: 760px), (max-aspect-ratio: 23/20), (max-height: 560px)';
const phone = (): boolean => matchMedia(STACKED).matches;

export function mountHololiveHub(root: ParentNode): void {
  const stage = root.querySelector<HTMLElement>('.hl-stage');
  const json = root.querySelector('#hl-data')?.textContent;
  if (!stage || !json) return;
  const data = JSON.parse(json) as Data;
  const unit = (): number => (stage.querySelector<HTMLElement>('.hl-unit')?.offsetWidth ?? 1000) / 1000;
  // Nothing on the page drags: no ghost of the print, a picture or a link follows the pointer.
  stage.addEventListener('dragstart', e => e.preventDefault());

  const relayout = [print(stage, data, unit), lineup(stage, data), holojang(stage, data, unit)];
  calendar(stage, data);
  let last = '';
  const ro = new ResizeObserver(() => {
    if (!stage.isConnected) { ro.disconnect(); return; }
    const size = `${stage.clientWidth}x${stage.clientHeight}`;
    if (size === last) return;
    last = size;
    relayout.forEach(f => f());
  });
  ro.observe(stage);
}

// ── The print ──
// One of her cards per visit, as large as the room the name and the sections leave allows, running a
// little under them; a wide print sits low. Her autograph goes in the corner nearest the bottom right
// that nothing covers, and two or three of her stickers anywhere clear of her, the autograph and the sections.
function print(stage: HTMLElement, data: Data, unit: () => number): () => void {
  const card = data.cards[Math.floor(Math.random() * data.cards.length)];
  const el = stage.querySelector<HTMLAnchorElement>('.hl-print')!;
  const photo = el.querySelector<HTMLElement>('.hl-photo')!;
  const frame = el.querySelector<HTMLElement>('.hl-frame')!;
  const art = frame.querySelector('img')!;
  const sigBox = el.querySelector<HTMLElement>('.hl-sig')!;
  const seed = Math.floor(Math.random() * 1e9);
  art.alt = card.name;
  const write = sign(card, sigBox);
  let placeChip: (left: number, top: number, w: number) => void = () => {};

  const layout = (): void => {
    const U = unit(), deck = stage.querySelector<HTMLElement>('.hl-deck')!;
    const W = deck.clientWidth, H = deck.clientHeight, wide = card.shape > 1;
    let w: number, left: number, top: number;
    if (phone()) {
      w = W; left = 0; top = 0;
      deck.style.height = `${w / card.shape}px`;
    } else {
      deck.style.height = '';
      // a wide print may run further under the name and the sections than a tall one
      const L = (wide ? 260 : 320) * U, R = W - (wide ? 260 : 340) * U, T = 40 * U, B = H - 40 * U;
      w = Math.min(R - L, (B - T) * card.shape);
      left = L + (R - L - w) / 2;
      // a wide print sits low; the widest, the shortest, is lifted clear of the calendar
      top = wide ? B - w / card.shape - (card.lift ?? 0) * U : T + (B - T - w / card.shape) / 2;
    }
    const h = w / card.shape, b = 14 * U;
    Object.assign(el.style, { left: `${left}px`, top: `${top}px`, width: `${w}px`, height: `${h}px` });
    el.style.setProperty('--b', `${b}px`);
    deck.style.perspectiveOrigin = `${left + w / 2}px ${top + h / 2}px`;
    placeChip(left, top, w);
    // the art covers the photo, slid so she is in it; the full-size file once the baked one would be soft
    const pw = w - 2 * b, ph = h - 2 * b;
    let fw = ph * 16 / 9, fh = ph;
    if (fw < pw) { fw = pw; fh = pw * 9 / 16; }
    const fr = { x: -(fw - pw) * card.focus, y: -(fh - ph) / 2, w: fw, h: fh };
    Object.assign(frame.style, { width: `${fw}px`, height: `${fh}px`, left: `${fr.x}px`, top: `${fr.y}px` });
    const src = `holodori/${fw * devicePixelRatio > 1100 ? 'card-hd' : 'card-full'}/card-${card.asset}.webp`;
    if (art.getAttribute('src') !== src) {
      art.onerror = () => { art.onerror = null; art.src = `holodori/card-full/card-${card.asset}.webp`; };
      art.src = src;
    }
    // what covers the photo (the sections, the name), in the photo's own pixels
    const pr = photo.getBoundingClientRect();
    const covers: Box[] = phone() ? [] : Array.from(stage.querySelectorAll('.hl-sec, .hl-name')).map(c => {
      const q = c.getBoundingClientRect();
      return { x: q.left - pr.left, y: q.top - pr.top, w: q.width, h: q.height };
    });
    const sig = placeSign(sigBox, card, pw, ph, covers);
    stick(el, data.stickers, rng(seed), card, pw, ph, b, fr, [...covers, ...(sig ? [sig] : [])]);
  };
  layout();

  placeChip = tilt(el, write);
  layout();
  return layout;
}

// The print's tilt, the holo film's colours shifting with it; no flip, no spin. Three ways to it:
// - a mouse: toward the pointer, and the autograph writes itself again as it comes onto the photo;
// - a finger held on the photo (a quarter-second, without moving, which a scroll would be): toward
//   the finger for as long as it stays, the page not scrolling meanwhile; lifting it does not open the link;
// - the phone itself (the gyroscope): leaning it leans the photo, as a holo card is turned in the hand,
//   about a resting angle that follows the hand slowly (over several seconds, or a lean would barely show).
//   Android gives the readings freely; an iPhone gives none until it is asked, and only from a tap, so
//   there a "Tilt the photo" button stands on the photo's corner until it has been answered (14 December
//   2026: the first version asked from the first tap on the photo, which said nothing of what it did).
const TILT = 9;
const MOTION_KEY = 'dossier-hl-motion';
type OrientationCtor = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };

function tilt(el: HTMLElement, write: () => void): (left: number, top: number, w: number) => void {
  const set = (x: number, y: number): void => {
    x = clamp(x); y = clamp(y);
    el.classList.add('is-lit');
    el.style.setProperty('--ry', `${((x - 0.5) * TILT * 2).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${(-(y - 0.5) * TILT * 2).toFixed(2)}deg`);
    el.style.setProperty('--px', `${(x * 100).toFixed(1)}%`);
    el.style.setProperty('--py', `${(y * 100).toFixed(1)}%`);
  };
  const rest = (): void => {
    el.classList.remove('is-lit');
    for (const k of ['--rx', '--ry', '--px', '--py']) el.style.removeProperty(k);
  };
  const at = (cx: number, cy: number): void => {
    const r = el.getBoundingClientRect();
    set((cx - r.left) / r.width, (cy - r.top) / r.height);
  };

  // a mouse
  el.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') at(e.clientX, e.clientY); });
  el.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') write(); });
  el.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') rest(); });

  // a finger held on the photo
  let timer = 0, holding = false, swallow = false, start = { x: 0, y: 0 };
  el.style.setProperty('-webkit-touch-callout', 'none');
  el.addEventListener('contextmenu', e => { if (holding) e.preventDefault(); });
  el.addEventListener('touchstart', e => {
    const p = e.touches[0];
    start = { x: p.clientX, y: p.clientY };
    clearTimeout(timer);
    timer = window.setTimeout(() => { holding = true; at(start.x, start.y); write(); }, 250);
  }, { passive: true });
  el.addEventListener('touchmove', e => {
    const p = e.touches[0];
    if (holding) { e.preventDefault(); at(p.clientX, p.clientY); return; }
    if (Math.hypot(p.clientX - start.x, p.clientY - start.y) > 8) clearTimeout(timer);
  }, { passive: false });
  const lift = (): void => {
    clearTimeout(timer);
    if (!holding) return;
    holding = false;
    // the click a hold may end in is not a tap (a long press often ends in none, so this lapses)
    swallow = true;
    setTimeout(() => { swallow = false; }, 400);
    if (!gyro) rest();
  };
  el.addEventListener('touchend', lift);
  el.addEventListener('touchcancel', lift);

  // the phone itself
  let gyro = false, base: { b: number; g: number } | null = null, frame = 0, last = { b: 0, g: 0 };
  const onTurn = (e: DeviceOrientationEvent): void => {
    if (!el.isConnected) { removeEventListener('deviceorientation', onTurn); return; }
    if (e.beta == null || e.gamma == null) return;
    gyro = true;
    // the screen's own axes: on its side, the phone's front-back lean is the photo's left-right
    const angle = (screen.orientation?.angle ?? 0) % 360;
    let g = e.gamma, b = e.beta;
    if (angle === 90) [g, b] = [b, -g];
    else if (angle === 270) [g, b] = [-b, g];
    base = base ? { b: base.b + (b - base.b) * 0.004, g: base.g + (g - base.g) * 0.004 } : { b, g };
    last = { b: b - base.b, g: g - base.g };
    if (frame || holding) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!holding) set(0.5 + last.g / 28, 0.5 + last.b / 28);
    });
  };
  const listen = (): void => { removeEventListener('deviceorientation', onTurn); addEventListener('deviceorientation', onTurn); };
  const Ctor = (window as unknown as { DeviceOrientationEvent?: OrientationCtor }).DeviceOrientationEvent;
  const touch = navigator.maxTouchPoints > 0;
  // Listened for from the start: Android (and Chrome anywhere) sends readings without asking.
  if (touch && Ctor) listen();

  // a tap after a hold does nothing
  el.addEventListener('click', e => { if (swallow) { swallow = false; e.preventDefault(); } });

  // A browser that must be asked (an iPhone) and has not been: a button on the photo's corner that asks,
  // which goes once answered, or once readings come anyway (Chrome has the call and needs no asking).
  // It waits a moment first, so that where readings do come it never shows.
  let chip: HTMLButtonElement | null = null, pos = { left: 0, top: 0, w: 0 };
  const drop = (): void => { chip?.remove(); chip = null; };
  const place = (): void => { if (chip) Object.assign(chip.style, { left: `${pos.left + pos.w}px`, top: `${pos.top}px` }); };
  if (touch && typeof Ctor?.requestPermission === 'function' && !localStorage.getItem(MOTION_KEY)) setTimeout(() => {
    if (gyro || !el.isConnected) return;
    chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'hl-tilt';
    chip.innerHTML = `${PHONE_TILT}<span>Tilt the photo</span>`;
    el.after(chip);
    chip.addEventListener('click', () => {
      const done = (state: string): void => { localStorage.setItem(MOTION_KEY, state); drop(); if (state === 'granted') listen(); };
      Ctor.requestPermission!().then(done, () => done('denied'));
    });
    place();
  }, 800);
  return (left, top, w) => { pos = { left, top, w }; place(); };
}

// A phone leaning, for the button that asks for the gyroscope.
const PHONE_TILT = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="3" width="8" height="15" rx="1.6" transform="rotate(-18 12 10.5)" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 17.5a9 9 0 0 0 7 4M20 6.5a9 9 0 0 0-7-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

// Her autograph, as the game writes it: the signature video's top half is the writing in colour and
// its bottom half a white matte of it; each of the two pieces (her line, her name) is cut out of every
// frame onto two canvases, which the stylesheet lays over the art (matte inverted and multiplied,
// colour screened in), and it stops on the frame before the video's fade. Gives back what writes it again.
function sign(card: Card, box: HTMLElement): () => void {
  box.innerHTML = '';
  if (!card.parts) return () => {};
  const pieces = card.parts.map(([x, y, w, h]) => {
    const el = document.createElement('span');
    el.className = 'hl-piece';
    el.innerHTML = `<canvas class="hl-matte" width="${w}" height="${h}"></canvas><canvas class="hl-ink" width="${w}" height="${h}"></canvas>`;
    box.append(el);
    const [matte, ink] = Array.from(el.querySelectorAll('canvas')).map(c => c.getContext('2d')!);
    return { el, x, y, w, h, matte, ink };
  });
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  v.src = signUrl(card.asset);
  const clear = (): void => pieces.forEach(p => { p.ink.clearRect(0, 0, p.w, p.h); p.matte.clearRect(0, 0, p.w, p.h); });
  const draw = (): void => {
    const half = v.videoHeight / 2, s = v.videoWidth / 1280;
    clear();
    for (const p of pieces) {
      p.ink.drawImage(v, p.x * s, p.y * s, p.w * s, p.h * s, 0, 0, p.w, p.h);
      p.matte.drawImage(v, p.x * s, half + p.y * s, p.w * s, p.h * s, 0, 0, p.w, p.h);
    }
  };
  const next = (f: () => void): void => {
    if ('requestVideoFrameCallback' in v) v.requestVideoFrameCallback(f); else requestAnimationFrame(f);
  };
  let writing = false;
  const tick = (): void => {
    if (!box.isConnected) { v.pause(); v.removeAttribute('src'); v.load(); return; }
    const end = v.duration - 0.65;
    if (v.currentTime >= end) {
      v.pause();
      v.currentTime = end;
      v.addEventListener('seeked', () => { draw(); writing = false; }, { once: true });
      return;
    }
    draw();
    next(tick);
  };
  const write = (): void => {
    if (writing || v.readyState < 2) return;
    writing = true;
    clear();
    v.currentTime = 0;
    v.play().then(() => next(tick), () => { writing = false; });
  };
  v.addEventListener('canplay', write, { once: true });
  return write;
}

// The autograph as near the photo's bottom-right corner as it can sit with nothing over it: her line
// over her name, or (where that is too tall to clear a section) beside it, as the game lays them out.
// Each piece is tested on its own, the box round both being half empty.
function placeSign(box: HTMLElement, card: Card, pw: number, ph: number, covers: Box[]): Box | null {
  const pieces = Array.from(box.querySelectorAll<HTMLElement>('.hl-piece'));
  if (!card.parts || !pieces.length) return null;
  const [[, , qw, qh], [, , nw, nh]] = card.parts;
  const LAYOUTS = [
    { width: 0.3, at: [[0, 0], [qw * 0.45, qh * 0.9]] },     // her line over her name
    { width: 0.42, at: [[0, 0], [qw * 1.04, qh * 0.35]] },   // side by side
  ];
  const sizes = [[qw, qh], [nw, nh]];
  const m = 0.02 * Math.min(pw, ph), step = 0.015 * Math.min(pw, ph);
  let best: { d: number; x: number; y: number; sw: number; sh: number; parts: Box[] } | null = null;
  for (const lay of LAYOUTS) {
    const rw = Math.max(...sizes.map(([w], i) => lay.at[i][0] + w)), rh = Math.max(...sizes.map(([, h], i) => lay.at[i][1] + h));
    const k = pw * lay.width / rw, sw = rw * k, sh = rh * k;
    const parts = sizes.map(([w, h], i) => ({ x: lay.at[i][0] * k, y: lay.at[i][1] * k, w: w * k, h: h * k }));
    search: for (let dy = 0; ph - sh - m - dy >= m; dy += step) {
      for (let dx = 0; pw - sw - m - dx >= m; dx += step) {
        const d = dx + dy;
        if (best && d >= best.d) break search;
        const x = pw - sw - m - dx, y = ph - sh - m - dy;
        if (parts.some(p => covers.some(z => hit({ x: x + p.x, y: y + p.y, w: p.w, h: p.h }, z, 8)))) continue;
        best = { d, x, y, sw, sh, parts };
        break search;
      }
    }
  }
  if (!best) {
    const k = pw * 0.3 / (qw * 1.45);
    best = { d: 0, x: pw - qw * 1.45 * k - m, y: ph - (qh * 0.9 + nh) * k - m, sw: qw * 1.45 * k, sh: (qh * 0.9 + nh) * k,
      parts: [{ x: 0, y: 0, w: qw * k, h: qh * k }, { x: qw * 0.45 * k, y: qh * 0.9 * k, w: nw * k, h: nh * k }] };
  }
  const b = best;
  Object.assign(box.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.sw}px`, height: `${b.sh}px` });
  pieces.forEach((p, i) => Object.assign(p.style, { left: `${b.parts[i].x}px`, top: `${b.parts[i].y}px`, width: `${b.parts[i].w}px`, height: `${b.parts[i].h}px` }));
  return { x: b.x, y: b.y, w: b.sw, h: b.sh };
}

// Two or three of her membership stickers, picked at random and stuck at random on the photo, raised
// off it a little so they ride the tilt: never off its edge, over more than the edge of her, on the
// autograph, or where a section or the name covers the print.
function stick(el: HTMLElement, stickers: string[], r: () => number, card: Card, pw: number, ph: number, b: number, fr: Box, avoid: Box[]): void {
  el.querySelectorAll('.hl-on').forEach(e => e.remove());
  const fig = { x: fr.x + card.fig[0] * fr.w, y: fr.y + card.fig[1] * fr.h, w: (card.fig[2] - card.fig[0]) * fr.w, h: (card.fig[3] - card.fig[1]) * fr.h };
  const placed = [...avoid];
  const s = 0.17 * Math.min(pw, ph), m = 0.03 * Math.min(pw, ph);
  const want = 2 + Math.floor(r() * 2);
  let n = 0;
  for (const src of shuffle(stickers, r)) {
    if (n >= want) break;
    for (let k = 0; k < 800; k++) {
      const box = { x: m + r() * (pw - s - 2 * m), y: m + r() * (ph - s - 2 * m), w: s, h: s };
      if (placed.some(z => hit(box, z, 6)) || overlap(box, fig) > 0.25 * s * s) continue;
      placed.push(box);
      n++;
      const img = new Image();
      img.className = 'hl-on';
      img.alt = '';
      img.draggable = false;
      img.src = src;
      Object.assign(img.style, { left: `${b + box.x}px`, top: `${b + box.y}px`, width: `${s}px`, rotate: `${(r() * 28 - 14).toFixed(1)}deg` });
      el.append(img);
      break;
    }
  }
}

// ── Talent ──
// One talent standing on the card, in one of her outfits, picked at random from four (the owner's
// pick, 15 December 2026; it was as many random talents as stood in the card's width).
const FEATURED = ['shiori-novella', 'ouro-kronii', 'ninomae-inanis', 'hyakuto-kyoko'];
function lineup(stage: HTMLElement, data: Data): () => void {
  const box = stage.querySelector<HTMLElement>('.hl-lineup')!;
  const pool = data.talents.filter(([slug]) => FEATURED.includes(slug));
  const [slug, name, outfits] = (pool.length ? pool : data.talents)[Math.floor(Math.random() * (pool.length || data.talents.length))];
  const pick = [{ slug, name, outfit: outfits[Math.floor(Math.random() * outfits.length)] }];
  const layout = (): void => {
    const html = pick.map((t, n) => `<a class="hl-fig" href="#/hololive/talent/${t.slug}" style="--n: ${n}" draggable="false">` +
      `<img src="${t.outfit[0]}" alt="${t.name}" draggable="false" decoding="async" style="aspect-ratio: ${t.outfit[1]}"><span class="hl-tag" aria-hidden="true">${t.name}</span></a>`).join('');
    if (box.innerHTML !== html) box.innerHTML = html;
    // named under them, for a screen with no pointer to rest on one
    const cast = stage.querySelector<HTMLElement>('.hl-cast');
    if (cast) cast.innerHTML = pick.map(t => `<a href="#/hololive/talent/${t.slug}" draggable="false">${t.name}</a>`).join('<span aria-hidden="true"> · </span>');
  };
  layout();
  return layout;
}

// ── Calendar ──
// Today, and the next birthdays and debut anniversaries, by the reader's own clock.
function calendar(stage: HTMLElement, data: Data): void {
  const now = new Date(), day = new Date(now.getFullYear(), now.getMonth(), now.getDate()), DAY = 864e5;
  const at = (y: number, md: string): Date => {
    const [m, d] = md.split('-').map(Number);
    return new Date(y, m - 1, m === 2 && d === 29 && new Date(y, 1, 29).getMonth() !== 1 ? 28 : d);
  };
  const next = (md: string): Date => { const x = at(day.getFullYear(), md); return x < day ? at(day.getFullYear() + 1, md) : x; };
  const ord = (n: number): string => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] ?? s[v] ?? 'th'); };
  const evs = data.calendar.flatMap(([name, short, birthday, debut, face, color]) => {
    const t = { name, short, face, color };
    const b = next(birthday), a = next(debut.slice(5)), n = a.getFullYear() - Number(debut.slice(0, 4));
    return [{ t, when: b, what: 'Birthday' }, ...(n > 0 ? [{ t, when: a, what: `${ord(n)} anniversary` }] : [])];
  }).map(e => ({ ...e, in: Math.round((e.when.getTime() - day.getTime()) / DAY) })).sort((a, b) => a.in - b.in);
  const today = evs.filter(e => e.in === 0), soon = evs.filter(e => e.in > 0).slice(0, today.length ? 2 : 3);
  const fmt = (d: Date): string => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const face = (e: (typeof evs)[number]): string => `<img src="${e.t.face}" alt="" style="--c: ${e.t.color}" draggable="false">`;
  stage.querySelector('.hl-today b')!.textContent = String(day.getDate());
  stage.querySelector('.hl-today span')!.textContent = day.toLocaleDateString('en-GB', { month: 'short', weekday: 'short' }).replace(' ', ' · ');
  stage.querySelector('.hl-who')!.innerHTML =
    today.map(e => `<div class="hl-ev">${face(e)}<div><b>${e.t.name}</b><span>${e.what} · today</span></div></div>`).join('') +
    soon.map(e => `<div class="hl-ev small">${face(e)}<div><b>${e.t.short}</b><span>${e.what}</span></div><span class="hl-when">${e.in === 1 ? 'Tomorrow' : `${fmt(e.when)} · ${e.in}d`}</span></div>`).join('');
  // the page under the top sheet, which shows as it flips up: the next date and whose it is
  const page = stage.querySelector('.hl-next'), n = soon[0];
  if (page && n) page.innerHTML = `<b class="hl-next-tag">Next</b><span class="hl-next-day"><b>${n.when.getDate()}</b><span>${n.when.toLocaleDateString('en-GB', { month: 'short', weekday: 'short' }).replace(' ', ' · ')}</span></span>` +
    `<span class="hl-ev">${face(n)}<span><b>${n.t.name}</b><span>${n.what} · in ${n.in} day${n.in === 1 ? '' : 's'}</span></span></span>`;
}

// ── Holojang ──
// Under the pointer the hololive tile slides back along the line, and eight Holojang characters' tiles
// (a hand dealt at random each time) slide out of its right side, last first; each runs along the line,
// once round a loop standing over it (upside down at its top) and on to its place, and the hololive tile
// comes home. Parked, they turn over to H O L O J A N G and the arrow's tile is put down at the end. The
// pointer leaving plays it all back, faster. One clock for every tile, sampled into keyframes. On a
// screen with no pointer it plays once as it comes into view.
function holojang(stage: HTMLElement, data: Data, unit: () => number): () => void {
  const sec = stage.querySelector<HTMLElement>('.hl-jong')!;
  const logo = sec.querySelector<HTMLElement>('.hl-logo')!;
  const wts = Array.from(sec.querySelectorAll<HTMLElement>('.hl-wt'));
  const deal = (): void => {
    const hand = shuffle(data.tiles);
    wts.forEach((w, i) => { w.querySelector('img')!.src = `icons/holojong/tile/${hand[i]}.webp`; });
  };
  deal();
  // ms; px per ms per unit. Slowed on 15 December 2026, the owner's ask, from 0.62 and 140 ms apart.
  const DEG = 180 / Math.PI, LEAD = 260, GAP = 180, SPEED = 0.46, BACKOFF = 84, STEPS = 260, BACK = 280, HOME = 560;
  const REST = -11;   // the hololive tile's tilt at rest, in degrees, on the table (15 December 2026, the owner's ask)
  // The pointer leaving is the whole run backwards: the riichi stick lifts away, the letters turn back G to H
  // (the stylesheet's .is-unwinding), and only then do the tiles run the loop back into the hololive tile.
  const UNWIND = 220 + 7 * 70 + 550;
  // One path per tile, every 2 px, each point with its heading: from inside the hololive tile, round the loop, to its place.
  const pathOf = (U: number, slot: number, Tx: number, R: number) => {
    const pts: { x: number; y: number; h: number; d: number }[] = [];
    const add = (x: number, y: number, h: number): void => { pts.push({ x, y, h, d: 0 }); };
    for (let x = -BACKOFF * U; x < Tx; x += 2) add(x, 0, 0);
    for (let a = 90; a >= -270; a -= 4) add(Tx + R * Math.cos(a / DEG), -R + R * Math.sin(a / DEG), a - 90);
    for (let x = Tx; x <= slot; x += 2) add(x, 0, -360);
    add(slot, 0, -360);
    let len = 0;
    for (let k = 1; k < pts.length; k++) { len += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y); pts[k].d = len; }
    const at = (d: number) => {
      const k = pts.findIndex(p => p.d >= d);
      if (k <= 0) return pts[k < 0 ? pts.length - 1 : 0];
      const p = pts[k - 1], q = pts[k], s = (d - p.d) / ((q.d - p.d) || 1);
      return { x: lerp(p.x, q.x, s), y: lerp(p.y, q.y, s), h: lerp(p.h, q.h, s) };
    };
    return { len, at };
  };
  let anims: Animation[] = [], on = false, zone = { l: 0, t: 0, r: 0, b: 0 };
  const build = (): void => {
    const was = anims[0]?.playState === 'running' || sec.classList.contains('is-shown') || on;
    anims.forEach(a => a.cancel());
    const U = unit(), N = wts.length, Tx = 44 * U, R = 66 * U;
    const plan = wts.map((el, n) => {
      const path = pathOf(U, (44 + n * 41) * U, Tx, R);
      return { el, path, start: LEAD + (N - 1 - n) * GAP, dur: path.len / (SPEED * U) };
    });
    const TOTAL = Math.max(...plan.map(p => p.start + p.dur)) + 60;
    anims = plan.map(({ el, path, start, dur }) => {
      const frames = Array.from({ length: STEPS + 1 }, (_, i) => {
        const ms = i / STEPS * TOTAL;
        let p: { x: number; y: number; h: number; k: number; o: string };
        // it starts inside the hololive tile, smaller and under its top, so it comes out of its side
        if (ms < start) p = { x: -BACKOFF * U, y: 0, h: 0, k: 0.86, o: 'hidden' };
        else {
          const d = sine((ms - start) / dur) * path.len;
          p = { ...path.at(d), k: lerp(0.86, 1, smooth(d / (42 * U))), o: 'visible' };
        }
        const k = p.k.toFixed(3);
        return { offset: i / STEPS, visibility: p.o,
          transform: `translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,${(-1.5 * (1 - p.k) / 0.14).toFixed(2)}px) rotate(${p.h.toFixed(2)}deg) scale3d(${k},${k},${k})` };
      });
      const a = el.animate(frames, { duration: TOTAL, fill: 'both' });
      a.pause();
      return a;
    });
    // the hololive tile: off along the line to make the run, then home
    const last = LEAD + (wts.length - 1) * GAP;
    const lf = Array.from({ length: STEPS + 1 }, (_, i) => {
      const ms = i / STEPS * TOTAL, back = sine(ms / BACK) * (1 - sine((ms - last - GAP) / HOME));
      const askew = REST * (1 - sine(ms / BACK));
      return { offset: i / STEPS, transform: `translate(${(-BACKOFF * back * U).toFixed(2)}px,0) rotate(${(askew - 3 * back).toFixed(2)}deg)` };
    });
    const la = logo.animate(lf, { duration: TOTAL, fill: 'both' });
    la.pause();
    // parked: every tile turns over to its letter; back in the hololive tile: the next hand is dealt
    la.onfinish = () => { if (la.playbackRate > 0) sec.classList.add('is-shown'); else { sec.classList.remove('is-unwinding', 'is-live'); deal(); } };
    anims.push(la);
    // the ground the whole run sweeps, sampled along it, kept as offsets from the section's box
    const box = sec.getBoundingClientRect();
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    for (let i = 0; i <= 16; i++) {
      anims.forEach(a => { a.currentTime = i / 16 * TOTAL; });
      for (const el of [logo, ...wts]) {
        const q = el.getBoundingClientRect();
        l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom);
      }
    }
    anims.forEach(a => { a.currentTime = 0; });
    zone = { l: l - box.left, t: t - box.top, r: r - box.left, b: b - box.top };
    if (was) anims.forEach(a => a.finish());
  };
  // .is-live stops the hololive tile's idle wiggle while it is anywhere but at rest
  const play = (): void => { sec.classList.add('is-live'); anims.forEach(a => { a.playbackRate = 1; a.play(); }); };
  build();
  // It starts only with the pointer on the hololive tile (15 December 2026, the owner's ask: anywhere over the
  // section's corner started it), and plays back once the pointer is off the tiles' whole spread, loop and all.
  let unwind = 0;
  const inside = (e: PointerEvent, q: { left: number; top: number; right: number; bottom: number }, pad: number): boolean =>
    e.clientX >= q.left - pad && e.clientX <= q.right + pad && e.clientY >= q.top - pad && e.clientY <= q.bottom + pad;
  stage.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    if (!on) { if (inside(e, logo.getBoundingClientRect(), 8)) enter(); return; }
    const s = sec.getBoundingClientRect();
    if (!inside(e, { left: s.left + zone.l, top: s.top + zone.t, right: s.left + zone.r, bottom: s.top + zone.b }, 32)) leave();
  });
  stage.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && on) leave(); });
  const enter = (): void => {
    on = true;
    if (unwind) {   // back before the letters had turned: turn them up again where they lie
      clearTimeout(unwind); unwind = 0;
      sec.classList.remove('is-unwinding'); sec.classList.add('is-shown');
      return;
    }
    sec.classList.remove('is-unwinding');
    play();
  };
  const leave = (): void => {
    on = false;
    const reverse = (): void => { unwind = 0; anims.forEach(a => { a.playbackRate = -1; a.play(); }); };
    if (!sec.classList.contains('is-shown')) { reverse(); return; }
    sec.classList.remove('is-shown'); sec.classList.add('is-unwinding');
    unwind = window.setTimeout(reverse, UNWIND);
  };
  if (matchMedia('(hover: none)').matches) {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); play(); } }, { threshold: 0.8 });
    io.observe(sec);
  }
  return build;
}
