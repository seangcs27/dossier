import { escHtml } from '../format';
import { getHolodoriCharacters, type HolodoriCard } from '../holodori-index';

// A card as hololive Dreams' pages show it: its portrait in a frame of its rarity with its
// name and type. No DOM and no window: the views and the pages built at build time (site/)
// draw from this.

// A star of a rarity, the game's own (holodori.best's copy, 72px, baked once by hand).
const STAR = '<img src="icons/holodori/star.webp" alt="" width="72" height="70">';

const byId = new Map(getHolodoriCharacters().map(c => [c.id, c]));

/** The game's markup in a skill's text: a raised number, and a type named. */
export function skillHtml(text: string): string {
  return escHtml(text)
    .replace(/\[highlight\]([\s\S]*?)\[\/highlight\]/g, '<b class="hl">$1</b>')
    .replace(/\[attribute=([a-z]+)\]([\s\S]*?)\[\/attribute\]/g, '<span class="type-word type-$1">$2</span>');
}

export const starsHtml = (n: number): string => STAR.repeat(n);

// A type's icon, the game's own (Gamerch's copy, 64px, baked once by hand into icons/holodori/).
export const typeIconUrl = (type: string): string => `icons/holodori/type-${type.toLowerCase()}.webp`;

/** A card's type as a pill: its icon and its word. */
export const typeHtml = (type: string, hidden = false): string => `
  <em class="hcard-type type-${type.toLowerCase()}"${hidden ? ' aria-hidden="true"' : ''}>
    <img src="${escHtml(typeIconUrl(type))}" alt="" width="16" height="16" onerror="this.remove()">${escHtml(type)}
  </em>`;

export function cardTileHtml(card: HolodoriCard): string {
  const c = byId.get(card.holomem);
  return `
    <li class="hcard r${card.rarity}">
      <a class="hcard-face" href="#/holodori/card/${encodeURIComponent(card.id)}"
         aria-label="${escHtml(`${card.name}, ${c?.name ?? ''}, ${card.rarity} stars${card.type ? `, ${card.type} type` : ''}`)}"
         style="--a: ${escHtml(c?.colors[0] ?? '#18c9f0')}">
        <span class="hcard-art">
          <span class="hcard-initial" aria-hidden="true">${escHtml([...(c?.shortName ?? '?')][0] ?? '?')}</span>
          ${card.art ? `<img src="${escHtml(card.art)}" alt="" width="256" height="363" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
        </span>
        <span class="hcard-stars" aria-hidden="true">${starsHtml(card.rarity)}</span>
        ${card.type ? typeHtml(card.type, true) : ''}
      </a>
      <p class="hcard-name" data-tip="${escHtml(card.name)}" data-cut>${escHtml(card.name)}</p>
      <p class="hcard-who">${escHtml(c?.shortName ?? '')}</p>
    </li>
  `;
}

/** A card as the Holomem page shows it: its illustration whole in its rarity's frame, its name
 *  on a plate over the frame's foot, and its holomem, stars and type under it. */
export function cardPrintHtml(card: HolodoriCard): string {
  const c = byId.get(card.holomem);
  return `
    <li class="hprint r${card.rarity}">
      <a class="hprint-face" href="#/holodori/card/${encodeURIComponent(card.id)}"
         aria-label="${escHtml(`${card.name}, ${c?.name ?? ''}, ${card.rarity} stars${card.type ? `, ${card.type} type` : ''}`)}"
         style="--a: ${escHtml(c?.colors[0] ?? '#18c9f0')}">
        ${card.full ? `<img src="${escHtml(card.full)}" alt="" width="1024" height="576" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
        <span class="print-plate" aria-hidden="true"><span class="print-name" data-tip="${escHtml(card.name)}" data-cut>${escHtml(card.name)}</span></span>
      </a>
      <p class="hprint-who"><span>${escHtml(c?.shortName ?? '')}</span><span class="print-stars" aria-hidden="true">${starsHtml(card.rarity)}</span>${card.type ? typeHtml(card.type, true) : ''}</p>
    </li>
  `;
}
