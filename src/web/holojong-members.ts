// hololive Mahjong -Holojang-'s characters, recorded by hand on 1 December 2026: who is in the
// game from the official site (holo-jong.com), favourite gifts and what a character unlocks from
// the Gamerch wiki (gamerch.com/holo-jong/). The game's characters have no skills or numbers
// that change a match. A new character is one line in GROUPS. Nothing here reads the document.

// The eight sets of gifts, best first: [the game's name, English (ours)].
export const GIFTS = {
  idol: [['アイドル衣装', 'Idol outfit'], ['ライブTシャツ', 'Live T-shirt'], ['ジャージ', 'Tracksuit']],
  cosmetics: [['コスメボックス', 'Cosmetics box'], ['香水', 'Perfume'], ['リップ', 'Lipstick']],
  computer: [['高性能パソコン', 'High-end PC'], ['普通のパソコン', 'Ordinary PC'], ['ノートパソコン', 'Laptop']],
  penlight: [['ペンライト', 'Penlight'], ['応援うちわ', 'Cheering fan'], ['缶バッジ', 'Tin badge']],
  tea: [['ティーセット', 'Tea set'], ['カップ＆ソーサー', 'Cup and saucer'], ['ティースプーン', 'Teaspoon']],
  flowers: [['花のブーケ', 'Bouquet'], ['花束', 'Bunch of flowers'], ['一輪の花', 'Single flower']],
  sweets: [['パフェ', 'Parfait'], ['カップケーキ', 'Cupcake'], ['キャンディ', 'Candy']],
  jewellery: [['ティアラ', 'Tiara'], ['ペンダント', 'Pendant'], ['イヤリング', 'Earrings']],
} satisfies Record<string, [ja: string, en: string][]>;

export type Gift = keyof typeof GIFTS;

/** The affection a gift of each place in its set gives the character who likes it. */
export const AFFECTION = [15000, 3000, 600];

/** What every character unlocks, and when. */
export const UNLOCKS: [when: string, what: string][] = [
  ['On getting the character', 'Cut-in and stamp 1'],
  ['Star rank 1', 'Home voice'],
  ['Star rank 2', 'Stamp 2'],
  ['Star rank 3', 'Cut-in 2'],
];

/** `id` is the hololive Dreams roster's, which names the avatar in icons/holodori/avatars/. */
export type Member = [id: string, name: string, nameJa: string, gift: Gift];

// By group, as the official site groups them; Fubuki, also in GAMERS, is listed once.
export const GROUPS: [group: string, members: Member[]][] = [
  ['Gen 0', [
    ['chr-00001', 'Tokino Sora', 'ときのそら', 'idol'],
    ['chr-00002', 'Robocosan', 'ロボ子さん', 'cosmetics'],
    ['chr-00013', 'AZKi', 'AZKi', 'flowers'],
    ['chr-00015', 'Sakura Miko', 'さくらみこ', 'sweets'],
  ]],
  ['Gen 1', [
    ['chr-00004', 'Aki Rosenthal', 'アキ・ローゼンタール', 'computer'],
    ['chr-00005', 'Akai Haato', '赤井はあと', 'penlight'],
    ['chr-00006', 'Shirakami Fubuki', '白上フブキ', 'tea'],
    ['chr-00007', 'Natsuiro Matsuri', '夏色まつり', 'flowers'],
  ]],
  ['Gen 2', [
    ['chr-00010', 'Nakiri Ayame', '百鬼あやめ', 'idol'],
    ['chr-00011', 'Yuzuki Choco', '癒月ちょこ', 'cosmetics'],
    ['chr-00012', 'Oozora Subaru', '大空スバル', 'flowers'],
  ]],
  ['GAMERS', [
    ['chr-00014', 'Ookami Mio', '大神ミオ', 'tea'],
    ['chr-00016', 'Nekomata Okayu', '猫又おかゆ', 'idol'],
  ]],
  ['Gen 3', [
    ['chr-00019', 'Usada Pekora', '兎田ぺこら', 'jewellery'],
    ['chr-00021', 'Shiranui Flare', '不知火フレア', 'sweets'],
    ['chr-00022', 'Shirogane Noel', '白銀ノエル', 'penlight'],
    ['chr-00023', 'Houshou Marine', '宝鐘マリン', 'computer'],
  ]],
  ['Gen 4', [
    ['chr-00026', 'Tsunomaki Watame', '角巻わため', 'tea'],
    ['chr-00027', 'Tokoyami Towa', '常闇トワ', 'computer'],
    ['chr-00028', 'Himemori Luna', '姫森ルーナ', 'sweets'],
  ]],
  ['Gen 5', [
    ['chr-00030', 'Yukihana Lamy', '雪花ラミィ', 'jewellery'],
    ['chr-00031', 'Momosuzu Nene', '桃鈴ねね', 'sweets'],
    ['chr-00032', 'Shishiro Botan', '獅白ぼたん', 'computer'],
    ['chr-00034', 'Omaru Polka', '尾丸ポルカ', 'cosmetics'],
  ]],
  ['holoX', [
    ['chr-00035', 'La+ Darknesss', 'ラプラス・ダークネス', 'penlight'],
    ['chr-00036', 'Takane Lui', '鷹嶺ルイ', 'jewellery'],
    ['chr-00037', 'Hakui Koyori', '博衣こより', 'tea'],
    ['chr-00039', 'Kazama Iroha', '風真いろは', 'idol'],
  ]],
  ['ReGLOSS', [
    ['chr-06002', 'Otonose Kanade', '音乃瀬奏', 'flowers'],
    ['chr-06003', 'Ichijou Ririka', '一条莉々華', 'penlight'],
    ['chr-06004', 'Juufuutei Raden', '儒烏風亭らでん', 'jewellery'],
    ['chr-06005', 'Todoroki Hajime', '轟はじめ', 'sweets'],
  ]],
  ['FLOW GLOW', [
    ['outside-isaki-riona', 'Isaki Riona', '響咲リオナ', 'idol'],
    ['outside-koganei-niko', 'Koganei Niko', '虎金妃笑虎', 'jewellery'],
    ['outside-mizumiya-su', 'Mizumiya Su', '水宮枢', 'tea'],
    ['outside-rindo-chihaya', 'Rindo Chihaya', '輪堂千速', 'computer'],
    ['outside-kikirara-vivi', 'Kikirara Vivi', '綺々羅々ヴィヴィ', 'cosmetics'],
  ]],
];

/**
 * Affection, the other way a character unlocks things (added 2 December 2026, from Game8's,
 * HJNote's and Gamerch's guides, which agree; the game has no official page for it). Apart
 * from the star rank above: that is raised by drawing the character again, this by playing.
 */
export const AFFINITY_WAYS: [how: string, what: string][] = [
  ['A gift', 'Three times as much if she likes it (the gifts above). A daily limit, shared by every character'],
  ['A match with her', 'With her as your character or support. In single mode it is a fixed +20, for 5 matches a day'],
  ['Missions', 'The ones about her affection and about matches played with her'],
];

export const AFFINITY_UNLOCKS: [when: string, what: string][] = [
  ['Each of 5 levels', 'The next of her stories, in order, and new voices'],
  ['Missions on the way', 'Titles and accessories'],
  ['At the top, with the items it takes', 'Form a bond: a bond story and voice, and her exclusive stamp'],
];
