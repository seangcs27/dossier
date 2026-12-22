import { crumbsHtml, escHtml } from '../format';
import { getAllTalents, memberOf, profileUrl, type Talent, type TalentOutfit } from '../talent-index';
import { MONTHS, birthdayText, daysAway, daysToBirthday, debutText, debutYears, today } from './holodori-dates';
import { faceOf } from './holodori-format';

// The Talent section's two pages, in hololive Dreams' world (8 December 2026, the owner's
// picks): the line-up, every active talent standing whole in her debut outfit on a stage to a
// generation, and a talent's wardrobe, every outfit side by side with the one picked in front.
// Under the active talent (21 December 2026, the owner's ask) the line-up shows holoAN and
// mekPark's two units each on a stage of its own, then the affiliates and those who left, a
// stage to the year they left. No DOM and no window: the Astro pages draw the wardrobe at build time.

// A talent stands with a sun tag over her when her birthday is this many days off or nearer.
const SOON_DAYS = 30;

const talents = getAllTalents();

// her colour: the roster's, mekPark's, or for one who left (and has neither) a soft lilac
const colorOf = (t: Talent): string => memberOf(t)?.colors[0] ?? t.color ?? (t.status === 'active' || t.status === 'trainee' ? '#18c9f0' : '#b9a7f0');
// what her birthday is read from: the roster's row, or the record's day
const bornOf = (t: Talent): { birthday: string } | undefined => memberOf(t) ?? (t.birthday ? { birthday: t.birthday } : undefined);
const monthYear = (date: string): string => { const [y, m] = date.split('-').map(Number); return `${MONTHS[m - 1].slice(0, 3)} ${y}`; };
// what a graduate's or an affiliate's tag says: the day she left (her stage's tab is the year), 'Left'
// before it for one let go; an affiliate's since when
const dayMonth = (date: string): string => { const [, m, d] = date.split('-').map(Number); return `${d} ${MONTHS[m - 1].slice(0, 3)}`; };
const leftText = (t: Talent): string => (t.status === 'affiliate' ? `since ${monthYear(t.left!)}`
  : `${t.how === 'terminated' ? 'Left ' : ''}${dayMonth(t.left!)}`);
const shortOf = (t: Talent): string => memberOf(t)?.shortName ?? t.name;
// An outfit the wiki names no name for is called by its place in the wardrobe, not its file's number.
const outfitName = (o: TalentOutfit, i: number): string => o.name ?? `Outfit ${i + 1}`;

// ── The line-up ──

function figureHtml(t: Talent, day: Date): string {
  const born = t.status === 'active' || t.status === 'trainee' ? bornOf(t) : undefined;
  const days = born ? daysToBirthday(born, day) : Infinity;
  const main = t.outfits[0];
  return `
    <a class="tl-fig" href="#/hololive/talent/${encodeURIComponent(t.slug)}" style="--c: ${escHtml(colorOf(t))}; --r: ${main?.ratio ?? 0.4}">
      ${main ? `<img src="${escHtml(main.art)}" alt="" loading="lazy" style="aspect-ratio: ${main.ratio}">` : ''}
      <span class="tl-name">${escHtml(shortOf(t))}</span>
      ${t.left ? `<span class="tl-left">${leftText(t)}</span>`
        : born && days <= SOON_DAYS ? `<span class="tl-bday${days === 0 ? ' today' : ''}">${birthdayText(born)} · <span data-bday="${born.birthday}">${daysAway(days)}</span></span>` : ''}
    </a>`;
}

// A stage to each group of those given, in the order they first come, its name on a tab at the level given.
function stagesHtml(list: Talent[], day: Date, level: 3 | 4, label = (group: string): string => escHtml(group)): string {
  const groups = new Map<string, Talent[]>();
  for (const t of list) groups.set(t.group, [...groups.get(t.group) ?? [], t]);
  return `
    <div class="tl-sheet">
      ${[...groups].map(([group, people]) => `
        <section class="tl-gen" aria-label="${escHtml(group)}">
          <h${level} class="tl-gen-name">${label(group)}</h${level}>
          <div class="tl-stage">${people.map(t => figureHtml(t, day)).join('')}</div>
        </section>`).join('')}
    </div>`;
}

// A part of the line-up under the active talent: its title, a line on who they are, and its stages.
function partHtml(key: string, title: string, note: string, stages: string): string {
  return `
    <section class="tl-part tl-part-${key}" aria-labelledby="tl-part-${key}">
      <header class="tl-part-head"><h3 id="tl-part-${key}">${title}</h3><p>${note}</p></header>
      ${stages}
    </section>`;
}

/**
 * The line-up of the talent given, as of `now` (ms): the active talent a stage to each group in the
 * order they first come, then holoAN, mekPark's units, the affiliates and those who left, each part
 * only where the search and the filters leave someone in it.
 */
export function talentLineupHtml(items: Talent[], now: number): string {
  const day = today(new Date(now));
  const active = items.filter(t => t.status === 'active' && t.group !== 'holoAN');
  const holoan = items.filter(t => t.status === 'active' && t.group === 'holoAN');
  const mek = items.filter(t => t.status === 'trainee');
  const affiliates = items.filter(t => t.status === 'affiliate');
  // those who left, newest first, a stage to the year they left
  const left = items.filter(t => t.status === 'graduated').sort((a, b) => b.left!.localeCompare(a.left!))
    .map(t => ({ ...t, group: t.left!.slice(0, 4) }));
  const unitNote = (group: string): string => {
    const note = mek.find(t => t.group === group)?.note;
    return `${escHtml(group)}${note ? ` <em>${escHtml(note)}</em>` : ''}`;
  };
  return `
    <header class="hd-head">
      <h2 class="hd-title">Talent</h2>
      <p class="hd-sub">Every hololive talent in her debut outfit, then holoAN, mekPark and those who have left · a sun tag: a birthday in the next ${SOON_DAYS} days</p>
    </header>
    ${active.length ? stagesHtml(active, day, 3) : ''}
    ${holoan.length ? partHtml('holoan', 'holoAN', 'hololive’s announcers', stagesHtml(holoan, day, 4, () => 'Announcers')) : ''}
    ${mek.length ? partHtml('mekpark', 'mekPark', 'COVER’s trainee project: two units working toward their debut', stagesHtml(mek, day, 4, unitNote)) : ''}
    ${affiliates.length ? partHtml('affiliate', 'Affiliates', 'Graduated, and still with hololive as affiliates', stagesHtml(affiliates, day, 4)) : ''}
    ${left.length ? partHtml('left', 'Graduated', 'Those who have left hololive, by the year they left', stagesHtml(left, day, 4)) : ''}`;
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
  const born = bornOf(t);
  const debut = m?.debut ?? t.debut;
  const chips = [
    t.left ? chipHtml(t.status === 'affiliate' ? 'Affiliate since' : t.how === 'terminated' ? 'Left' : 'Graduated', escHtml(debutText({ debut: t.left }))) : '',
    t.status === 'trainee' ? chipHtml('Unit', `${escHtml(t.group)}${t.note ? ` · ${escHtml(t.note)}` : ''}`) : '',
    born ? chipHtml('Birthday', `${birthdayText(born, true)}${t.left ? '' : ` · <span data-bday="${born.birthday}">${daysAway(daysToBirthday(born, day))}</span>`}`) : '',
    debut ? chipHtml(t.status === 'trainee' ? 'First stream' : 'Debut', `${escHtml(debutText({ debut }))}${t.left ? '' : ` · <span data-debut="${debut}">${debutYears(debut, day)}</span>`}`) : '',
    m?.fanName ? chipHtml('Fans', escHtml(m.fanName)) : '',
  ].join('');
  const sum = t.outfits.reduce((n, o) => n + o.ratio, 0);
  const first = t.outfits[0];
  // The holomem page's Previous and Next (render/holodori-holomem-html.ts), with her group for its number.
  const step = (other: Talent, dir: 'prev' | 'next'): string => `
    <a class="hm-step ${dir}" href="#/hololive/talent/${encodeURIComponent(other.slug)}" rel="${dir}" aria-label="${dir === 'prev' ? 'Previous' : 'Next'}: ${escHtml(other.name)}">
      <svg viewBox="0 0 16 16" aria-hidden="true">${dir === 'prev' ? '<path d="M10 3.5L5.5 8l4.5 4.5"></path>' : '<path d="M6 3.5L10.5 8 6 12.5"></path>'}</svg>
      <span><small>${escHtml(other.group)}</small>${escHtml(shortOf(other))}</span></a>`;
  const profileLabel = t.status === 'trainee' ? 'mekPark ↗' : t.profile ? 'hololive Fan Wiki ↗' : 'Official profile ↗';
  const credit = t.status === 'trainee' ? 'Art: mekPark official site'
    : t.profile ? 'Art and dates: hololive Fan Wiki'
      : `Art: hololive official site${t.outfits.some(o => o.wiki) ? ' and hololive Fan Wiki' : ''} · outfit names${t.left ? ' and dates' : ''}: hololive Fan Wiki`;
  const links = [
    `<a href="${escHtml(profileUrl(t))}" target="_blank" rel="noopener">${profileLabel}</a>`,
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
          <span class="tw-credit">${credit}</span>
        </footer>
      </section>
    </div>`;
}
