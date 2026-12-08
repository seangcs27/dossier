// The names of the Talent section's outfits, recorded by hand from hololive.wiki (8 December
// 2026, the owner's pick). The official site names no outfit; its files are numbered
// (`<Name>_pr-img_NN.webp`), and the wiki's "Full Illustration NN" files are numbered otherwise,
// so each name was matched by eye, the wiki's picture beside every official one. Keyed by the
// official page's slug, then the file's number. 01 is the debut outfit, "Main" as the wiki has it;
// an outfit with no line here shows its number ("Outfit 06"). The wiki has real names mostly for
// EN and New Year outfits, ordinals ("Sixth full body") for the rest, which are not taken.
// Nerissa's 05 (Pajama) is the least sure match. A new name is one entry here.

export const MAIN = 'Main';

export const OUTFIT_NAMES = {
  'hoshimachi-suisei': { '03': 'New Year' },
  'aki-rosenthal': { '04': 'New Year' },
  'akai-haato': { '04': 'New Year' },
  'shirakami-fubuki': { '04': 'New Year', '05': 'FubukiTEK' },
  'natsuiro-matsuri': { '03': 'Sleepwear', '04': 'New Year', '05': 'MiNE GIRL', '06': 'Gamer', '07': 'Kaoga E' },
  'nakiri-ayame': { '04': 'New Year' },
  'yuzuki-choco': { '04': 'New Year' },
  'oozora-subaru': { '04': 'New Year' },
  'ookami-mio': { '04': 'New Year' },
  'inugami-korone': { '04': 'New Year' },
  // Her page numbers its one outfit 02, so the rule for 01 misses it.
  'nekomata-okayu': { '02': MAIN },
  'usada-pekora': { '03': 'New Year' },
  'shirogane-noel': { '03': 'New Year' },
  'houshou-marine': { '03': 'New Year', '05': 'Swimsuit' },
  'tsunomaki-watame': { '03': 'New Year' },
  'tokoyami-towa': { '03': 'New Year' },
  'himemori-luna': { '03': 'New Year' },
  'yukihana-lamy': { '03': 'New Year' },
  'omaru-polka': { '03': 'New Year' },
  'vestia-zeta': { '03': 'Kimono', '04': 'Batik' },
  'mori-calliope': { '03': 'Casual', '05': 'New Year', '06': 'Sleepwear', '07': 'Sheriff' },
  'takanashi-kiara': { '05': 'New Year' },
  'ninomae-inanis': { '05': 'New Year Kimono', '06': 'Gamer', '07': 'Maid' },
  'irys': { '03': 'Kimono', '04': 'Casual', '05': 'Gamer' },
  'ouro-kronii': { '03': 'Kimono', '04': 'Casual', '05': 'Military' },
  'hakos-baelz': { '03': 'Kimono', '04': 'Casual', '05': 'Military' },
  'shiori-novella': { '03': 'New Year' },
  'koseki-bijou': { '03': 'New Year' },
  'nerissa-ravencroft': { '03': 'New Year', '04': 'Office Lady', '05': 'Pajama' },
  'fuwawa-abyssgard': { '03': 'New Year' },
  'mococo-abyssgard': { '03': 'New Year' },
};

// Outfits the official site no longer shows, from hololive.wiki's files (9 December 2026, the
// owner's approval of the download). Checked that day against every official page: only Sora's
// and Okayu's pages had dropped one, each down to her current outfit alone. Only a picture on
// transparency is taken; the wiki's others on a white ground (Sora's 05, Okayu's New Year 02)
// would stand on the rack as a white box, and Okayu's 01 is an older drawing of the outfit the
// site has. They come after the official ones, keyed by the official page's slug; `no` names
// the baked file. Neither has a wiki name: Sora's file is on no page, Okayu's is "Fourth full body".
export const WIKI_OUTFITS = {
  'tokino-sora': [{ no: 'wiki-04-1', url: 'https://static.wikitide.net/hololivewiki/7/7a/Tokino_Sora_-_Full_Illustration_04-1.png' }],
  'nekomata-okayu': [{ no: 'wiki-04', url: 'https://static.wikitide.net/hololivewiki/9/9d/Nekomata_Okayu_-_Full_Illustration_04.png' }],
};
