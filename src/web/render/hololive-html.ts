import { crumbsHtml, escHtml } from '../format';
import { getHolodoriCards, getHolodoriCharacters, getHolodoriTalent } from '../holodori-index';
import { AFFECTION, AFFINITY_UNLOCKS, AFFINITY_WAYS, GIFTS, GROUPS, UNLOCKS, type Gift, type Member } from '../holojong-members';
import { LINKS } from '../holojong-links';
import { PROFILES } from '../holojong-profiles';
import { PROFILES_EN } from '../holojong-profiles-en';
import { getTalents } from '../talent-index';

// The Hololive page (#/hololive), where the sidebar's tile lands, which leads to hololive's two
// games and to its talent; and Holojang's characters (#/holojong). Both in hololive Dreams' world
// (_holodori.scss). No DOM and no window: the view and the pages built at build time (site/)
// draw from this.

const members = GROUPS.flatMap(([, list]) => list);

// A Holojang character's art: the bust the official site shows for her, on transparency
// (icons/holojong/art/).
const portrait = (id: string, alt = ''): string =>
  `<img src="icons/holojong/art/${id}.webp" alt="${escHtml(alt)}" width="480" height="644" loading="lazy" decoding="async" onerror="this.remove()">`;

// ── The Hololive page ──
// Shiori Novella's holo print in the middle, her name and the way into hololive Dreams beside it,
// and the other three ways in stuck round it, over its edges (13 and 14 December 2026, the owner's
// design, worked out in a mock over two days):
// - the print is one of her cards' own illustrations, in a photograph's white border, shaped to the
//   card (a portrait or a landscape), with her autograph written in its corner as the game writes it
//   and two or three of her membership stickers stuck on it; it tilts toward the pointer under a
//   faint holographic film;
// - Talent, one of four talents standing on its card (bottom left), in one of her outfits;
// - Holojang, a hololive mahjong tile: under the pointer the tiles come out of it, run round a loop
//   and park as H O L O J A N G, then turn over, and a riichi stick is put down after them;
// - the Calendar (top right), a tear-off desk pad with today and the next dates.
// The page is drawn the same at every build; what is picked per visit (her card, the stickers, the
// line-up, the Holojang hand) and what the reader's clock decides (the calendar) is hololive-hub.ts's,
// from the data carried in #hl-data.

// Her cards the print shows, one per visit, picked by the owner. For each: the print's shape (width
// over height), where she stands across the 16:9 art (0 left, 1 right), the box her figure fills in
// the art (x0, y0, x1, y1, as shares; no sticker goes on her), how far a wide print is lifted (in the
// page's 1440-wide units), and the two pieces of her autograph in the game's 1280x720 signature frame
// (x, y, w, h), read off the signature videos. The 4-star has no autograph in the game.
// scripts/build-holodori-index.mjs bakes these four at full size (holodori/card-hd/): keep the lists together.
export const HUB_CARDS = [
  { asset: '04013-5-uniq-0083-00', shape: 0.92, focus: 0.5, fig: [0.35, 0, 0.6, 1], parts: [[16, 40, 536, 392], [784, 352, 448, 368]] },
  { asset: '04013-5-uniq-0052-00', shape: 4 / 3, focus: 0.3, fig: [0.14, 0, 0.56, 1], parts: [[536, 16, 728, 256], [744, 304, 496, 400]] },
  { asset: '04013-5-uniq-0123-00', shape: 4 / 3, focus: 0.78, fig: [0.47, 0, 0.9, 1], parts: [[40, 48, 544, 328], [808, 344, 440, 376]] },
  { asset: '04013-4-cmmn-0000-00', shape: 16 / 9, focus: 0.5, lift: 100, fig: [0.32, 0, 0.82, 1] },
];
const HUB_HOLOMEM = 'chr-04013';

const ARROW = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M10.5 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CAL_ICON = '<svg class="hl-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3.5h11v10h-11zM2.5 6.5h11M5.5 1.5v3M10.5 1.5v3M5.5 10h.01M8 10h.01M10.5 10h.01"></path></svg>';

// A mahjong tile as a block: its two broad faces and its four edges. `top` is what lies up.
const blockHtml = (cls: string, top: string, bot = '', style = ''): string =>
  `<span class="${cls}"${style ? ` style="${style}"` : ''}><span class="hl-shd"></span><span class="hl-fl"><span class="hl-f hl-f-bot">${bot}</span><span class="hl-f hl-f-bk"></span><span class="hl-f hl-f-lf"></span><span class="hl-f hl-f-rt"></span><span class="hl-f hl-f-fr"></span><span class="hl-f hl-f-top">${top}</span></span></span>`;

// What the page's script needs and the page does not show, as JSON (`<` escaped, so no string in it can close the script).
const dataHtml = (data: unknown): string =>
  `<script type="application/json" id="hl-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

/** The Hololive page's body. */
export function hololiveHtml(): string {
  const talents = getTalents();
  const shiori = getHolodoriCharacters().find(c => c.id === HUB_HOLOMEM);
  const cards = new Map(getHolodoriCards().map(c => [c.asset, c]));
  const data = {
    cards: HUB_CARDS.map(c => ({ ...c, name: cards.get(c.asset)?.name ?? '' })),
    stickers: (shiori?.stickers ?? []).map(s => s.art),
    talents: talents.map(t => [t.slug, t.name, t.outfits.map(o => [o.art, o.ratio])]),
    calendar: getHolodoriTalent().filter(c => c.avatar && c.birthday).map(c => [c.name, c.shortName, c.birthday, c.debut, c.avatar, c.colors[0] ?? '#7aa6c9']),
    tiles: members.map(m => m[0]),
  };
  const outfits = talents.reduce((n, t) => n + t.outfits.length, 0);
  const word = [...'HOLOJANG'].map((ch, i) =>
    blockHtml('hl-wt', '<img alt="" draggable="false" decoding="async">', `<b>${ch}</b>`, `--n: ${i}`)).join('');
  return `
    <div class="hl-page"><div class="hl-stage">
      <span class="hl-unit" aria-hidden="true"></span>
      <div class="hl-deck">
        <a class="hl-print" href="#/holodori" draggable="false" aria-label="Open Hololive Dreams">
          <span class="hl-photo"><span class="hl-frame"><img alt="" draggable="false" decoding="async"></span>
            <span class="hl-sig"></span>
            <span class="hl-holo"></span><span class="hl-glitter"></span><span class="hl-sheen"></span></span>
        </a>
      </div>
      <a class="hl-name" href="#/holodori" draggable="false">
        <h2 class="hl-castle"><img src="icons/holodori/logo-dreams.webp" alt="hololive Dreams" width="900" height="502" decoding="async" draggable="false">${[1, 2, 3, 4, 5].map(n => `<i class="hl-spark s${n}" aria-hidden="true"></i>`).join('')}</h2>
        <span class="hl-open">Open Hololive Dreams <i>${ARROW}</i></span>
      </a>
      <section class="hl-sec hl-cal" aria-labelledby="hl-cal">
        <a class="hl-cal-link" href="#/hololive/calendar" aria-label="Open Calendar" draggable="false"></a>
        <span class="hl-under hl-u2"></span><span class="hl-under hl-u1"><span class="hl-next"></span></span>
        <div class="hl-sheet">
          <header>${CAL_ICON}<h2 id="hl-cal">Calendar</h2></header>
          <div class="hl-pad"><div class="hl-today"><b></b><span></span></div><div class="hl-who"></div></div>
        </div>
        <span class="hl-rings" aria-hidden="true"><i></i><i></i><i></i></span>
      </section>
      <section class="hl-sec hl-jong" aria-labelledby="hl-jong">
        <h2 class="hl-sr" id="hl-jong">Holojang</h2>
        <a class="hl-cover" href="#/holojong" aria-label="Open Holojang" draggable="false"></a>
        <div class="hl-row" aria-hidden="true"><span class="hl-word">${blockHtml('hl-logo hl-blue', '<i></i>')}${word}${blockHtml('hl-stick', '<i></i>')}</span></div>
      </section>
      <section class="hl-sec hl-talent" aria-labelledby="hl-talent">
        <span class="hl-card"></span>
        <div class="hl-words">
          <div class="hl-ttl"><h2 id="hl-talent">Talent</h2><a class="hl-go" href="#/hololive/talent" aria-label="Open Talent" draggable="false">${ARROW}</a></div>
          <p class="hl-stat"><b>${talents.length}</b> talents<br><b>${outfits}</b> outfits</p>
        </div>
        <div class="hl-lineup"></div>
        <p class="hl-cast"></p>
      </section>
    </div></div>
    ${dataHtml(data)}
  `;
}

function memberHtml([id, name, nameJa, gift]: Member): string {
  return `
    <li class="jong-member">
      <a class="jong-tile" href="#/holojong/${id}" aria-label="${escHtml(name)}">${portrait(id)}</a>
      <b><a href="#/holojong/${id}">${escHtml(name)}</a></b>
      <span class="jong-ja" lang="ja">${escHtml(nameJa)}</span>
      <span class="jong-fav">${escHtml(GIFTS[gift][0][1])}</span>
    </li>`;
}

// One set of gifts: its three, with what each gives, and who likes them.
function giftHtml(gift: Gift): string {
  return `
    <li class="jong-gift">
      <ul class="jong-items">${GIFTS[gift].map(([ja, en], i) => `
        <li><b>${escHtml(en)}</b> <span lang="ja">${escHtml(ja)}</span> <small>+${AFFECTION[i].toLocaleString('en-US')}</small></li>`).join('')}
      </ul>
      <ul class="jong-fans">${members.filter(m => m[3] === gift).map(([id, name]) => `
        <li data-tip="${escHtml(name)}">${portrait(id, name)}</li>`).join('')}
      </ul>
    </li>`;
}

// The rows of a set of unlocks, as the characters page and a character's own both draw them.
const rowsHtml = (rows: [string, string][]): string =>
  `<dl class="jong-unlocks">${rows.map(([when, what]) => `
            <div><dt>${when}</dt><dd>${what}</dd></div>`).join('')}
          </dl>`;

// Affection: how it is raised and what it unlocks, the same for every character.
const affinityHtml = (): string => `
          <h3 class="hm-head">Affection <small>raised by playing</small></h3>
          ${rowsHtml(AFFINITY_WAYS)}
          ${rowsHtml(AFFINITY_UNLOCKS)}`;

/** Holojang's characters, their favourite gifts and what each one unlocks. */
export function holojongHtml(): string {
  return `
    <div class="roster-page jong-page">
      <header class="hd-head">
        <h2 class="hd-title">Holojang</h2>
        <p class="hd-sub">hololive Mahjong -Holojang- · ${members.length} characters. They differ in looks and voice; none changes how a match is played.</p>
      </header>
      <div class="jong-groups">${GROUPS.map(([group, list]) => `
        <section class="jong-group">
          <h3 class="hm-head">${escHtml(group)} <small>${list.length}</small></h3>
          <ul>${list.map(memberHtml).join('')}</ul>
        </section>`).join('')}
      </div>
      <section class="hm-section">
        <h3 class="hm-head">Favourite Gifts <small>affection given</small></h3>
        <ul class="jong-gifts">${(Object.keys(GIFTS) as Gift[]).map(giftHtml).join('')}</ul>
      </section>
      <section class="hm-section">
        <h3 class="hm-head">Star rank unlocks <small>the same for every character</small></h3>
        ${rowsHtml(UNLOCKS)}
      </section>
      <section class="hm-section jong-affinity">
        ${affinityHtml()}
      </section>
    </div>
  `;
}

/** Whether Holojang has the character. */
export const knowsJongMember = (id: string): boolean => members.some(m => m[0] === id);

const full = (id: string, alt: string): string =>
  `<img src="icons/holojong/full/${id}.webp" alt="${escHtml(alt)}" width="560" height="800" decoding="async" onerror="this.remove()">`;

function jongStep(m: Member, group: string, rel: 'prev' | 'next'): string {
  const arrow = rel === 'prev' ? '<path d="M10 3.5L5.5 8l4.5 4.5"></path>' : '<path d="M6 3.5L10.5 8 6 12.5"></path>';
  return `
    <a class="hm-step ${rel}" href="#/holojong/${m[0]}" rel="${rel}" aria-label="${rel === 'prev' ? 'Previous' : 'Next'}: ${escHtml(m[1])}">
      <svg viewBox="0 0 16 16" aria-hidden="true">${arrow}</svg>
      <span><small>${escHtml(group)}</small>${escHtml(m[1])}</span>
    </a>`;
}

// Her in-game profile: the English (ours) over the Japanese the game prints.
function profileHtml(id: string): string {
  const p = PROFILES[id];
  if (!p) return '';
  const en = PROFILES_EN[id] ?? [];
  return `
          <h3 class="hm-head">Profile</h3>
          <div class="jc-profile-text">
            ${en.length ? `<p class="jc-en">${en.map(escHtml).join(' ')}</p>` : ''}
            <p class="jc-jp" lang="ja">${p.ja.map(escHtml).join('<br>')}</p>
            <p class="jc-note">The game's own text, in Japanese${en.length ? "; the English is an unofficial translation" : ''}. <a href="${escHtml(p.source)}" target="_blank" rel="noopener noreferrer">Source</a></p>
          </div>`;
}

// Every picture of her the pages have: the game's full-length art and bust, and her two
// illustrations, before and after her awakening, and her mahjong tile. Each opens at its own size.
function galleryHtml(id: string, name: string): string {
  const shots: [string, string, string][] = [
    ['Full-length', `icons/holojong/full/${id}.webp`, '560 / 800'],
    ['Bust', `icons/holojong/art/${id}.webp`, '480 / 644'],
    ['Before awakening', `icons/holojong/awaken/${id}-1.webp`, '1 / 1'],
    ['After awakening', `icons/holojong/awaken/${id}-2.webp`, '1 / 1'],
    ['Mahjong tile', `icons/holojong/tile/${id}.webp`, '377 / 508'],
  ];
  return `
      <section class="hm-section jc-gallery" aria-labelledby="jc-art">
        <h3 class="hm-head" id="jc-art">Art <small>${shots.length}</small></h3>
        <ul>${shots.map(([label, src, ratio]) => `
          <li>
            <a href="${src}" target="_blank" rel="noopener" style="--r: ${ratio}">
              <img src="${src}" alt="${escHtml(name)}: ${escHtml(label)}" loading="lazy" decoding="async" onerror="this.closest('li').remove()">
            </a>
            <span>${label}</span>
          </li>`).join('')}
        </ul>
      </section>`;
}

/** One Holojang character's page: the game's full-length art of her, who she is and what she likes. */
export function holojongCharacterHtml(id: string): string {
  const i = members.findIndex(m => m[0] === id);
  const trail = crumbsHtml(i < 0 ? undefined : members[i][1], '#/holojong', 'Characters');
  if (i < 0) {
    return `<div class="roster-page jong-page"><div class="hm-trail">${trail}</div><p class="hm-none">Unknown character</p></div>`;
  }
  const [, name, nameJa, gift] = members[i];
  const group = GROUPS.find(([, list]) => list.some(m => m[0] === id))![0];
  const prev = members[(i - 1 + members.length) % members.length];
  const next = members[(i + 1) % members.length];
  const groupOf = (m: Member): string => GROUPS.find(([, list]) => list.includes(m))![0];
  const link = LINKS[id];
  const ext = (href: string, label: string): string =>
    `<a class="jc-link" href="${escHtml(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  return `
    <div class="roster-page jong-page jc-page">
      <div class="hm-trail">
        ${trail}
        <nav class="hm-steps" aria-label="Other characters">
          ${jongStep(prev, groupOf(prev), 'prev')}
          ${jongStep(next, groupOf(next), 'next')}
        </nav>
      </div>
      <section class="jc-top">
        <div class="jc-stage">${full(id, name)}</div>
        <div class="jc-profile">
          <p class="hm-no">${escHtml(group)} · ${i + 1} of ${members.length}</p>
          <div class="jc-plate">
            <img src="icons/holojong/name/${id}.webp" alt="" width="480" height="179" decoding="async" onerror="this.parentElement.classList.add('bare')">
            <h2 class="lettered hm-name">${escHtml(name)}</h2>
            <p class="jc-ja" lang="ja">${escHtml(nameJa)}</p>
          </div>
          ${link ? `<nav class="jc-links" aria-label="${escHtml(name)} elsewhere">
            ${ext(link[1], 'X')}${ext(link[2], 'YouTube')}${ext(`https://www.holo-jong.com/#popup-${link[0]}`, 'Official page')}
          </nav>` : ''}
          ${profileHtml(id)}
          ${link ? `<div class="jc-voice">
            <h3 class="hm-head">Voice sample</h3>
            <audio controls preload="none" src="https://www.holo-jong.com/wp-content/uploads/${link[0]}.mp3"></audio>
          </div>` : ''}
          <h3 class="hm-head">Favourite gifts <small>affection given</small></h3>
          <ul class="jong-items">${GIFTS[gift].map(([ja, en], n) => `
            <li><b>${escHtml(en)}</b> <span lang="ja">${escHtml(ja)}</span> <small>+${AFFECTION[n].toLocaleString('en-US')}</small></li>`).join('')}
          </ul>
          <h3 class="hm-head">Star rank unlocks</h3>
          ${rowsHtml(UNLOCKS)}
          ${affinityHtml()}
        </div>
      </section>
      ${galleryHtml(id, name)}
    </div>
  `;
}
