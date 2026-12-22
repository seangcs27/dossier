import bundled from '../shared/generated/talent/talents.json';
import { getHolodoriTalent, type HolodoriCharacter } from './holodori-index';

/** One full-body outfit of a talent, baked by scripts/build-talent-index.mjs from the official site. */
export interface TalentOutfit {
  no: string;     // the official file's number: '03', or '01_a' for one of two looks of the first, 'wiki-04' for the wiki's
  art: string;    // the baked picture beside the page: 'talent/outfits/<slug>-<no>.webp', 1024px tall
  ratio: number;  // its width over its height
  name?: string;  // hololive.wiki's name for it, 'Kimono'; absent where the wiki has none
  wiki?: true;    // baked from hololive.wiki's file: an outfit the official site no longer shows
}

/**
 * Where a talent stands: active; graduated (or let go: `how`); graduated and staying on as an
 * affiliate; or one of mekPark's trainees (21 December 2026, the owner's ask).
 */
export type TalentStatus = 'active' | 'graduated' | 'affiliate' | 'trainee';

/** One talent, in the official site's order, then those who left and mekPark's trainees. */
export interface Talent {
  slug: string;     // the official page's, 'ouro-kronii': the section's id for her
  name: string;
  jp: string;       // her name in Japanese, as the official site gives it
  id?: string;      // her id on hololive Dreams' roster; absent for holoAN and everyone not active
  status: TalentStatus;
  left?: string;    // the day she left active duty, 'YYYY-MM-DD' (scripts/lib/talent-past.mjs)
  how?: 'graduated' | 'terminated';
  debut?: string;   // 'YYYY-MM-DD', where hololive Dreams' roster has none for her
  birthday?: string;  // 'MM-DD', the same
  color?: string;   // her colour, where the roster has none (mekPark's)
  note?: string;    // her unit's standing, 'Pre-Debut'
  profile?: string; // her page where it is not on the official site: hololive.wiki's, mekPark's
  group: string;    // 'Promise', 'holoAN', 'UNIT B'
  branch: string;   // 'hololive EN', 'mekPark'
  quote: string;    // her catchphrase on the official page
  youtube: string;
  x: string;
  outfits: TalentOutfit[];   // in the official switcher's order, her debut outfit first
}

const everyone = bundled as Talent[];
const talents = everyone.filter(t => t.status === 'active');
const members = new Map(getHolodoriTalent().map(c => [c.id, c]));

/** The active talent: what the Hololive page, hololive Dreams and the counts mean by "talent". */
export function getTalents(): Talent[] {
  return talents;
}

/** Everyone the Talent section shows: the active talent, then those who left and mekPark's trainees. */
export function getAllTalents(): Talent[] {
  return everyone;
}

/** Her row on hololive Dreams' roster, with her birthday, debut, colours and face; none for holoAN. */
export const memberOf = (t: Talent): HolodoriCharacter | undefined => (t.id ? members.get(t.id) : undefined);

/** Her page: the official site's, or the wiki's or mekPark's where the official site has none. */
export const profileUrl = (t: Talent): string => t.profile ?? `https://hololive.hololivepro.com/en/talents/${t.slug}/`;
