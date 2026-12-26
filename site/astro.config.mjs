import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import assets from './integrations/assets.mjs';
import preload from './integrations/preload.mjs';

// Written to dist/astro, beside the webpack build's dist/web, until the cut-over (Phase 7).
// DOSSIER_BASE moves it: the deploy builds it for /dossier/next/ to stand beside the SPA.
const base = process.env.DOSSIER_BASE ?? '/dossier';

const root = base.replace(/\/$/, '');

// A holomem's page until 26 December 2026: each goes on to her profile, on the page of the first
// of her cards with the most stars (holomemHref in src/web/render/holodori-format.ts).
const holodori = file => JSON.parse(readFileSync(new URL(`../src/shared/generated/holodori/${file}.json`, import.meta.url), 'utf8'));
const cards = holodori('cards').sort((a, b) => b.rarity - a.rarity);
const members = `${root}/holodori/members/`;
const pageOf = card => `${members}${card.id.replace(/^card-/, '')}/`; // cardHref in src/web/holodori-index.ts
const holomems = Object.fromEntries(holodori('characters').map(({ id }) => {
  const first = cards.find(card => card.holomem === id);
  return [`/holodori/holomem/${id}`, first ? `${pageOf(first)}?tab=profile` : members];
}));
// A card's page until the same day, at its whole id.
const cardPages = Object.fromEntries(cards.map(card => [`/holodori/card/${card.id}`, pageOf(card)]));

export default defineConfig({
  site: 'https://seangcs27.github.io',
  output: 'static',
  base,
  trailingSlash: 'always',
  outDir: '../dist/astro',
  integrations: [assets(), preload()],
  // A page's old address, kept so that a link to it still lands (static: a page that redirects).
  redirects: {
    '/holodori/cards': members, // renamed 8 December 2026
    ...holomems,
    ...cardPages,
    '/holodori/holomems': `${root}/hololive/talent/`, // retired 13 December 2026
    '/ptn/sinner/xingyuan-summer': `${root}/ptn/sinner/bythastra-summer/`, // renamed 26 December 2026
  },
  vite: {
    resolve: {
      // The SPA's own modules, which the pages import: '@web/render/…', '@web/shell'.
      alias: { '@web': fileURLToPath(new URL('../src/web', import.meta.url)) },
    },
    // The pages are built from the repo's own sources, which sit above this folder.
    server: { fs: { allow: ['..'] } },
    build: {
      rolldownOptions: {
        output: {
          // The stylesheet goes at the site's root, as webpack's does. A relative address in a
          // custom property ('--logo: url(icons/games/arknights.webp)', in the markup and in
          // the views) is read against the stylesheet, not the page, and from _astro/ it
          // would miss.
          assetFileNames: ({ names }) => (names.some(name => name.endsWith('.css'))
            ? '[name].[hash][extname]'
            : '_astro/[name].[hash][extname]'),
        },
      },
    },
  },
});
