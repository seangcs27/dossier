import { crumbsHtml, escHtml } from '../format';
import {
  getHolodoriCards, getHolodoriCharacters, type HolodoriCard, type HolodoriCardDetail, type HolodoriCharacter,
} from '../holodori-index';
import { bodyHtml, headHtml, stageHtml, voicesHtml } from './holodori-card-html';
import { starsHtml } from './holodori-cards-html';
import { cardsOf, groupsOf } from './holodori-format';
import { holomemSongsHtml, profileHtml, stickersHtml } from './holodori-holomem-html';
import { faceHtml } from './holodori-songs-html';

// A card's whole page (#/holodori/card/<id>): its holomem with a row of all her cards, then
// tabs, the card itself (holodori-card-html.ts) and what the game has of her: her profile, her
// songs, her stickers and her voice lines (holodori-holomem-html.ts). She had a page of her own
// until 26 December 2026. Apart from holodori-card-html.ts so that the page's script, which
// draws only the card's parts again, does not carry the songs and the talent. No DOM and no
// window: index.ts and the pages built at build time (site/) draw from this.

const cards = getHolodoriCards();
const cast = getHolodoriCharacters();

const cardHref = (card: HolodoriCard): string => `#/holodori/card/${encodeURIComponent(card.id)}`;

// Previous and next go from holomem to holomem, her cards being in the row under them.
function stepHtml(c: HolodoriCharacter, rel: 'prev' | 'next'): string {
  const arrow = rel === 'prev' ? '<path d="M10 3.5L5.5 8l4.5 4.5"></path>' : '<path d="M6 3.5L10.5 8 6 12.5"></path>';
  return `
    <a class="hm-step ${rel}" href="${cardHref(cardsOf(c.id)[0])}" rel="${rel}"
       aria-label="${rel === 'prev' ? 'Previous' : 'Next'} holomem: ${escHtml(c.name)}">
      <svg viewBox="0 0 16 16" aria-hidden="true">${arrow}</svg>
      <span><small>${escHtml(groupsOf(c)[0])}</small>${escHtml(c.shortName)}</span>
    </a>
  `;
}

const pickHtml = (card: HolodoriCard, on: boolean): string => `
  <a class="hc-pick r${card.rarity}" href="${cardHref(card)}"${on ? ' aria-current="page"' : ''}
     aria-label="${escHtml(`${card.name}, ${card.rarity} stars`)}">
    ${card.full ? `<img src="${escHtml(card.full)}" alt="" width="1024" height="576" decoding="async" onerror="this.remove()">` : ''}
    <span class="hc-pick-stars" aria-hidden="true">${starsHtml(card.rarity)}</span>
    <span class="hc-pick-name" data-tip="${escHtml(card.name)}" data-cut>${escHtml(card.name)}</span>
  </a>`;

/**
 * The page's body as of `now` (ms), or the page that says no card has this id. Without its
 * payload (`d`) the card's tab says it is loading and the view fills it in. Her voice lines
 * are left for the view to fetch when their tab is opened.
 */
export function cardPageHtml(id: string, now: number, d: HolodoriCardDetail | null = null): string {
  const card = cards.find(k => k.id === id);
  const c = cast.find(x => x.id === card?.holomem);
  if (!card || !c) {
    return `
      <div class="roster-page hc-page">
        ${crumbsHtml(undefined, '#/holodori/members', 'Holomem')}
        <div class="state-msg"><div class="label">Unknown holomem</div>No holomem in the game is <code>${escHtml(id)}</code>.</div>
      </div>
    `;
  }
  const own = cardsOf(c.id);
  const others = cast.filter(x => cardsOf(x.id).length);
  const i = others.indexOf(c);
  // What each tab is called in the address (?tab=), its label and what is under it.
  const tabs: [string, string, string][] = [
    ['card', 'Stats & Skills', `
        <section class="hc-top">${stageHtml(card, 'art')}${headHtml(card, d)}</section>
        <div class="hc-main">${bodyHtml(d, false, 'max', 0)}</div>
        <div class="hc-voices">${d ? voicesHtml(card, d) : ''}</div>
        <p class="hd-credit">Numbers checked against <a href="https://holodori.best/cards/${encodeURIComponent(card.id)}" target="_blank" rel="noopener">holodori.best</a></p>`],
    ['profile', 'Profile', profileHtml(c, now)],
    ['songs', 'Songs', holomemSongsHtml(c)],
    ...(c.stickers.length ? [['stickers', 'Stickers', stickersHtml(c)] as [string, string, string]] : []),
    ['voices', 'Her Voice Lines', '<div class="hc-voices"></div>'],
  ];
  return `
      <div class="roster-page hc-page r${card.rarity}" style="--a: ${escHtml(c.colors[0] ?? '#18c9f0')}; --b: ${escHtml(c.colors[1] ?? c.colors[0] ?? '#2e7be6')}">
        <div class="hm-trail">
          ${crumbsHtml(card.name, '#/holodori/members', 'Holomem')}
          <nav class="hm-steps" aria-label="Other holomems">
            ${stepHtml(others[(i - 1 + others.length) % others.length], 'prev')}
            ${stepHtml(others[(i + 1) % others.length], 'next')}
          </nav>
        </div>
        <div class="hc-her">
          <p class="hc-her-id">${faceHtml(c)}<span><b>${escHtml(c.name)}</b><small>${escHtml(groupsOf(c)[0])}</small></span></p>
          <nav class="hc-rail" aria-label="${escHtml(`${c.shortName}, every version`)}">${own.map(k => pickHtml(k, k === card)).join('')}</nav>
        </div>
        <div class="hc-tabs" role="tablist" aria-label="${escHtml(`${card.name} and ${c.name}`)}">
          ${tabs.map(([key, label]) => `<button type="button" role="tab" id="hc-tab-${key}" data-tab="${key}" aria-controls="hc-panel-${key}" aria-selected="${key === 'card'}" tabindex="${key === 'card' ? 0 : -1}">${escHtml(label)}</button>`).join('')}
        </div>
        ${tabs.map(([key, , html]) => `<div class="hc-tab-panel" role="tabpanel" id="hc-panel-${key}" aria-labelledby="hc-tab-${key}"${key === 'card' ? '' : ' hidden'}>${html}</div>`).join('')}
      </div>
    `;
}
