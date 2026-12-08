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

/** One active hololive talent, in the official site's order. */
export interface Talent {
  slug: string;     // the official page's, 'ouro-kronii': the section's id for her
  name: string;
  jp: string;       // her name in Japanese, as the official site gives it
  id?: string;      // her id on hololive Dreams' roster; absent for holoAN, whom it lacks
  group: string;    // 'Promise', 'holoAN'
  branch: string;   // 'hololive EN'
  quote: string;    // her catchphrase on the official page
  youtube: string;
  x: string;
  outfits: TalentOutfit[];   // in the official switcher's order, her debut outfit first
}

const talents = bundled as Talent[];
const members = new Map(getHolodoriTalent().map(c => [c.id, c]));

export function getTalents(): Talent[] {
  return talents;
}

/** Her row on hololive Dreams' roster, with her birthday, debut, colours and face; none for holoAN. */
export const memberOf = (t: Talent): HolodoriCharacter | undefined => (t.id ? members.get(t.id) : undefined);

/** Her official page. */
export const profileUrl = (t: Talent): string => `https://hololive.hololivepro.com/en/talents/${t.slug}/`;
