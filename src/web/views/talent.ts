import { mountRoster, newRosterState, type RosterFilter } from '../card';
import { freshen } from '../fresh';
import { talentLineupHtml, talentPageHtml } from '../render/talent-html';
import { hideSearch } from '../shell';
import { getAllTalents, memberOf, type Talent } from '../talent-index';
import { wireWardrobe } from '../talent-wardrobe';

// The Talent section's two pages (render/talent-html.ts draws them): the line-up, with the
// topbar's search and filters, and a talent's wardrobe (talent-wardrobe.ts steps it).

const talents = getAllTalents();
// where each stands, as the Status filter names it
const STATUS = { active: 'Active', trainee: 'Trainee', affiliate: 'Affiliate', graduated: 'Graduated' } as const;
const state = newRosterState();

const branches = [...new Set(talents.map(t => t.branch))];
const groups = [...new Set(talents.map(t => t.group))];
const branchOf = new Map(talents.map(t => [t.group, t.branch]));

export function mountTalent(container: HTMLElement): void {
  const filters: RosterFilter<Talent>[] = [
    { key: 'status', label: 'Status', values: Object.values(STATUS), look: 'chips', of: t => STATUS[t.status] },
    { key: 'branch', label: 'Branch', values: branches, look: 'chips', of: t => t.branch },
    {
      key: 'gen', label: 'Generation', values: groups, look: 'chips', of: t => t.group,
      sets: branches.map(b => ({ label: b, values: groups.filter(g => branchOf.get(g) === b) })),
    },
  ];
  mountRoster(container, {
    items: talents,
    draw: (page, items) => { page.innerHTML = talentLineupHtml(items, Date.now()); },
    noun: 'talent',
    emptyNote: 'The last build could not reach the hololive official site.',
    find: { state, text: t => `${t.name} ${t.jp} ${memberOf(t)?.shortName ?? ''}`, filters },
  });
}

/** A talent's page, drawn in the browser (the SPA; the Astro site draws it at build time). */
export function mountTalentPage(container: HTMLElement, slug: string): void {
  hideSearch();
  container.innerHTML = talentPageHtml(slug, Date.now());
  freshen(container);
  wireWardrobe(container);
}
