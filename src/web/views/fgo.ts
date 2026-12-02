import { mountRoster, newRosterState, type RosterFilter } from '../card';
import { escHtml } from '../format';
import { getFgoServants, type FgoServant } from '../fgo-index';
import { onGameChange } from '../game-change';

// Fate/Grand Order's roster, the owner's pick of 22 October 2026: the summoning circle of
// one direction with the Saint Graph cards of another. The circle is the way in, the seven
// knight classes on its inner ring and the Extra classes round the outside, with every
// Servant at its centre; beside it, the class picked as the game's own frames, bronze for
// one and two stars, silver for three, gold for four and five, as its Spirit Origin List
// draws them. The search, the filters and the order are card.ts's, and the circle counts
// what they leave.

// Kept across visits within the game, as every roster's search and picks are, with the class
// picked; all dropped on going to another game (game-change.ts).
const state = newRosterState();
let picked = '';   // a class, or '' for every Servant
onGameChange(() => { picked = ''; });

// The search and the filter picks the class was picked under. A new search or pick drops the
// class, so that a search for Altria shows every Altria and not only the one who is a Ruler
// (2 December 2026, from a critique of the page).
let pickedUnder = '';
const searchKey = (): string =>
  `${state.query.trim().toLowerCase()}|${Object.entries(state.picks).map(([k, v]) => `${k}:${[...v].join(',')}`).join(';')}`;

const KNIGHTS = ['Saber', 'Archer', 'Lancer', 'Rider', 'Caster', 'Assassin', 'Berserker'];
const EXTRAS = ['Shielder', 'Ruler', 'Avenger', 'Alter Ego', 'Moon Cancer', 'Foreigner', 'Pretender', 'Beast'];

// The three Beasts the game lets you have are each a class of their own in its data
// ('Beast', 'Beast Eresh', 'Un Beast Olga Marie'); one Beast on the circle holds all three.
const classOf = (s: FgoServant): string => (s.class.includes('Beast') ? 'Beast' : s.class);

type Metal = 'gold' | 'silver' | 'bronze';
const metalOf = (rarity: number): Metal => (rarity >= 4 ? 'gold' : rarity === 3 ? 'silver' : 'bronze');

// A place on a ring, in percent of the circle: `turn` is the fraction of the way round from
// the top, clockwise.
function onRing(turn: number, radius: number): string {
  const a = turn * 2 * Math.PI;
  return `left: ${(50 + radius * Math.sin(a)).toFixed(2)}%; top: ${(50 - radius * Math.cos(a)).toFixed(2)}%`;
}

function circleHtml(counts: Map<string, number>, total: number): string {
  const button = (name: string, kind: 'knight' | 'extra', place: string): string => {
    const n = counts.get(name) ?? 0;
    const on = picked === name;
    return `
      <button type="button" class="fg-class fg-${kind}${on ? ' on' : ''}" data-class="${escHtml(name)}"
              aria-pressed="${on}" style="${place}"${n ? '' : ' disabled'}>
        <span class="fg-class-name">${escHtml(name)}</span><span class="fg-class-count">${n}</span>
      </button>`;
  };
  return `
    <div class="fg-circle">
      <span class="fg-ring fg-ring-outer" aria-hidden="true"></span>
      <span class="fg-ring fg-ring-dash" aria-hidden="true"></span>
      <span class="fg-ring fg-ring-inner" aria-hidden="true"></span>
      ${KNIGHTS.map((_, i) => `<span class="fg-spoke" aria-hidden="true" style="transform: rotate(${(i + 0.5) * 360 / 7}deg)"></span>`).join('')}
      <button type="button" class="fg-core${picked ? '' : ' on'}" data-class="" aria-pressed="${!picked}">
        <span class="fg-core-count">${total}</span><span class="fg-core-label">Heroic Spirits</span>
      </button>
      ${KNIGHTS.map((name, i) => button(name, 'knight', onRing(i / 7, 30.5))).join('')}
      ${EXTRAS.map((name, i) => button(name, 'extra', onRing((i + 0.5) / 8, 45.5))).join('')}
    </div>
  `;
}

// A Servant's Saint Graph, the owner's pick of 2 December 2026: one object in the metal of
// their rarity, with cut corners, the game's class badge (in the same metal) over its top
// left corner, the figure, their stars on a metal rule, and the number and name on a plate
// inside the frame. 'Altria Pendragon (Alter)' is one Altria of several, and what is in the
// brackets goes on a line of its own; the eight summoned under another name first have that
// name there instead.
function cardHtml(s: FgoServant): string {
  const variant = /^(.+) \((.+)\)$/.exec(s.name);
  const name = variant ? variant[1] : s.name;
  const second = variant ? variant[2] : s.alias;
  const metal = metalOf(s.rarity);
  const badge = `icons/fgo/${classOf(s).toLowerCase().replace(' ', '-')}-${metal}.webp`;
  return `
    <article class="fg-card fg-${metal}${s.rarity === 5 ? ' fg-five' : ''}" aria-label="${escHtml(s.name)}">
      <div class="fg-frame">
        <div class="fg-well">
          <div class="fg-art">
            <img src="${escHtml(s.art)}" alt="" loading="lazy" onerror="this.remove()">
            <span class="fg-stars" role="img" aria-label="${s.rarity} ${s.rarity === 1 ? 'star' : 'stars'}">${'★'.repeat(s.rarity) || '0'}</span>
          </div>
          <span class="fg-rule" aria-hidden="true"></span>
          <div class="fg-plate">
            <div class="fg-card-no">No. ${String(s.collectionNo).padStart(3, '0')}${s.jpOnly ? ' · <span class="fg-jp">JP</span>' : ''}</div>
            <div class="fg-card-name">${escHtml(name)}</div>
            ${second ? `<div class="fg-card-variant">${escHtml(second)}</div>` : ''}
          </div>
        </div>
      </div>
      <img class="fg-badge" src="${badge}" alt="${escHtml(s.class)}" width="80" height="80" loading="lazy">
    </article>
  `;
}

const heading = (name: string, count: number, level: 'h1' | 'h2'): string => `
  <div class="fg-heading">
    <span class="fg-diamond" aria-hidden="true"></span>
    <${level} class="fg-title">${escHtml(name)}</${level}>
    <span class="fg-heading-count">${count} ${count === 1 ? 'Servant' : 'Servants'}</span>
    <span class="fg-heading-rule" aria-hidden="true"></span>
  </div>`;

// Every Servant the search and the filters leave, in the order the switch is on: the class
// picked, or every class in the circle's order with a heading to each.
function drawFgo(page: HTMLElement, items: FgoServant[]): void {
  const counts = new Map<string, number>();
  for (const s of items) counts.set(classOf(s), (counts.get(classOf(s)) ?? 0) + 1);
  const key = searchKey();
  if (key !== pickedUnder) { pickedUnder = key; picked = ''; }
  const shown = picked ? items.filter(s => classOf(s) === picked) : items;
  document.getElementById('count')!.innerHTML =
    `${shown.length} <span class="count-noun">${shown.length === 1 ? 'servant' : 'servants'}</span>`;
  document.getElementById('search-count')!.textContent = String(shown.length);

  // A search that leaves nobody keeps the circle, every class at 0, and says so in the list's
  // place, with a way back (card.ts hands it over: `drawsEmpty`).
  const list = !items.length
    ? `<div class="fg-empty">
        <h1 class="fg-title">No Servant answers</h1>
        <p>${state.query.trim() ? `Nobody on the Throne of Heroes matches “${escHtml(state.query.trim())}”` : 'Nobody matches these filters'}.</p>
        <button type="button" class="fg-empty-clear">Clear search and filters</button>
      </div>`
    : picked
    ?`${heading(picked, shown.length, 'h1')}<div class="fg-grid">${shown.map(cardHtml).join('')}</div>`
    : `<h1 class="visually-hidden">Every Servant</h1>${[...KNIGHTS, ...EXTRAS].filter(c => counts.get(c)).map(c => `
        <section class="fg-section">
          ${heading(c, counts.get(c)!, 'h2')}
          <div class="fg-grid">${items.filter(s => classOf(s) === c).map(cardHtml).join('')}</div>
        </section>`).join('')}`;

  page.innerHTML = `
    <div class="fg-page">
      <section class="fg-throne" aria-label="Classes">
        <div class="fg-kicker">Throne of Heroes</div>
        ${circleHtml(counts, items.length)}
      </section>
      <div class="fg-list">${list}</div>
    </div>
  `;
  page.onclick = (ev) => {
    // The topbar's own clear buttons do the work, so the box, the panel and the count follow.
    if ((ev.target as Element).closest('.fg-empty-clear')) {
      document.getElementById('clear-filters')!.click();
      document.getElementById('search-clear')!.click();
      return;
    }
    const el = (ev.target as Element).closest<HTMLButtonElement>('[data-class]');
    if (!el || el.disabled) return;
    picked = el.dataset.class!;
    drawFgo(page, items);
    page.querySelector<HTMLElement>(`[data-class="${CSS.escape(picked)}"]`)?.focus();
    // The list's head into view: where a long list had been scrolled past the circle, and on
    // a narrow screen, where the list is under the circle and a pick would otherwise change
    // nothing in sight. Its scroll margin clears the sticky topbar (_fgo.scss).
    const list = page.querySelector<HTMLElement>('.fg-list')!;
    const top = list.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.75) list.scrollIntoView({ block: 'start' });
  };
}

const SERVERS = ['NA & JP', 'JP only'];

const FILTERS: RosterFilter<FgoServant>[] = [
  {
    key: 'rarity', label: 'Rarity', look: 'ranks', values: ['5', '4', '3', '2', '1', '0'],
    text: v => `${v}★`, tier: v => Number(v) + 1, of: s => String(s.rarity),
  },
  { key: 'attribute', label: 'Attribute', look: 'chips', values: ['Human', 'Sky', 'Earth', 'Star', 'Beast'], of: s => s.attribute },
  {
    key: 'alignment', label: 'Alignment', look: 'chips',
    values: ['Lawful', 'Neutral', 'Chaotic', 'Good', 'Balanced', 'Evil', 'Madness', 'Summer'],
    of: s => s.alignment,
  },
  { key: 'server', label: 'Server', look: 'chips', values: SERVERS, of: s => (s.jpOnly ? SERVERS[1] : SERVERS[0]) },
];

export function mountFgo(container: HTMLElement): void {
  mountRoster(container, {
    items: getFgoServants(),
    draw: drawFgo,
    drawsEmpty: true,
    orders: {
      state,
      options: [
        { id: 'number', label: 'Number' },
        { id: 'rarity', label: 'Rarity', compare: (a, b) => b.rarity - a.rarity },
        { id: 'name', label: 'Name', compare: (a, b) => a.name.localeCompare(b.name) },
      ],
    },
    noun: 'servants',
    emptyNote: 'The last build could not reach Atlas Academy.',
    find: {
      state,
      text: s => `${s.name} ${s.alias ?? ''} ${s.collectionNo}`,
      filters: FILTERS,
    },
  });
}
