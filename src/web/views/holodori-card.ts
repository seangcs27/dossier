import { openArtViewer } from '../art-viewer';
import { getVolume, paintVolume, stopAudio } from '../holodori-audio';
import {
  cardArtUrl, cardMovieUrl, cardSignUrl, fetchHolodoriCard, fetchHolodoriHolomem, getHolodoriCards, getHolodoriCharacters, markUrl, voiceUrl,
  type HolodoriCardDetail, type HolodoriLine,
} from '../holodori-index';
import { playReveal, revealHtml, warmReveal } from '../holodori-reveal';
import { voiceClick } from '../holodori-voice';
import {
  bodyHtml, headHtml, holomemVoicesHtml, readoutHtml, stageHtml, voicesHtml, type Shown,
} from '../render/holodori-card-html';

// A hololive Dreams card's own page (#/holodori/members/<id>), after holodori.best's: its
// illustration (and a 5-star card's animation and signature, which Play plays as the game
// does when a card is won, with the sound and the signature toggled beside it), its stats at the level and bloom picked, its skills as that bloom
// has them, its voice lines and its live dialogues as bubbles with a player. Everything under
// the head is the card's payload, fetched when the page opens. Beside the card, under tabs, is
// what the game has of its holomem. In the album's world (_holodori.scss). The page is drawn by
// render/holodori-card-page-html.ts, before this mounts it.

const cards = getHolodoriCards();

// The level and bloom picked, kept from one card to the next as the Arknights dossier keeps
// its elite and potential. 'max' follows each card's own top level.
let level: number | 'max' = 'max';
let bloom = 0;
// What Play plays with, toggled beside it and kept from one card to the next: the sound (the
// line and its audio; off, it all plays muted) and the signature written over the animation.
let sound = true;
let sign = true;

// The line a card's reveal plays with its signature, which a 5-star card has first.
const cardGet = (d: HolodoriCardDetail): HolodoriLine | undefined => d.voices.find(v => v.label === 'Card get') ?? d.voices[0];

// The branches whose holomems speak Japanese in the game. Their reveal shows the line as they
// say it, not the English subtitle; EN and ID holomems say the English line.
const JAPANESE = new Set(['hololive', 'DEV_IS']);

const speaksJapanese = (holomem: string): boolean =>
  JAPANESE.has(getHolodoriCharacters().find(h => h.id === holomem)?.branch ?? '');

/**
 * The page's tabs. The one open is in the address (`?tab=songs`, the card's own having none), and
 * in the links to her other cards and to the holomems either side, so that it holds from one to
 * the next and a page come to any other way opens on the card.
 */
function wireTabs(page: HTMLElement, holomem: string): void {
  const tabs = Array.from(page.querySelectorAll<HTMLElement>('[role="tab"]'));
  const links = Array.from(page.querySelectorAll<HTMLAnchorElement>('.hc-pick, .hm-step'));
  const voices = page.querySelector<HTMLElement>('#hc-panel-voices .hc-voices')!;
  const songs = page.querySelector<HTMLElement>('#hc-panel-songs')!;
  let songsWired = false;
  let open = 'card';
  const show = (key: string): void => {
    // A line or a reveal would play on with its player out of sight; a song's clip has its own.
    if (key !== open && (open === 'card' || open === 'voices')) stopAudio();
    open = key;
    for (const tab of tabs) {
      const on = tab.dataset.tab === key;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      page.querySelector<HTMLElement>(`#hc-panel-${tab.dataset.tab}`)!.hidden = !on;
      if (on) tab.parentElement!.scrollLeft = tab.offsetLeft - tab.parentElement!.offsetLeft - 40;
    }
    const query = key === 'card' ? '' : `?tab=${key}`;
    for (const link of links) link.setAttribute('href', link.getAttribute('href')!.split('?')[0] + query);
    // The SPA's address is the hash; the Astro site's is the path.
    const at = location.hash.startsWith('#/') ? location.pathname + location.search + location.hash.split('?')[0] : location.pathname;
    history.replaceState(history.state, '', at + query);
    // The songs' player and the turning of a jacket are no use to the other tabs, so they wait for this one.
    if (key === 'songs' && !songsWired) {
      songsWired = true;
      void Promise.all([import('../holodori-flip'), import('../holodori-clip')]).then(([flip]) => flip.wireTurns(songs, flip.backsInPage(songs)));
    }
    if (key === 'voices' && !voices.childElementCount) {
      voices.innerHTML = '<div class="state-msg">Loading…</div>';
      const who = getHolodoriCharacters().find(c => c.id === holomem)!;
      fetchHolodoriHolomem(holomem).then((d) => { voices.innerHTML = holomemVoicesHtml(who, d, getVolume()); }, () => {
        voices.innerHTML = '<p class="hm-none">The last build did not bake her voice lines.</p>';
      });
    }
  };
  for (const [i, tab] of tabs.entries()) {
    tab.onclick = () => show(tab.dataset.tab!);
    tab.onkeydown = (e) => {
      const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!by) return;
      const next = tabs[(i + by + tabs.length) % tabs.length];
      show(next.dataset.tab!);
      next.focus();
    };
  }
  const asked = new URLSearchParams(location.hash.split('?')[1] ?? location.search).get('tab');
  if (tabs.some(tab => tab.dataset.tab === asked)) show(asked!);
}

/**
 * Mounts the page, which is already drawn in `container`. One the Astro site drew at build time
 * comes with its payload (`inlined`) and is kept as it is; the SPA's is fetched here and filled in.
 */
export function mountHolodoriCard(container: HTMLElement, id: string, inlined?: HolodoriCardDetail): void {
  // The search box, its filters and the count are a roster's: put away as on every dossier.
  document.querySelector<HTMLElement>('.search-wrap')!.style.display = 'none';
  document.querySelector<HTMLElement>('.topbar-actions')!.style.display = 'none';
  document.getElementById('more-filters')!.hidden = true;
  document.getElementById('count')!.textContent = '';

  const card = cards.find(k => k.id === id);
  if (!card) return;
  // A 5-star card's animation and signature load now, so that Play's line is not what they have to be ready by.
  if (card.movie) warmReveal(cardMovieUrl(card.asset), cardSignUrl(card.asset));
  let detail: HolodoriCardDetail | null = inlined ?? null;
  let failed = false;
  let shown: Shown = 'art';

  const page = (): HTMLElement | null => container.querySelector<HTMLElement>('.hc-page');

  // Only the head and the stats and skills are drawn again, which a bloom or the payload coming
  // changes: the stage and the voices hold a reveal or a line that is playing, and are left alone.
  const render = (): void => {
    page()!.querySelector('.hc-head')!.outerHTML = headHtml(card, detail);
    page()!.querySelector('.hc-main')!.innerHTML = bodyHtml(detail, failed, level, bloom);
  };

  const rail = page()!.querySelector<HTMLElement>('.hc-rail')!;
  rail.scrollLeft = rail.querySelector<HTMLElement>('[aria-current]')!.offsetLeft - rail.offsetLeft - 6;
  wireTabs(page()!, card.holomem);

  // The reveal's screen and bar are drawn here, since they hold the player's volume.
  const drawStage = (): void => {
    const line = detail ? cardGet(detail) : undefined;
    const who = getHolodoriCharacters().find(h => h.id === card.holomem);
    page()!.querySelector('.hc-stage')!.outerHTML = stageHtml(card, shown, shown === 'reveal'
      ? revealHtml({
        poster: card.full ?? '',
        movie: cardMovieUrl(card.asset),
        sign: cardSignUrl(card.asset),
        voice: line && (line.ja && speaksJapanese(card.holomem)
          ? { text: line.ja, lang: 'ja' }
          : { text: line.text }),
        mark: who && {
          url: markUrl(card.holomem.replace(/^chr-/, '')),
          color: who.colors[0] ?? '#18c9f0',
        },
      })
      : '', sound, sign);
  };

  // Plays the reveal on the stage, from a press. The card-get line is in the payload, which
  // is asked for if it has not come yet.
  const reveal = async (): Promise<void> => {
    const d = detail ?? await fetchHolodoriCard(id).catch(() => null);
    if (!page()) return;
    detail = d ?? detail;
    shown = 'reveal';
    drawStage();
    const line = d ? cardGet(d) : undefined;
    playReveal(page()!.querySelector<HTMLElement>('.hc-stage')!, line && voiceUrl(line.audio));
    page()!.querySelector<HTMLElement>('.hc-play')?.focus();
  };

  // Handlers are assigned to the container, since the page is drawn again on every change.
  container.oninput = (e) => {
    const input = e.target as HTMLInputElement;
    if (input.id !== 'hc-level' || !detail) return;
    level = Number(input.value) === detail.levels.length ? 'max' : Number(input.value);
    input.setAttribute('aria-valuetext', `Level ${input.value}`);
    page()!.querySelector('.hc-readout')!.innerHTML = readoutHtml(detail, level, bloom);
  };
  container.onclick = (e) => {
    const target = e.target as HTMLElement;
    // The card's lines and hers have a dock each, one to a tab.
    const panel = target.closest<HTMLElement>('.hc-tab-panel');
    if (panel && voiceClick(e, panel)) return;
    const b = target.closest<HTMLElement>('[data-bloom]');
    const opt = target.closest<HTMLElement>('[data-opt]');
    if (b) {
      bloom = Number(b.dataset.bloom);
      render();
      page()?.querySelector<HTMLElement>(`[data-bloom="${bloom}"]`)?.focus();
    } else if (target.closest('[data-reveal]')) {
      void reveal();
    } else if (opt) {
      // A toggle takes effect at once on a reveal that is playing (holodori-reveal.ts reads
      // the stage's data-sound; the stylesheet hides the signature on data-sign).
      const on = opt.getAttribute('aria-pressed') !== 'true';
      if (opt.dataset.opt === 'sound') sound = on;
      else sign = on;
      opt.setAttribute('aria-pressed', String(on));
      const stage = opt.closest<HTMLElement>('.hc-stage')!;
      if (on) delete stage.dataset[opt.dataset.opt!];
      else stage.dataset[opt.dataset.opt!] = 'off';
    } else if (target.closest('.hc-art') && card.movie) {
      // A 5-star card's still illustration plays the reveal; the gallery button opens it.
      void reveal();
    } else if (target.closest('.hc-art, [data-gallery]')) {
      openArtViewer(
        card.id, [{ suffix: 'full', label: card.name, artist: null, url: cardArtUrl(card.asset) }], 0,
        () => undefined, () => card.art ?? '',
      );
    }
  };
  if (inlined) {
    // Drawn at the default volume, and with the first level and bloom of a visit; the Astro
    // site keeps a visit's across its pages, so a later card is drawn again at those.
    paintVolume();
    if (level !== 'max' || bloom !== 0) render();
    if (!sound || !sign) drawStage();
    return;
  }
  const mounted = page()!;
  if (!sound || !sign) drawStage();
  fetchHolodoriCard(id).then((d) => { detail = d; }, () => { failed = true; }).then(() => {
    // The page may have been left, or mounted again for another card, while it came.
    if (!mounted.isConnected) return;
    render();
    if (detail) page()!.querySelector('.hc-voices')!.innerHTML = voicesHtml(card, detail, getVolume());
  });
}
