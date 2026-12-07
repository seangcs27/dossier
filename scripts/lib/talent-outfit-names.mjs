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
