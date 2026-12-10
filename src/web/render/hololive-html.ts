import { crumbsHtml, escHtml } from '../format';
import { getHolodoriCharacters } from '../holodori-index';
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

// The Hololive page: the window in two halves, a game to each in its own look. A half is one
// link (its sun button, stretched over the half), with its pages as buttons over that.
// The holomem the hololive Dreams half shows: Shiori Novella, one of her cards on every visit, her
// figure cut out of the card's illustration (icons/holodori/cutout/; the card's id follows `card-`).
// Her three ★5s stand in the corner; the ★4 is a close-up, which runs across the half's foot
// instead. The page draws no picture, since it is drawn the same at every build: it carries the
// four here and hololive-cast.ts picks one when the page opens. Picked by the owner.
const SHOWCASE = [
  '04013-5-uniq-0052-00',
  '04013-5-uniq-0083-00',
  '04013-5-uniq-0123-00',
  '04013-4-cmmn-0000-00',
];
// The Talent section's line-up, in their debut outfits, picked by hand from its slugs.
const LINEUP = ['tokino-sora', 'shirakami-fubuki', 'houshou-marine', 'ouro-kronii', 'kobo-kanaeru', 'todoroki-hajime', 'rindo-chihaya'];
const TILES = ['chr-00001', 'chr-00006', 'chr-00015', 'chr-00031', 'chr-00022', 'chr-00036', 'chr-06002'];

const pagesHtml = (label: string, pages: [string, string][]): string => `
  <nav class="hl-pages" aria-label="${label}">
    ${pages.map(([href, name]) => `<a href="${href}">${name}</a>`).join('')}
  </nav>`;

/** The Hololive page's body. */
export function hololiveHtml(): string {
  // Her figure, cut out of a card's illustration, standing on the half's sky in its bottom right
  // corner. The card crops her at its own foot, so the picture's foot meets the half's.
  const cutouts = SHOWCASE.map((id) => `icons/holodori/cutout/card-${id}.webp`).join(' ');
  const tiles = TILES.map((id, i) => `<span class="hl-tile" style="--r: ${(i - (TILES.length - 1) / 2) * 11}deg">
      <img src="icons/holojong/tile/${id}.webp" alt="" width="360" height="480" loading="lazy" decoding="async" onerror="this.remove()"></span>`).join('');
  const talents = getTalents();
  const lineup = LINEUP.flatMap(slug => talents.find(t => t.slug === slug)?.outfits[0] ?? []).map(o =>
    `<img src="${escHtml(o.art)}" alt="" style="aspect-ratio: ${o.ratio}" loading="lazy" decoding="async" onerror="this.remove()">`).join('');
  return `
    <div class="roster-page"><div class="hl-page">
      <section class="hl-half dreams" aria-labelledby="hl-dreams">
        <p class="hl-kicker"><img src="icons/holodori/home.webp" alt="" width="40" height="40">Rhythm Game · ${getHolodoriCharacters().length} Holomems</p>
        <h2 class="hl-title" id="hl-dreams">Hololive Dreams</h2>
        <p class="hl-blurb">Its members, songs, cards and gachas.</p>
        <img class="hl-key" data-pool="${cutouts}" alt="" decoding="async" onerror="this.remove()">
        <div class="hl-art" aria-hidden="true"></div>
        <a class="hl-open" href="#/holodori">Open Hololive Dreams <span aria-hidden="true">→</span></a>
        ${pagesHtml('Hololive Dreams pages', [['#/holodori/holomems', 'Member'], ['#/holodori/songs', 'Songs'], ['#/holodori/members', 'Members'], ['#/holodori/gachas', 'Gacha Banner']])}
      </section>
      <section class="hl-half jong" aria-labelledby="hl-jong">
        <p class="hl-kicker">Mahjong · ${members.length} Characters</p>
        <h2 class="hl-title" id="hl-jong">Holojang</h2>
        <p class="hl-blurb">Who likes which gift, what each character unlocks, and a beginner's guide to riichi mahjong.</p>
        <div class="hl-art hl-fan" aria-hidden="true">${tiles}</div>
        <a class="hl-open" href="#/holojong">Open Holojang <span aria-hidden="true">→</span></a>
        ${pagesHtml('Holojang pages', [['#/holojong', 'Characters'], ['#/holodori/mahjong', 'Guide']])}
      </section>
      <section class="hl-half talent" aria-labelledby="hl-talent">
        <div class="hl-words">
          <p class="hl-kicker">hololive production · ${talents.length} Talent</p>
          <h2 class="hl-title" id="hl-talent">Talent</h2>
          <p class="hl-blurb">Every active talent in every outfit, and every birthday on one calendar.</p>
          <a class="hl-open" href="#/hololive/talent">Open Talent <span aria-hidden="true">→</span></a>
          ${pagesHtml('Talent pages', [['#/hololive/talent', 'Talent'], ['#/hololive/calendar', 'Calendar']])}
        </div>
        <div class="hl-art hl-lineup" aria-hidden="true">${lineup}</div>
      </section>
    </div></div>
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
