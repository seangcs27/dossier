import type { Operator, OperatorId } from '../types';

export const IMAGE_BASE = 'https://raw.githubusercontent.com/PuppiizSunniiz/Arknight-Images/main';
// The same repository through jsDelivr, which an image falls back to when GitHub fails
// (bindImageMirror). Not first: it fetches the whole repository before it serves a file
// from it, and for one this size that often fails (53 of 303 files that exist, 20 October
// 2026) and takes about 8.7 s when it works, against GitHub's 0.8 s.
const IMAGE_MIRROR = 'https://cdn.jsdelivr.net/gh/PuppiizSunniiz/Arknight-Images@main';

// An image from IMAGE_BASE that fails is asked of IMAGE_MIRROR once, before the image's own
// error handler runs. One capturing listener for the whole document, since an error event
// does not bubble; stopping it there keeps the element's own handler (which removes it or
// puts a placeholder in) for when the mirror fails too.
export function bindImageMirror(root: Document): void {
  root.addEventListener('error', e => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.src.startsWith(IMAGE_BASE)) return;
    e.stopImmediatePropagation();
    img.src = IMAGE_MIRROR + img.src.slice(IMAGE_BASE.length);
  }, true);
}
// Pre-cropped half-body bust portraits (a fixed 180x360 — genuinely portrait-shaped,
// unlike the square full-illustration crops in IMAGE_BASE/characters/) — the same
// asset category Sanity Gone displays as charportraits. Not in PuppiizSunniiz's repo
// (checked the full tree — no such folder there); this one's README documents it as
// exactly this: "干员半身像" (operator half-body portraits), same fan-asset-repo
// pattern as everything else this project already sources from, official art under
// Hypergryph's copyright per the repo's own disclaimer.
const PORTRAIT_BASE = 'https://cdn.jsdelivr.net/gh/yuanyan3060/ArknightsGameResource@main/portrait';

// Baked at build time by build-operator-index.mjs — one JSON file per operator, every
// operator, not just CN-supplement ones (see buildOperatorDetails there): full Operator
// objects, CN ones already shape-normalized and translated. Same-origin static file, no
// third-party API round trip, and the only path — an id the last build didn't know about
// is a wait for the next rebuild, not a live fallback.
export async function fetchOperator(id: OperatorId): Promise<Operator> {
  const res = await fetch(`operator-details/${encodeURIComponent(id)}.json`);
  if (!res.ok) throw new Error(`no baked payload for ${id}`);
  return res.json() as Promise<Operator>;
}

export function operatorAvatarUrl(id: OperatorId): string {
  return `${IMAGE_BASE}/avatars/${id}.png`;
}

// `_1` is the base/E1 look, `_2` is E2. Not every id has both (a couple of alter forms
// only ship `_2`), so this is meant to be tried with an <img onerror> fallback chain
// down to `_2` then the avatar, not asserted to exist outright.
export function operatorPortraitUrl(id: OperatorId, suffix: '1' | '2' = '1'): string {
  return `${PORTRAIT_BASE}/${id}_${suffix}.png`;
}

// The same portrait, baked into the bundle as WebP by scripts/build-operator-index.mjs and
// copied beside the page like branch-icons/. The grid asks for this first and keeps the CDN
// chain above as its fallback, because the build cannot guarantee every id was fetched.
//
// Why bother: a 117 KB PNG becomes ~21 KB, and more importantly the request stops being a
// cold CDN edge miss. On a quiet site each portrait is wanted by exactly one card, so it is
// almost never warm at the edge — measured ~800-1200 ms cold against ~160-180 ms warm.
export function operatorPortraitLocalUrl(id: OperatorId): string {
  return `portraits/${encodeURIComponent(id)}.webp`;
}

// An Arknights: Endfield operator's card art, the same 180x360 bust, baked by
// scripts/build-endfield-index.mjs from the Endfield wiki. Keyed by the game's own id.
export function endfieldPortraitUrl(id: string): string {
  return `endfield/portraits/${encodeURIComponent(id)}.webp`;
}

// The same operator's full illustration, baked by the same script to 1024px WebP.
export function endfieldSplashUrl(id: string): string {
  return `endfield/splash/${encodeURIComponent(id)}.webp`;
}

// The same operator's filmstrip frame, cut from that illustration's original by the same script.
export function endfieldFrameUrl(id: string): string {
  return `endfield/frames/${encodeURIComponent(id)}.webp`;
}

// One of Endfield's glyphs: an operator's class, element or weapon type, baked by the same
// script. Named for the kind and the value's own name ('Great Sword' is weapon-great-sword).
// A value the build has no glyph for is a 404, so callers hide the <img> on error.
export function endfieldIconUrl(kind: 'class' | 'element' | 'weapon', name: string): string {
  return `endfield/icons/${kind}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.webp`;
}

// The faction badge printed on the back of a card and in the detail page's header, keyed
// by the game's own faction id ('rim', 'kjerag', 'penguin'). Baked into the bundle by the
// build like branch-icons/, and held as a mask rather than a picture, so whatever shows it
// can tint it. About 4 KB each, one per faction rather than one per operator.
export function factionLogoUrl(nationId: string): string {
  return `faction-logos/${encodeURIComponent(nationId)}.webp`;
}

// The square avatar for one specific outfit, keyed by the same suffix `arts[].suffix`
// carries ('2', 'summer#4', ...). Every skin has one, and at ~55KB it is roughly a
// hundredth of the full illustration — which matters because the detail page's skin rail
// renders these at 64px. Suffix '1' is the base look, whose avatar carries no suffix.
export function operatorSkinAvatarUrl(id: OperatorId, suffix: string): string {
  const stem = suffix === '1' ? id : `${id}_${suffix}`;
  return `${IMAGE_BASE}/avatars/${encodeURIComponent(stem)}.png`;
}

// The detail page's artwork, resized on the way through a public image proxy.
//
// The source files are the reason a detail page is slow: they are full-size square PNGs,
// and SilverAsh's E2 is 3.4 MB and took 2.8 s to arrive when measured. The same image at
// 1024px WebP is 186 KB and lands in about 0.1 s. Baking these like the card portraits
// would mean ~1,360 illustrations and hundreds of megabytes in the bundle, so this is the
// one image set that stays remote.
//
// wsrv.nl caches a year, so only the first visitor to an operator pays. Callers keep the
// raw URL as an onerror fallback — if the proxy ever disappears the page is merely slow
// again rather than broken.
//
// The proxy decodes its `url` twice, so an escape in the source has to be escaped once more
// to survive: every outfit's file has a "#" in its name ("…_epoque%234.png"), which
// otherwise reached the proxy's fetch as a bare "#", cut the path short, and came back 404.
// That was 533 of the 1,363 illustrations, each then falling back to its 6-7 MB original.
export function artUrl(rawUrl: string, width: number, quality = 82): string {
  const source = rawUrl.replace(/^https?:\/\//, '').replace(/%/g, '%25');
  return `https://wsrv.nl/?url=${encodeURIComponent(source)}&w=${width}&output=webp&q=${quality}`;
}

// A material's icon, keyed by item_table's iconId ('MTL_SL_BN'), which is not the item id
// ('30125'). Baked at 96px for the costs the detail page prices; the build only fetches the
// ~90 a payload actually references, so callers hide the <img> on error for any it missed.
export function itemIconUrl(iconId: string): string {
  return `item-icons/${encodeURIComponent(iconId)}.webp`;
}

// The game's own elite badge (0, 1, 2), baked at 40px. White on transparent: callers use
// it as a CSS mask so it takes the text colour.
export function eliteIconUrl(phase: number): string {
  return `elite-icons/${phase}.webp`;
}

// The game's own potential rank badge (1-6), baked at 48px. Full colour — the rank is in
// which strokes are blue — so it's shown as an image, never masked.
export function potentialIconUrl(rank: number): string {
  return `potential-icons/${rank}.webp`;
}

// An event's banner, baked at 960px wide from the wiki's 1560x500 original. Takes the
// `banner` stem events.json carries, which is empty for one the build could not fetch.
export function eventBannerUrl(banner: string): string {
  return `event-banners/${banner}.webp`;
}

export function skillIconUrl(skillId: string): string {
  return `${IMAGE_BASE}/skills/skill_icon_${encodeURIComponent(skillId)}.png`;
}

// A base skill's badge ('bskill_ws_nian'), a 36px full-colour disc, ~2 KB — Arknight-Images CDN.
export function riicSkillIconUrl(skillIcon: string): string {
  return `${IMAGE_BASE}/ui/infrastructure/skill/${encodeURIComponent(skillIcon)}.png`;
}

// A module's type badge ('gua-y'), ~1.5 KB — Arknight-Images CDN. The game writes two of them
// with a capital ('dec-X', 'WAH-Y'); every file there is lower case.
export function moduleTypeIconUrl(typeIcon: string): string {
  return `${IMAGE_BASE}/equip/type/${encodeURIComponent(typeIcon.toLowerCase())}.png`;
}

// A module's own illustration, keyed by uniEquipId. The upstream PNG is ~300 KB, so callers
// pass it through artUrl() to resize it rather than pulling it whole.
export function moduleImageUrl(uniEquipId: string): string {
  return `${IMAGE_BASE}/equip/icon/${encodeURIComponent(uniEquipId)}.png`;
}

// White monochrome glyph on transparency. Takes the CSS slug ('defender', 'vanguard'),
// not the game enum — there are only eight, so they cache across the whole grid.
// Baked into the bundle like the branch icons, and for the same reason: an icon almost
// nobody requests is almost never warm at a CDN edge, so it was costing between half a
// second and nearly three on a first view. With these local the grid touches no third
// party at all. Takes the CSS slug ('vanguard', 'defender') — the game's own enum values
// do not name the upstream files.
export function classIconUrl(slug: string): string {
  return `class-icons/${encodeURIComponent(slug)}.webp`;
}

// Archetype/branch glyph, keyed by subProfessionId. Downloaded from arknights.wiki.gg's
// `Category:Branch icons` at build time (see fetchBranchIcons in
// scripts/build-operator-index.mjs) and served from our own origin — the previous source,
// Aceship's mirror, stopped updating in 2022 and was missing every branch added since.
// The download is best-effort — a branch the wiki has no icon for, or a failed fetch, just
// leaves a gap — so callers still hide the <img> on error rather than showing a broken one.
export function archetypeIconUrl(subProfessionId: string): string {
  return `branch-icons/${encodeURIComponent(subProfessionId)}.png`;
}
