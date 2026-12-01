import { escHtml } from '../format';
import { AFFECTION, GIFTS, GROUPS, UNLOCKS, type Gift, type Member } from '../holojong-members';

// The Hololive page (#/hololive), where the sidebar's tile lands, which leads to hololive's two
// games; and Holojang's characters (#/holojong). Both in hololive Dreams' world
// (_holodori.scss). No DOM and no window: the view and the pages built at build time (site/)
// draw from this.

const members = GROUPS.flatMap(([, list]) => list);

// A talent's YouTube avatar, and a Holojang character's tile: the face the game prints on its
// mahjong tile, on transparency (icons/holojong/tiles/, from the official site).
const avatar = (id: string, alt = ''): string =>
  `<img src="icons/holodori/avatars/${id}.webp" alt="${escHtml(alt)}" width="128" height="128" loading="lazy" decoding="async" onerror="this.remove()">`;
const tile = (id: string, alt = ''): string =>
  `<img src="icons/holojong/tiles/${id}.webp" alt="${escHtml(alt)}" width="377" height="508" loading="lazy" decoding="async" onerror="this.remove()">`;

function gameHtml(href: string, kind: string, name: string, sub: string, faces: string[]): string {
  return `
    <a class="hl-game ${kind}" href="${href}">
      <span class="hl-faces" aria-hidden="true">${faces.join('')}</span>
      <span class="hl-name">${name}</span>
      <span class="hl-sub">${sub}</span>
    </a>`;
}

/** The Hololive page's body. */
export function hololiveHtml(): string {
  return `
    <div class="roster-page hl-page">
      <header class="hd-head">
        <h2 class="hd-title">Hololive</h2>
        <p class="hd-sub">Two games with the holomems</p>
      </header>
      <nav class="hl-games" aria-label="Hololive games">
        ${gameHtml('#/holodori', 'dreams', 'hololive Dreams', 'Rhythm game · talent, songs, cards and gachas', members.slice(0, 5).map(([id]) => avatar(id)))}
        ${gameHtml('#/holojong', 'jong', 'Holojang', `Mahjong · ${members.length} characters and a beginner's guide`, members.slice(6, 11).map(([id]) => tile(id)))}
      </nav>
    </div>
  `;
}

function memberHtml([id, name, nameJa, gift]: Member): string {
  return `
    <li class="jong-member">
      <span class="jong-tile">${tile(id)}</span>
      <b>${escHtml(name)}</b>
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
        <li data-tip="${escHtml(name)}">${tile(id, name)}</li>`).join('')}
      </ul>
    </li>`;
}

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
        <h3 class="hm-head">Unlocks <small>the same for every character</small></h3>
        <dl class="jong-unlocks">${UNLOCKS.map(([when, what]) => `
          <div><dt>${when}</dt><dd>${what}</dd></div>`).join('')}
        </dl>
      </section>
    </div>
  `;
}
