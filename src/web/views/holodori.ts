import { mountRoster, newRosterState, type RosterFilter } from '../card';
import { escHtml } from '../format';
import {
  getHolodoriCards, getHolodoriCharacters, getHolodoriGachas, type HolodoriCard, type HolodoriCharacter,
} from '../holodori-index';
import { typeHtml } from '../render/holodori-cards-html';
import {
  MONTHS, birthdayText, daysToBirthday, faceOf, groupsOf, holomemLinkAttrs, nextBirthday, no, place, today,
} from '../render/holodori-format';

// hololive Dreams' roster as the stickers the game would hand you, on the sheet they come
// on, all of them at once (the owner's ask of 16 October 2026): the game's 54. The talent it
// does not have yet were on it too until 8 December 2026, when every talent went to the Talent
// section (views/talent.ts) and this page became the game's Members. A holomem in the game is her two standing cards, one on each side:
// her ★3 in front and her standard ★5 behind (4 December 2026, the owner's ask). A press near
// either side edge turns it over; a press in the middle opens her page. One the game does not have is a sticker of
// her channel avatar that opens her official profile. One whose birthday is coming stands
// lifted with the date on a tab. The
// birthdays and debut anniversaries are the calendar's (views/holodori-calendar.ts). The album
// and the grid beside them were taken out on 17 October 2026, at the owner's ask.

// A sticker stands lifted when her birthday is this many days off or nearer.
const LIFT_DAYS = 60;

const cast = getHolodoriCharacters();

const state = newRosterState();

// ── Her two cards ──
// Her ★3 is her one card of that rarity. Her standard ★5 is her first that no pickup banner
// has featured, the one the standing gacha has; for most it is her launch card.

const pickedUp = new Set(getHolodoriGachas().flatMap(g => g.pickup));
const numberOf = (card: HolodoriCard): number => Number(card.asset.split('-')[3]);
const cardsOf = new Map<string, { five: HolodoriCard; three: HolodoriCard }>();
for (const c of cast) {
  const own = getHolodoriCards().filter(card => card.holomem === c.id).sort((a, b) => numberOf(a) - numberOf(b));
  const five = own.find(card => card.rarity === 5 && !pickedUp.has(card.id));
  const three = own.find(card => card.rarity === 3);
  if (five && three) cardsOf.set(c.id, { five, three });
}

// The cards turned to their ★5 side, kept while the page is open so that a search keeps them.
const turned = new Set<string>();

// The cards nudge once, the first time the sheet is drawn in a visit, to show that they turn.
let nudged = false;


const turnLabel = (c: HolodoriCharacter, back: boolean): string =>
  `Turn ${c.shortName}'s card to her ${back ? '★3' : '★5'}`;

// ── Generations ──

/** A row of the sheet: one generation or unit, and its holomems in the game's order. */
interface Section {
  name: string;
  branch: string;
  members: HolodoriCharacter[];
}

// A section stands where the first holomem whose own generation it is stands, so GAMERS,
// which Fubuki is in beside Gen 1, comes after Gen 2 as it does in the game.
const sections: Section[] = [];
{
  const named = new Map<string, Section>();
  for (const c of cast) {
    const own = groupsOf(c)[0];
    if (named.has(own)) continue;
    const s = { name: own, branch: c.branch, members: [] };
    named.set(own, s);
    sections.push(s);
  }
  for (const c of cast) for (const g of groupsOf(c)) named.get(g)!.members.push(c);
}
const branches = [...new Set(cast.map(c => c.branch))];

// ── Dates ──
// What is lifted, and what is today, is decided by the reader's clock (see
// render/holodori-format.ts for the rest).

const shortDate = (d: Date): string => `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;

/** Whose birthdays are near: days to each, and who is next (everyone on that one day). */
interface Soon {
  now: Date;
  days: Map<string, number>;   // only those LIFT_DAYS off or nearer; 0 is today
  next: Set<string>;           // whoever has the nearest birthday after today, however far
  nextIn: number;              // the days to it
}

function soonOf(items: HolodoriCharacter[]): Soon {
  const now = today();
  const days = new Map<string, number>();
  const all = new Map(items.map(c => [c.id, daysToBirthday(c, now)]));
  for (const [id, d] of all) if (d <= LIFT_DAYS) days.set(id, d);
  const nextIn = Math.min(...[...all.values()].filter(d => d > 0));
  const next = new Set([...all].filter(([, d]) => d === nextIn).map(([id]) => id));
  return { now, days, next, nextIn };
}

// ── The spotlight ──
// Over the sheet and the calendar: whose birthday is today, and who is next, with her icon,
// the date and the days to go. Two who share a birthday stand side by side.

function spotPersonHtml(c: HolodoriCharacter): string {
  const { src, game } = faceOf(c);
  return `
    <a class="spot-who" ${holomemLinkAttrs(c)} style="--a: ${escHtml(c.colors[0] ?? '#18c9f0')}">
      <span class="spot-icon${game ? ' icon' : ''}">${src ? `<img src="${escHtml(src)}" alt="" width="128" height="128" decoding="async" onerror="this.remove()">` : `<b aria-hidden="true">${escHtml([...c.shortName][0] ?? '?')}</b>`}</span>
      <span class="spot-name">${escHtml(c.shortName)}<small>${birthdayText(c, true)}</small></span>
    </a>
  `;
}

function spotlightHtml(soon: Soon): string {
  const on = cast.filter(c => soon.days.get(c.id) === 0);
  const next = cast.filter(c => soon.next.has(c.id));
  const part = (cls: string, label: string, people: HolodoriCharacter[], count: string): string => `
    <div class="spot ${cls}">
      <p class="spot-label">${label}</p>
      <div class="spot-people">${people.map(spotPersonHtml).join('')}</div>
      <p class="spot-count">${count}</p>
    </div>`;
  return `
    <section class="spotlight" aria-label="Birthdays">
      ${on.length ? part('on', 'Happy birthday!', on, '<b>Today</b>') : ''}
      ${next.length ? part('next', `Next birthday${next.length > 1 ? 's' : ''}`, next,
        soon.nextIn === 1 ? '<b>Tomorrow</b>' : `<b>${soon.nextIn}</b> days to go`) : ''}
    </section>
  `;
}

// ── A sticker ──

// `short` puts only the date on its tab, for the sheet's smaller stickers.
// What points out the next birthday, as a hand would mark it: a loop round her card, then a
// curling arrow to it, then the arrow's head, then the words at its tail.
const NEXT_ARROW = `<svg class="next-circle" viewBox="0 0 100 160" aria-hidden="true">
  <path pathLength="1" d="M78 8C48-2 4 14 3 78s24 80 48 78 48-32 46-76S70 4 40 8"/>
</svg><svg class="next-arrow" viewBox="0 0 64 64" aria-hidden="true">
  <path pathLength="1" d="M60 6C44 2 34 10 40 20s10 10 2 14S22 40 16 58"/>
  <path class="head" pathLength="1" d="M12 41c0 6 1 12 4 17c6 0 11-2 16-5"/>
</svg><span class="next-note" aria-hidden="true">birthday next</span>`;

function stickerHtml(c: HolodoriCharacter, soon: Soon, short = false): string {
  const days = soon.days.get(c.id);
  const up = days !== undefined && days > 0;
  const on = days === 0;
  const next = up && soon.next.has(c.id);
  // A slight tilt of its own, the same on every visit, as a hand would have stuck it.
  const tilt = up ? -5 : ((place.get(c.id)! * 37) % 5 - 2) * 0.6;
  let tab = '';
  let said = '';
  if (on) {
    tab = `Today · ${shortDate(soon.now)}`;
    said = ', her birthday is today';
  } else if (up) {
    tab = `${next ? 'Next · ' : ''}${shortDate(nextBirthday(c, soon.now))}${short ? '' : ` · ${days === 1 ? 'tomorrow' : `${days} days`}`}`;
    said = `, birthday ${birthdayText(c, true)}, ${days === 1 ? 'tomorrow' : `in ${days} days`}`;
  }
  const classes = `sticker${up ? ' up' : ''}${on ? ' today' : ''}${next ? ' next' : ''}`;
  const style = `--a: ${escHtml(c.colors[0] ?? '#18c9f0')}; --r: ${tilt}deg`;
  const dateTab = tab ? `<em class="date-tab" aria-hidden="true">${escHtml(tab)}</em>` : '';
  const pair = cardsOf.get(c.id);
  if (pair) {
    const back = turned.has(c.id);
    // The card is the link to her page; the two edge strips over it, buttons beside it, turn it.
    // Her other card stands just behind it; a turn deals the front one out and behind.
    // Only the right one is reached by Tab, so that a card costs two stops and not three.
    return `
    <div class="${classes} turn${back ? ' turned' : ''}" style="${style}; --i: ${place.get(c.id)!}">
      <a class="turn-link" ${holomemLinkAttrs(c)} aria-label="${escHtml(`${c.name}, No. ${no(c)}${said}`)}">
        ${sideHtml(pair.three, 'three')}${sideHtml(pair.five, 'five')}
      </a>
      <button type="button" class="turn-edge left" data-turn="${escHtml(c.id)}" tabindex="-1" aria-hidden="true"></button>
      <button type="button" class="turn-edge right" data-turn="${escHtml(c.id)}" aria-pressed="${back}"
              aria-label="${escHtml(turnLabel(c, back))}"></button>
      ${dateTab}
    </div>
  `;
  }
  return `
    <a class="${classes}" ${holomemLinkAttrs(c)}
            aria-label="${escHtml(`${c.name}, No. ${no(c)}${said}`)}"
            style="${style}">
      <span class="sticker-face">
        <span class="sticker-initial" aria-hidden="true">${escHtml([...c.shortName][0] ?? '?')}</span>
        ${c.art ? `<img src="${escHtml(c.art)}" alt="" width="176" height="232" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
      </span>
      ${dateTab}
    </a>
  `;
}

/** One of her two cards: its portrait in its rarity's frame, and its type. */
function sideHtml(card: HolodoriCard, which: 'three' | 'five'): string {
  return `
      <span class="turn-side ${which} r${card.rarity}">
        <span class="turn-art">${card.art ? `<img src="${escHtml(card.art)}" alt="" width="256" height="363" loading="lazy" decoding="async" onerror="this.remove()">` : ''}</span>
        ${card.type ? typeHtml(card.type, true) : ''}
      </span>`;
}

// ── The sheet ──
// Every holomem once, on the sheet the stickers come on: a block to a branch, a block to a
// generation round its stickers, her name under each.

function sheetHtml(shown: Set<string>, soon: Soon): string {
  return branches.map(b => `
    <section class="sheet-branch" aria-label="${escHtml(b)}">
      <h3 class="lettered">${escHtml(b)}</h3>
      <div class="sheet-groups">${sections.filter(s => s.branch === b).map((s) => {
        const own = s.members.filter(c => groupsOf(c)[0] === s.name);
        if (!own.length) return '';
        return `
        <div class="sheet-group">
          <h4 class="row-strip"><span>${escHtml(s.name)}</span></h4>
          <ul class="sheet-row">${own.map(c => `
            <li class="slot${shown.has(c.id) ? '' : ' ghost'}"${shown.has(c.id) ? '' : ' aria-hidden="true"'}>
              ${shown.has(c.id) && soon.next.has(c.id) && soon.nextIn <= LIFT_DAYS ? NEXT_ARROW : ''}
              <span class="slot-print" aria-hidden="true">${no(c)}</span>
              ${shown.has(c.id) ? stickerHtml(c, soon, true) : ''}
              <p class="sheet-name">${escHtml(c.shortName)}</p>
            </li>`).join('')}
          </ul>
        </div>`;
      }).join('')}
      </div>
    </section>
  `).join('');
}

// ── The page ──

function draw(page: HTMLElement, items: HolodoriCharacter[]): void {
  // Who is next is the next of everyone, whoever a search leaves on show.
  const soon = soonOf(cast);
  const shown = new Set(items.map(c => c.id));
  page.innerHTML = `
    <header class="hd-head">
      <h2 class="hd-title">Holomem Stickers</h2>
      <p class="hd-sub">Every holomem on one sheet · press a card's edge to turn it between her ★3 and ★5, its middle to open her page · lifted: a birthday in the next ${LIFT_DAYS} days</p>
    </header>
    ${spotlightHtml(soon)}
    <div class="sheet-wrap"><div class="sheet${nudged ? '' : ' nudge'}">${sheetHtml(shown, soon)}</div></div>
  `;
  nudged = true;
  // Assigned, not added: the page is drawn again on every search.
  // Swaps her two cards, the one in front swiped out toward `dir` (1 right, -1 left).
  const turn = (card: HTMLElement, dir: number): void => {
    const button = card.querySelector<HTMLElement>('.turn-edge.right')!;
    const id = button.dataset.turn!;
    const back = !turned.delete(id);
    if (back) turned.add(id);
    card.classList.toggle('turned', back);
    // The class is put on again so that the animation restarts.
    card.style.setProperty('--dir', String(dir));
    card.classList.remove('dealt');
    void card.offsetWidth;
    card.classList.add('dealt');
    button.setAttribute('aria-pressed', String(back));
    button.setAttribute('aria-label', turnLabel(cast.find(c => c.id === id)!, back));
  };
  // A finger swipes a card sideways to swap it; the tap a swipe ends in does not open her page.
  let swipe: { x: number; y: number; card: HTMLElement } | undefined;
  let swiped = false;
  page.onpointerdown = (e) => {
    const card = (e.target as Element).closest<HTMLElement>('.sticker.turn');
    swiped = false;
    swipe = e.pointerType === 'touch' && card ? { x: e.clientX, y: e.clientY, card } : undefined;
  };
  page.onpointerup = (e) => {
    if (!swipe) return;
    const dx = e.clientX - swipe.x;
    const dy = e.clientY - swipe.y;
    if (Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      turn(swipe.card, Math.sign(dx));
      swiped = true;
    }
    swipe = undefined;
  };
  page.onpointercancel = () => { swipe = undefined; };
  page.onclick = (e) => {
    if (swiped) {
      swiped = false;
      e.preventDefault();
      return;
    }
    const edge = (e.target as Element).closest<HTMLElement>('[data-turn]');
    if (edge) turn(edge.parentElement!, edge.classList.contains('left') ? -1 : 1);
  };
  page.onanimationend = (e) => {
    if (e.animationName === 'hd-deal-out') (e.target as Element).closest('.dealt')?.classList.remove('dealt');
  };
  // The arrow and "birthday next" stand right of her card, mirrored to its left where the sheet
  // ends first, or the words over the arrow where neither side has room.
  page.querySelectorAll<HTMLElement>('.next-note').forEach((note) => {
    const slot = note.parentElement!;
    const sheet = note.closest('.sheet-wrap')!.getBoundingClientRect();
    if (note.getBoundingClientRect().right <= sheet.right - 4) return;
    slot.classList.add('arrow-left');
    if (note.getBoundingClientRect().left >= sheet.left + 4) return;
    slot.classList.replace('arrow-left', 'arrow-mid');
  });
}

export function mountHolodori(container: HTMLElement): void {
  const filters: RosterFilter<HolodoriCharacter>[] = [
    { key: 'branch', label: 'Branch', values: branches, look: 'chips', of: c => c.branch },
    {
      key: 'gen', label: 'Generation', values: sections.map(s => s.name), look: 'chips', of: groupsOf,
      sets: branches.map(b => ({ label: b, values: sections.filter(s => s.branch === b).map(s => s.name) })),
    },
  ];
  // 'holomems' is the game's own word for its cast, in its English text and on its site.
  // 'Character' is its table's name and no more.
  mountRoster(container, {
    items: cast,
    draw,
    noun: 'holomems',
    emptyNote: 'The last build could not reach the game data on GitHub.',
    find: { state, text: c => `${c.name} ${c.shortName}`, filters },
  });
}
