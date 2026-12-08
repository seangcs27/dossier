import { crumbsHtml, escHtml } from '../format';
import { getTalents, memberOf, profileUrl, type Talent, type TalentOutfit } from '../talent-index';
import { birthdayText, daysAway, daysToBirthday, debutText, debutYears, today } from './holodori-dates';
import { faceOf } from './holodori-format';

// The Talent section's two pages, in hololive Dreams' world (8 December 2026, the owner's
// picks): the line-up, every active talent standing whole in her debut outfit on a stage to a
// generation, and a talent's wardrobe, every outfit side by side with the one picked in front.
// No DOM and no window: the Astro pages draw the wardrobe at build time.

// A talent stands with a sun tag over her when her birthday is this many days off or nearer.
const SOON_DAYS = 30;

const talents = getTalents();

const colorOf = (t: Talent): string => memberOf(t)?.colors[0] ?? '#18c9f0';
const shortOf = (t: Talent): string => memberOf(t)?.shortName ?? t.name;
// An outfit the wiki names no name for is called by its place in the wardrobe, not its file's number.
const outfitName = (o: TalentOutfit, i: number): string => o.name ?? `Outfit ${i + 1}`;

// ── The line-up ──

function figureHtml(t: Talent, day: Date): string {
  const m = memberOf(t);
  const days = m ? daysToBirthday(m, day) : Infinity;
  const main = t.outfits[0];
  return `
    <a class="tl-fig" href="#/hololive/talent/${encodeURIComponent(t.slug)}" style="--c: ${escHtml(colorOf(t))}">
      ${main ? `<img src="${escHtml(main.art)}" alt="" loading="lazy" style="aspect-ratio: ${main.ratio}">` : ''}
      <span class="tl-name">${escHtml(shortOf(t))}</span>
      ${m && days <= SOON_DAYS ? `<span class="tl-bday${days === 0 ? ' today' : ''}">${birthdayText(m)} · <span data-bday="${m.birthday}">${daysAway(days)}</span></span>` : ''}
    </a>`;
}

/** The line-up of the talent given, a stage to each group in the order they first come, as of `now` (ms). */
export function talentLineupHtml(items: Talent[], now: number): string {
  const day = today(new Date(now));
  const groups = new Map<string, Talent[]>();
  for (const t of items) groups.set(t.group, [...groups.get(t.group) ?? [], t]);
  const outside = talents.filter(t => !memberOf(t) || memberOf(t)!.outside).length;
  return `
    <header class="hd-head">
      <h2 class="hd-title">Talent</h2>
      <p class="hd-sub">Every active hololive talent in her debut outfit · ${talents.length} talent, ${outside} not in hololive Dreams · a sun tag: a birthday in the next ${SOON_DAYS} days</p>
    </header>
    <div class="tl-sheet">
      ${[...groups].map(([group, list]) => `
        <section class="tl-gen" aria-label="${escHtml(group)}">
          <h3 class="tl-gen-name">${escHtml(group)}<small><span class="visually-hidden">, </span>${list.length}<span class="visually-hidden"> talent</span></small></h3>
          <div class="tl-stage">${list.map(t => figureHtml(t, day)).join('')}</div>
        </section>`).join('')}
    </div>`;
}

// ── The wardrobe ──

function outfitHtml(o: TalentOutfit, i: number, on: boolean): string {
  return `
    <button type="button" role="radio" class="tw-o${on ? ' on' : ''}" data-i="${i}" style="--r: ${o.ratio}" aria-checked="${on}" tabindex="${on ? 0 : -1}" aria-label="${escHtml(outfitName(o, i))}">
      <img src="${escHtml(o.art)}" alt="" ${on ? '' : 'loading="lazy"'}>
    </button>`;
}

function chipHtml(label: string, value: string): string {
  return `<div class="tw-chip"><span class="tw-chip-label">${label}</span><b>${value}</b></div>`;
}

/** A talent's page as of `now` (ms), or the page that says nobody has this slug. */
export function talentPageHtml(slug: string, now: number): string {
  const i = talents.findIndex(t => t.slug === slug);
  const t = talents[i];
  if (!t) {
    return `
      <div class="roster-page tw-page">
        ${crumbsHtml(undefined, '#/hololive/talent', 'Talent')}
        <div class="state-msg"><div class="label">Unknown talent</div>Nobody in the line-up is <code>${escHtml(slug)}</code>.</div>
      </div>`;
  }
  const m = memberOf(t);
  const day = today(new Date(now));
  const face = m ? faceOf(m).src : undefined;
  const chips = [
    m ? chipHtml('Birthday', `${birthdayText(m, true)} · <span data-bday="${m.birthday}">${daysAway(daysToBirthday(m, day))}</span>`) : '',
    m ? chipHtml('Debut', `${escHtml(debutText(m))} · <span data-debut="${m.debut}">${debutYears(m.debut, day)}</span>`) : '',
    m?.fanName ? chipHtml('Fans', escHtml(m.fanName)) : '',
  ].join('');
  const sum = t.outfits.reduce((n, o) => n + o.ratio, 0);
  const first = t.outfits[0];
  // The holomem page's Previous and Next (render/holodori-holomem-html.ts), with her group for its number.
  const step = (other: Talent, dir: 'prev' | 'next'): string => `
    <a class="hm-step ${dir}" href="#/hololive/talent/${encodeURIComponent(other.slug)}" rel="${dir}" aria-label="${dir === 'prev' ? 'Previous' : 'Next'}: ${escHtml(other.name)}">
      <svg viewBox="0 0 16 16" aria-hidden="true">${dir === 'prev' ? '<path d="M10 3.5L5.5 8l4.5 4.5"></path>' : '<path d="M6 3.5L10.5 8 6 12.5"></path>'}</svg>
      <span><small>${escHtml(other.group)}</small>${escHtml(shortOf(other))}</span></a>`;
  const links = [
    `<a href="${escHtml(profileUrl(t))}" target="_blank" rel="noopener">Official profile ↗</a>`,
    t.youtube ? `<a href="${escHtml(t.youtube)}" target="_blank" rel="noopener">YouTube ↗</a>` : '',
    t.x ? `<a href="${escHtml(t.x)}" target="_blank" rel="noopener">X ↗</a>` : '',
    m && !m.outside ? `<a href="#/holodori/holomem/${encodeURIComponent(m.id)}">In hololive Dreams ›</a>` : '',
  ].join('');
  return `
    <div class="roster-page tw-page" style="--c: ${escHtml(colorOf(t))}">
      <div class="hm-trail">
        ${crumbsHtml(t.name, '#/hololive/talent', 'Talent')}
        <nav class="hm-steps" aria-label="Other talent">
          ${step(talents[(i - 1 + talents.length) % talents.length], 'prev')}
          ${step(talents[(i + 1) % talents.length], 'next')}
        </nav>
      </div>
      <section class="tw-card">
        <header class="tw-band">
          ${face ? `<img class="tw-face" src="${escHtml(face)}" alt="">` : first ? `<img class="tw-face crop" src="${escHtml(first.art)}" alt="">` : ''}
          <div class="tw-who">
            <span class="tw-group">${escHtml(t.group)} · ${escHtml(t.branch)}</span>
            <h2 class="tw-name">${escHtml(t.name)}</h2>
            <span class="tw-jp" lang="ja">${escHtml(t.jp)}</span>
          </div>
          <div class="tw-chips">${chips}</div>
        </header>
        ${t.quote ? `<p class="tw-quote">${escHtml(t.quote)}</p>` : ''}
        <div class="tw-rack" style="--sum: ${sum.toFixed(3)}; --n: ${t.outfits.length}">
          ${t.outfits.length > 1 ? `
            <button type="button" class="tw-nav prev" aria-label="Previous outfit">‹</button>
            <button type="button" class="tw-nav next" aria-label="Next outfit">›</button>` : ''}
          <div class="tw-row" role="radiogroup" aria-label="Outfits">${t.outfits.map((o, k) => outfitHtml(o, k, k === 0)).join('')}</div>
          <p class="tw-label" aria-live="polite"><b>${first ? escHtml(outfitName(first, 0)) : ''}</b> <span>1 of ${t.outfits.length}</span></p>
        </div>
        <footer class="tw-foot">
          ${links}
          <span class="tw-credit">Art: hololive official site${t.outfits.some(o => o.wiki) ? ' and hololive Fan Wiki' : ''} · outfit names: hololive Fan Wiki</span>
        </footer>
      </section>
    </div>`;
}
