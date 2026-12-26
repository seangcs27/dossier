export type Route =
  | { view: 'grid' }
  | { view: 'detail'; id: string }
  | { view: 'events'; tab: EventsTab }
  | { view: 'endfield' }
  | { view: 'endfield-detail'; id: string }
  | { view: 'ptn-detail'; id: string }
  | { view: 'holodori-home' }
  | { view: 'holodori-gachas' }
  | { view: 'holodori-songs' }
  | { view: 'holodori-cards' }
  | { view: 'holodori-calendar' }
  | { view: 'holodori-mahjong' }
  | { view: 'hololive' }
  | { view: 'talent' }
  | { view: 'talent-page'; id: string }
  | { view: 'holojong' }
  | { view: 'holojong-character'; id: string }
  | { view: 'holodori-holomem'; id: string }
  | { view: 'holodori-card'; id: string }
  | { view: RosterGame };

// The Events page's tabs: #/events is the list of events, and the other two hang off it.
export type EventsTab = 'list' | 'pools' | 'calendar';

// The games whose roster is card.ts's page, at '#/' and the game's name. Path to Nowhere
// has a dossier under its own as well.
const ROSTER_GAMES = ['ptn', 'fgo'] as const;
type RosterGame = (typeof ROSTER_GAMES)[number];

export function parseHash(hash: string): Route {
  const m = /^#\/op\/([^/]+)$/.exec(hash);
  if (m && m[1]) return { view: 'detail', id: decodeURIComponent(m[1]) };
  const ev = /^#\/events(?:\/(pools|calendar))?$/.exec(hash);
  if (ev) return { view: 'events', tab: (ev[1] ?? 'list') as EventsTab };
  // The other games, each under its own prefix. Everything outside those is Arknights', as
  // it was before there were others, so links made then still land where they did.
  if (hash === '#/endfield') return { view: 'endfield' };
  const ef = /^#\/endfield\/op\/([^/]+)$/.exec(hash);
  if (ef) return { view: 'endfield-detail', id: decodeURIComponent(ef[1]) };
  const sinner = /^#\/ptn\/sinner\/([^/]+)$/.exec(hash);
  if (sinner) return { view: 'ptn-detail', id: decodeURIComponent(sinner[1]) };
  // The Hololive page leads to hololive's two games, and Holojang's characters are its own.
  if (hash === '#/hololive') return { view: 'hololive' };
  // hololive's talent, every active one, and the calendar of their days, under the same tile.
  // The calendar was hololive Dreams' until 8 December 2026, and its old address still lands.
  if (hash === '#/hololive/talent') return { view: 'talent' };
  const talent = /^#\/hololive\/talent\/([^/]+)$/.exec(hash);
  if (talent) return { view: 'talent-page', id: decodeURIComponent(talent[1]) };
  if (hash === '#/hololive/calendar' || hash === '#/holodori/calendar') return { view: 'holodori-calendar' };
  if (hash === '#/holojong') return { view: 'holojong' };
  const jong = /^#\/holojong\/([^/]+)$/.exec(hash);
  if (jong) return { view: 'holojong-character', id: decodeURIComponent(jong[1]) };
  // hololive Dreams opens on its front page; its roster of the game's members is a page under it.
  if (hash === '#/holodori') return { view: 'holodori-home' };
  // Its Member sheet was retired on 13 December 2026 for the Talent section, where its address lands.
  if (hash === '#/holodori/holomems') return { view: 'talent' };
  if (hash === '#/holodori/gachas') return { view: 'holodori-gachas' };
  if (hash === '#/holodori/songs') return { view: 'holodori-songs' };
  if (hash === '#/holodori/members' || hash === '#/holodori/cards') return { view: 'holodori-cards' }; // cards: its address until 8 December 2026
  // The guide to hololive's mahjong game, Holojang, in hololive Dreams' world. Part of the
  // Holojang section, at the address it had before there was one.
  if (hash === '#/holodori/mahjong') return { view: 'holodori-mahjong' };
  // A holomem's page until 26 December 2026; index.ts goes on to her profile on her first card's page.
  const holomem = /^#\/holodori\/holomem\/([^/]+)$/.exec(hash);
  if (holomem) return { view: 'holodori-holomem', id: decodeURIComponent(holomem[1]) };
  // The id without its 'card-' (cardHref); '#/holodori/card/<id>' was the address until 26 December 2026.
  const card = /^#\/holodori\/(?:members\/|card\/card-)([^/?]+)(?:\?.*)?$/.exec(hash);
  if (card) return { view: 'holodori-card', id: `card-${decodeURIComponent(card[1])}` };
  const roster = ROSTER_GAMES.find(game => hash === `#/${game}`);
  if (roster) return { view: roster };
  return { view: 'grid' };
}

export function currentRoute(): Route {
  return parseHash(window.location.hash);
}

// The address the page was last drawn for. A change of hash fires popstate and then
// hashchange, so a route is acted on only if the address differs from this.
let drawn = window.location.href;

export function onRouteChange(handler: (route: Route) => void): void {
  const fire = (): void => {
    if (window.location.href === drawn) return;
    drawn = window.location.href;
    handler(currentRoute());
  };
  window.addEventListener('hashchange', fire);
  // goHome() navigates with the history API rather than the hash, and that fires popstate
  // instead — including when the visitor presses Back afterwards.
  window.addEventListener('popstate', fire);
}

/**
 * Goes to the grid and leaves a clean address behind: /dossier/ rather than /dossier/#/.
 * Setting `location.hash = ''` would leave a bare '#' hanging on the URL, so the hash is
 * dropped through the history API instead. That fires no hashchange, so the caller
 * re-renders; Back still works, because this pushes an entry.
 */
export function goHome(): void {
  history.pushState(null, '', window.location.pathname + window.location.search);
  drawn = window.location.href;
}
