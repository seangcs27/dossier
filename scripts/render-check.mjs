// Runs every module under src/web/render/ in plain Node, where there is no window, no
// document and no navigator: a module that touches one when it is imported, or when it draws,
// fails here. That is the rule for a pure renderer (the Astro plan, Phase 2), and it is what
// lets the pages built at build time (site/) import them. Each draws twice, from a fixed
// clock, and the two have to match.
//
// A renderer's calls are listed in CHECKS below, so a new module has to say how it is drawn:
// a module with no entry fails.
import { build } from 'esbuild';
import { mkdir, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const NOW = Date.UTC(2026, 9, 23, 12);
const GENERATED = 'src/shared/generated';
const OUT = 'dist/render-check';

const json = async file => JSON.parse(await readFile(path.join(GENERATED, file), 'utf8'));
const [songs, cards, songRewards, characters] = await Promise.all([
  json('holodori/songs.json'), json('holodori/cards.json'), json('holodori/song-rewards.json'), json('holodori/characters.json'),
]);
const holomemVoices = await json(`holodori/holomem-details/${characters[0].id}.json`);
const five = cards.find(card => card.rarity === 5);
const three = cards.find(card => card.rarity === 3);
const [fiveDetail, threeDetail] = await Promise.all([five, three].map(card => json(`holodori/card-details/${card.id}.json`)));
const talents = await json('talent/talents.json');

// module -> [export, ...arguments] for each way it is drawn. An empty list is a module with
// nothing to draw (it is only imported).
const CHECKS = {
  'clock-text': [],
  'holodori-dates': [],
  'events-clock': [],
  'events-html': [
    ['eventsPageHtml', 'list', NOW, { month: undefined, pools: false }],
    ['eventsPageHtml', 'pools', NOW, { month: undefined, pools: false }],
    ['eventsPageHtml', 'calendar', NOW, { month: undefined, pools: false }],
    ['eventsPageHtml', 'calendar', NOW, { month: undefined, pools: true }],
  ],
  'holodori-format': [],
  'holodori-clip-html': [['clipButtonHtml', songs.find(s => s.mv)]],
  'holodori-songs-html': [
    ['songTileHtml', songs[0]], ['songBackHtml', songs[0].id], ['songRewardsHtml', songRewards], ['songRewardsHtml', songRewards, true],
  ],
  'holodori-cards-html': [['cardTileHtml', cards[0]], ['skillHtml', '[highlight]5%[/highlight] of [attribute=cute]Cute[/attribute]']],
  'holodori-gachas-html': [['gachasPageHtml', NOW]],
  'holodori-home-html': [['homeHtml', NOW]],
  'holojong-html': [['holojongPageHtml'], ['tileHtml', '0p']],
  'hololive-html': [['hololiveHtml'], ['holojongHtml'], ['holojongCharacterHtml', 'chr-00001'], ['holojongCharacterHtml', 'nobody']],
  'holodori-calendar-html': [
    ['monthGridHtml', 2026, 10, NOW, 'page'], ['monthGridHtml', 2026, 10, NOW, 'menu'],
    ['monthListHtml', 2026, 10, NOW], ['calendarMenuHtml', NOW], ['calendarMenuHtml', NOW, 2027, 8],
    ['monthPickerHtml', 2026, 10, NOW, 'page'],
  ],
  'holodori-holomem-html': [
    ['profileHtml', characters[0], NOW], ['holomemSongsHtml', characters[0]], ['stickersHtml', characters[0]],
  ],
  'endfield-detail-html': [
    ['endfieldDetailHtml', 'chr_0032_lizhiyan'], ['endfieldDetailHtml', 'chr_0002_endminm'],
    ['endfieldDetailHtml', 'chr_0003_endminf'], ['endfieldDetailHtml', 'nobody'],
  ],
  'talent-html': [
    ['talentLineupHtml', talents, NOW], ['talentPageHtml', 'ouro-kronii', NOW], ['talentPageHtml', 'izuki-michiru', NOW],
    ['talentPageHtml', 'nobody', NOW],
  ],
  'holodori-card-html': [
    ['headHtml', five, fiveDetail], ['bodyHtml', fiveDetail, false, 1, 5], ['voicesHtml', five, fiveDetail, 0],
    ['holomemVoicesHtml', characters[0], holomemVoices],
  ],
  'holodori-card-page-html': [
    ['cardPageHtml', five.id, NOW, fiveDetail], ['cardPageHtml', five.id, NOW],
    ['cardPageHtml', three.id, NOW, threeDetail], ['cardPageHtml', 'nobody', NOW],
  ],
};

// Node has a navigator of its own; a page does not read it at import, and nor may a renderer.
delete globalThis.navigator;

const modules = (await readdir('src/web/render')).filter(file => file.endsWith('.ts')).map(file => file.replace(/\.ts$/, ''));
await mkdir(OUT, { recursive: true });
await build({
  entryPoints: modules.map(name => `src/web/render/${name}.ts`),
  bundle: true,
  format: 'esm',
  platform: 'node',
  outdir: OUT,
  outExtension: { '.js': '.mjs' },
  loader: { '.json': 'json' },
  logLevel: 'silent',
});

const failures = [];
let drawn = 0;
for (const name of modules) {
  if (!(name in CHECKS)) {
    failures.push(`${name}: no entry in CHECKS`);
    continue;
  }
  let module;
  try {
    module = await import(pathToFileURL(path.resolve(OUT, `${name}.mjs`)).href);
  } catch (err) {
    failures.push(`${name}: import failed: ${err.message}`);
    continue;
  }
  for (const [fn, ...args] of CHECKS[name]) {
    try {
      const first = module[fn](...args);
      const again = module[fn](...args);
      if (typeof first !== 'string') throw new Error(`returned ${typeof first}`);
      if (first !== again) throw new Error('two draws differ');
      const slip = /undefined|NaN|\[object /.exec(first);
      if (slip) throw new Error(`has "${slip[0]}" in it: …${first.slice(Math.max(0, slip.index - 40), slip.index + 40).replace(/\s+/g, ' ')}…`);
      drawn++;
    } catch (err) {
      failures.push(`${name}.${fn}: ${err.message}`);
    }
  }
}

console.log(`${modules.length} render modules, ${drawn} draws`);
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
}
