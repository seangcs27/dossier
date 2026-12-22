// The talent the Talent section shows beside the active ones (21 December 2026, the owner's ask:
// "get the past graduated members too, then showcase holoAN and UNIT B"), recorded by hand.
//
// LEFT: when each talent the official site lists as "[Alum]" or "[Affiliate]" left active duty,
// and her debut and birthday, from hololive.wiki's infobox of her ('Graduation Date', in JST as
// that wiki keeps it). An affiliate graduated and then stayed on as an affiliate: the official
// site lists her so. The build reads everything else (outfits, quote, links, group) from her
// official page, as it does for the active talent.
//
// UNLISTED: three who left and whom the official site no longer lists, with their debut outfit
// from hololive.wiki (its "Full Illustration 01", whole and on transparency; the infobox's
// "Portrait 01" is a bust; the owner approved the download on 21 December 2026). Rushia's file is
// 983px tall and Mel's 1080, so theirs are a little softer than the rest.
// Two left by contract termination ('how: terminated'), and the page says "left", not "graduated".
//
// MEKPARK: COVER's trainee project (mekpark.com), its two units in "Pre-Debut", each member's
// picture, birthday and colour as its page has them (`talent_img_unit_<a|b>_<n>.webp`, n in the
// order the page names them; the colours, in the order the page lays the pictures out, were
// matched to them by eye). The owner approved the download on 21 December 2026.
//
// A new graduate is a line in LEFT once the official site marks her "[Alum]" (the build warns of
// one it has no line for); a new mekPark member a line in MEKPARK.

/** @type {Record<string, { left: string, debut: string, birthday: string, affiliate?: true }>} */
export const LEFT = {
  'kiryu-coco': { left: '2021-07-01', debut: '2019-12-28', birthday: '06-17' },
  'tsukumo-sana': { left: '2022-07-31', debut: '2021-08-23', birthday: '06-10' },
  'minato-aqua': { left: '2024-08-28', debut: '2018-08-08', birthday: '12-01' },
  'watson-amelia': { left: '2024-09-30', debut: '2020-09-13', birthday: '01-06', affiliate: true },
  'ceres-fauna': { left: '2025-01-04', debut: '2021-08-23', birthday: '03-21' },
  'sakamata-chloe': { left: '2025-01-26', debut: '2021-11-29', birthday: '05-18', affiliate: true },
  'murasaki-shion': { left: '2025-04-26', debut: '2018-08-17', birthday: '12-08' },
  'nanashi-mumei': { left: '2025-04-28', debut: '2021-08-23', birthday: '08-04' },
  'gawr-gura': { left: '2025-04-30', debut: '2020-09-13', birthday: '06-20' },
  'hiodoshi-ao': { left: '2025-10-03', debut: '2023-09-09', birthday: '02-27' },
  'amane-kanata': { left: '2025-12-27', debut: '2019-12-27', birthday: '04-22' },
};

const WIKI = 'https://static.wikitide.net/hololivewiki';

/** Those the official site no longer lists, with the wiki's page and their main outfit. */
export const UNLISTED = [
  {
    slug: 'mano-aloe', name: 'Mano Aloe', jp: '魔乃アロエ', group: 'Gen 5', branch: 'hololive',
    left: '2020-08-31', debut: '2020-08-15', birthday: '10-28', how: 'graduated',
    wiki: 'https://hololive.wiki/wiki/Mano_Aloe',
    outfits: [{ no: 'wiki-full-01', url: `${WIKI}/a/a9/Mano_Aloe_-_Full_Illustration_01.png` }],
  },
  {
    slug: 'uruha-rushia', name: 'Uruha Rushia', jp: '潤羽るしあ', group: 'Gen 3', branch: 'hololive',
    left: '2022-02-24', debut: '2019-07-18', birthday: '01-22', how: 'terminated',
    wiki: 'https://hololive.wiki/wiki/Uruha_Rushia',
    outfits: [{ no: 'wiki-full-01', url: `${WIKI}/4/46/Uruha_Rushia_-_Full_Illustration_01.png` }],
  },
  {
    slug: 'yozora-mel', name: 'Yozora Mel', jp: '夜空メル', group: 'Gen 1', branch: 'hololive',
    left: '2024-01-16', debut: '2018-05-13', birthday: '10-31', how: 'terminated',
    wiki: 'https://hololive.wiki/wiki/Yozora_Mel',
    // every file of hers on the wiki is on a white ground: the build cuts the white away from the edges,
    // and from between her legs, which her boots close off (`seeds`: points as shares of the picture)
    outfits: [{ no: 'wiki-full-01-2', url: `${WIKI}/9/9f/Yozora_Mel_-_Full_Illustration_01-2.png`, key: 'white', seeds: [[0.47, 0.52], [0.49, 0.52], [0.5, 0.52], [0.51, 0.52], [0.53, 0.52], [0.47, 0.55], [0.49, 0.55], [0.5, 0.55], [0.51, 0.55], [0.53, 0.55], [0.47, 0.58], [0.49, 0.58], [0.5, 0.58], [0.51, 0.58], [0.53, 0.58], [0.47, 0.61], [0.49, 0.61], [0.5, 0.61], [0.51, 0.61], [0.53, 0.61], [0.47, 0.64], [0.49, 0.64], [0.5, 0.64], [0.51, 0.64], [0.53, 0.64], [0.5, 0.7], [0.5, 0.8], [0.5, 0.88]] }],
  },
];

const MEK = 'https://mekpark.com/pre-debut1/images/talents';

/** mekPark's units, each member with her picture's number on its site. */
export const MEKPARK = [
  {
    unit: 'UNIT B', note: 'Pre-Debut', start: '2026-05-22',
    youtube: 'https://www.youtube.com/@Unit_B_Pre_Debut', x: 'https://x.com/Unit_B_official',
    members: [
      { slug: 'yoinagi-neon', name: 'Yoinagi Neon', jp: '宵凪ネオン', birthday: '08-02', color: '#50BAF1', img: `${MEK}/talent_img_unit_b_1.webp` },
      { slug: 'reimei-mira', name: 'Reimei Mira', jp: '玲銘ミラ', birthday: '11-10', color: '#F3E064', img: `${MEK}/talent_img_unit_b_2.webp` },
      { slug: 'kiyosumi-lyra', name: 'Kiyosumi Lyra', jp: '清澄ライラ', birthday: '12-19', color: '#8871E2', img: `${MEK}/talent_img_unit_b_3.webp` },
    ],
  },
  {
    unit: 'ACHRORA', note: '',
    youtube: 'https://www.youtube.com/@ACHRORA_official', x: '',
    members: [
      { slug: 'sumishio-sayana', name: 'Sumishio Sayana', jp: '墨汐さやな', birthday: '10-15', color: '#CEA6ED', img: `${MEK}/talent_img_unit_a_1.webp` },
      { slug: 'rumigaki-rirara', name: 'Rumigaki Rirara', jp: '琉海垣りらら', birthday: '12-11', color: '#90C4F6', img: `${MEK}/talent_img_unit_a_2.webp` },
      { slug: 'yuikawa-hinami', name: 'Yuikawa Hinami', jp: '由比河ひなみ', birthday: '08-24', color: '#FFC2DA', img: `${MEK}/talent_img_unit_a_3.webp` },
    ],
  },
];

/** mekPark's own page, the profile link of every member. */
export const MEKPARK_SITE = 'https://mekpark.com/pre-debut1/en/';
