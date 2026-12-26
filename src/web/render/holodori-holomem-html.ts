import { escHtml } from '../format';
import { getHolodoriSongs, type HolodoriCharacter } from '../holodori-index';
import { getTalents } from '../talent-index';
import {
  birthdayText, daysAway, daysToBirthday, debutText, debutYears, groupsOf, no, today,
} from './holodori-format';
import { songBackTemplatesHtml, songTileHtml } from './holodori-songs-html';

// What a card's page (holodori-card-page-html.ts) says of its holomem, a tab each: her whole
// key art on her colours beside her profile, the songs she sings, each turning over as on the
// Songs page, and her membership stickers. In the album's world (_holodori.scss). No DOM and
// no window: the view and the pages built at build time (site/) draw from this.

// The width her key art is asked of the game site's image host at: the stage's, doubled.
const FIGURE_W = 720;

const songs = getHolodoriSongs();
// Songs the whole cast sings name nobody, and are counted on her page rather than listed.
const everyone = songs.filter(s => !s.cast.length).length;

/** Her key art and profile as of `now` (ms). */
export function profileHtml(c: HolodoriCharacter, now: number): string {
  const day = today(new Date(now));
  const figure = c.figure ? `${c.figure}?fm=webp&w=${FIGURE_W}` : c.art;
  const talent = getTalents().find(t => t.id === c.id);
  // When her birthday is from today, and how long since her debut: what the reader's clock decides.
  const facts: [string, string][] = [
    ['Birthday', `${escHtml(birthdayText(c, true))} · <span data-bday="${c.birthday}">${daysAway(daysToBirthday(c, day))}</span>`],
    ['Debut', `${escHtml(debutText(c))} · <span data-debut="${c.debut}">${debutYears(c.debut, day)}</span>`],
    ['Fans', escHtml(c.fanName)],
  ];
  return `
      <section class="hm-top">
        <div class="hm-stage${c.figure ? '' : ' bust'}">
          <div class="hm-rays" aria-hidden="true">${c.colors.map(x => `<i style="background: ${escHtml(x)}"></i>`).join('')}</div>
          ${figure ? `<img src="${escHtml(figure)}" alt="${escHtml(c.name)}" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
        </div>
        <div class="hm-profile">
          <p class="hm-no">No. ${no(c)} · ${escHtml(groupsOf(c).join(' · '))}</p>
          <h2 class="lettered hm-name">${escHtml(c.name)}</h2>
          <p class="hm-branch">${escHtml(c.branch)}</p>
          ${c.greeting ? `<blockquote class="hm-hello">“${escHtml(c.greeting)}”</blockquote>` : ''}
          <dl class="hm-facts">
            ${facts.filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}
            <div><dt>Colours</dt><dd class="hm-colours">${c.colors.map(x => `<span><i style="background: ${escHtml(x)}"></i>${escHtml(x)}</span>`).join('')}</dd></div>
          </dl>
          ${talent ? `<p class="hm-note"><a href="#/hololive/talent/${encodeURIComponent(talent.slug)}">Her outfits, in Talent</a></p>` : ''}
        </div>
      </section>
  `;
}

/** The songs she sings, with their backs in `<template>`s for holodori-flip.ts to turn them over to. */
export function holomemSongsHtml(c: HolodoriCharacter): string {
  const sung = songs.filter(s => s.cast.includes(c.id));
  return `
      <section class="hm-section" aria-labelledby="hm-songs">
        <h3 class="hm-head" id="hm-songs">Songs She Sings <small>${sung.length}</small></h3>
        ${sung.length ? `<ul class="song-grid">${sung.map(s => songTileHtml(s)).join('')}</ul>` : '<p class="hm-none">No songs of her own yet</p>'}
        <p class="hm-note">and the ${everyone} songs the whole cast sings · <a href="#/holodori/songs">every song</a></p>
      </section>
      ${songBackTemplatesHtml(sung)}
  `;
}

export function stickersHtml(c: HolodoriCharacter): string {
  return `
      <section class="hm-section" aria-labelledby="hm-stickers">
        <h3 class="hm-head" id="hm-stickers">Membership Stickers <small>${c.stickers.length}</small></h3>
        <ul class="hm-stickers">${c.stickers.map(s => `
          <li><img src="${escHtml(s.art)}" alt="" width="256" height="256" loading="lazy" decoding="async" onerror="this.remove()"><span>${escHtml(s.name)}</span></li>`).join('')}
        </ul>
      </section>
  `;
}
