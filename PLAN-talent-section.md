# Plan: a Talent section under the Hololive tile

Written 8 December 2026, at the owner's ask of 7 December: should Talent (the sticker sheet,
`#/holodori/holomems`) and the Calendar (`#/holodori/calendar`) leave hololive Dreams and be a
section of their own beside hololive Dreams and Holojang, with official illustrations and every
outfit of each talent? Nothing here is built and no art has been downloaded: the research read
pages and asked for file sizes (HTTP HEAD) only. The mocks hotlink the official files.

## Answer in short

- **It is possible.** All 63 talents have an official page with full-body art of every outfit
  the site lists: **448 outfits**, 2000×2000 each, **94 MB** as served (median 119 KB).
  Baked as 1024px-tall WebP trimmed to the figure, about **31 MB** (median 68 KB, measured on 10
  through wsrv.nl).
- **The official site names no outfit.** The switcher is unlabelled thumbnails, in an order
  that is not the file numbers. Names would come from hololive.wiki where it has them (mostly
  for EN), or be numbers.
- **COVER's guidelines do not cover it.** They waive rights only for derivative works, and
  say: "We do not consider the use of our content as is" to be one
  (`hololivepro.com/en/terms/`). Reposting official art is outside them: not allowed, not
  forbidden, COVER keeps every right. The same position as hololive Dreams' key art today,
  which the owner accepted on 15 October 2026 after being told.
- **The roster is short of the official one.** The official site lists 7 active talents that
  are in neither the game nor `scripts/lib/holodori-outside.mjs` (below).

## 1. The official talent pages

Read on 8 December 2026: `https://hololive.hololivepro.com/en/talents/<slug>/`, one GET per page,
one HEAD per image (1,368 HEADs, none failed). Every one of the 63 has a page; none is missing.

**What each file is** (from the page's markup, `#talent_figure`, and the files' own sizes):

| File | Is | Size (px) | Note |
|---|---|---|---|
| `<Name>_list_thumb.png` | Bust on the talents list | 340×340 (+240 WordPress size) | On the list page; on her own page only by chance |
| `<Name>_megane_NN.png` | Switcher thumbnail (`alt="サムネイル画像"`, "thumbnail") | 100×107 | **A magnifier glyph is baked into the corner**: not usable as a clean swatch |
| `<Name>_pr-img_NN.webp` (or `.png`) | Full-body outfit (`alt="全身画像"`, "full-body") | 2000×2000, figure on transparency | **This is the outfit art**, one per switcher thumbnail |
| `bg_<Name>_01.png` (or `.webp`) | Background art behind the figure | 1000×~1556 (+4 WordPress sizes) | Two named otherwise: Haato's is `0005_赤井はあと.png`, Amelia's absent |

The brief had `megane` as the full-body art; it is the thumbnail. `pr-img` is the outfit.

**Counts and sizes for our 63** (HEAD `Content-Length`):

| Kind | Files | Total | Median |
|---|---|---|---|
| `list_thumb` (340px) | 63 | ~9.5 MB | ~150 KB (mean) |
| `megane` thumbnails | 442 | 8.0 MB | 18 KB |
| `pr-img` full-body outfits | 448 | 94.0 MB | 119 KB |
| `bg_` background (1000px) | 62 | 30.6 MB | — |
| `bg_` WordPress sizes | 245 | 89.3 MB | — |
| **All** | **1,260** | **~231 MB** | |

What a section would bake: `pr-img` (as 1024px WebP, ~31 MB) and perhaps `list_thumb` (~2 MB as
WebP). `megane` is useless (the glyph), so swatches would be cut from `pr-img`. `bg_` is optional.

**Outfits per talent** (`pr-img` on the page, in the switcher's order):

| Outfits | Talents |
|---|---|
| 1 (no switcher) | Tokino Sora, Nekomata Okayu, Achichi Mela, Sorashina Sopia, Suzuna Tsuzuri, Hyakuto Kyoko |
| 3–5 | Kaela 3; Rindo Chihaya, Isaki Riona, Koganei Niko, Mizumiya Su, Kikirara Vivi 4; AZKi, Anya, Fuwawa, Mococo, Kanade, Ririka 5 |
| 6–9 | Kronii 6, Zeta 6, Kobo 6, Shiori 6, Nerissa 6, Raden 6, Hajime 6; most of JP Gen 2–holoX, ID Gen 1, IRyS, Baelz, Bijou… |
| 10–13 | Roboco 10, Haato 10, Fubuki 10, Ayame 10, Korone 10, Noel 10, Luna 10, Matsuri 11, Pekora 11, Marine 11, Watame 11, Kiara 11, Miko 12, Ina 12, Calliope 13 |

Quirks to know before building:
- **Tokino Sora and Nekomata Okayu show one outfit** on the official site, though both have
  many (hololive.wiki lists 14 3D models for Sora). The official page is the limit of this source.
- **The switcher's order is not the file order**: Kronii's is 01, 02, 06, 05, 04, 03 (newest
  after the first two). Keep the page's order, not the numbers.
- **Numbers have gaps**: Baelz has 01–07 and 09, no 08.
- **DEV_IS and ReGLOSS use `01_a` / `01_b`**: two looks of the first outfit (Rindo Chihaya:
  01_a, 01_b, 02, 03). Treat them as two entries of one outfit.
- **Kronii's 01 is in `2023/10/`, the rest in `2020/07/`**: an outfit file is replaced in place
  under a new upload month, so the address is read from the page each build, not built from the name.

## 2. hololive.wiki compared

Read by its API (`action=query`, revisions and imageinfo; 4 requests) on 8 December 2026: the
"Costumes" tab of each talent's Image Gallery.

| | Official site | hololive.wiki |
|---|---|---|
| Full-body outfit files, our 63 | 448 | 235 (`<Name> - Full Illustration NN.png`) |
| Coverage | Every talent, every outfit the page lists | Uneven: Gen 0–2 and Myth well; holoX, Advent, ReGLOSS, FLOW GLOW, ASOBI one each; AZKi and Vivi none |
| Size | 2000×2000 | Median 860px wide, cropped to the figure (Kronii 02: 860×1238, 831 KB) |
| Outfit names | None | **Yes for EN** ("Kimono", "Casual", "Military", "Sheriff", "Office Lady v1"); **ordinals for JP** ("Sixth full body", "New Year full body") |
| Artist | None | Illustrator credited in the caption ("by WADARCO") |
| Other | — | 3D models, "Nonstop Story" game art, transparent re-cuts, illustrator artwork |
| Origin of the files | COVER | **Copies of the official site's** (file page: "Source: https://hololive.hololivepro.com/en/talents/ouro-kronii/"), no licence stated |

So the wiki is not an independent source of art: it is the official files, smaller and
cropped, minus whatever nobody uploaded. **Its value is the names and the illustrator**,
which could be recorded by hand beside the official files where it has them (as
`holodori-outside.mjs` records profiles from it today). Matching a wiki file to an official
outfit has to be by eye: the numbering does not line up (wiki Kronii has 4, official 6).

## 3. The licence question

COVER's Derivative Works Guidelines (`https://hololivepro.com/en/terms/`, read 8 December 2026):
- They waive COVER's rights for **derivative works**: "creative works based on our content and
  created through fans' own ideas and creativity", non-commercial, not posing as official.
- They exclude using content **as is**: "We do not consider the use of our content as is" a
  derivative work, and such use "does not fall within the scope of these guidelines".
- COVER does not answer individual questions on them.

**Answer:** showing the official full-body art on a fan site is use as is. The guidelines
neither allow nor forbid it; it is plain copyright, COVER's. The site already does this for
hololive Dreams' key art and the YouTube avatars, by the owner's choice. What keeps it in the
spirit of the guidelines: no money, a clear "fan-made, not affiliated" line (the footer has
one), credit and a link to each official page, and nothing that could pass for official.

## 4. The directions

Mocked as static HTML in hololive Dreams' world (sky `#18c9f0`, sun `#ffc93c`, ink `#3d4180`,
dotted paper, Poppins), with the official art hotlinked, Ouro Kronii as the talent page.
Screenshots at 1440×900: `docs/talent-mocks/` (git-ignored) in this worktree, and a copy in the
session notes folder.

### A · Line-up (the bold one)
- **Grid** (`a-grid.png`): each generation is a group shot, every talent standing whole in her
  main outfit on a sun-yellow stage floor, overlapping a little, a white name sticker at her
  feet in her colour, an outfit count on her shoulder, a sun tag when her birthday is near.
- **Talent page** (`a-page.png`): a sky stage the window wide; the outfit at full height on
  the right; on the left a paper card (name, Japanese name, quote, birthday and debut with the
  days to them, fan name, colours, links out, and a link to her hololive Dreams page); along the
  stage's floor the outfit switcher, numbered stickers, "3 / 6".
- Cost: 448 full-body files are the grid's own pictures, so the grid page loads one per talent
  (63 × ~70 KB baked = ~4.4 MB, lazy).

### B · Sticker sheet, kept
- **Grid** (`b-grid.png`): today's sheet, generation blocks with the dashed die-cut line and
  a tab, but each sticker is the official round list portrait, with an outfit count on its
  corner; talent the game lacks get a dashed ring.
- **Talent page** (`b-page.png`): the official layout's shape: a rail of round outfit
  swatches down the left, the outfit on her official background art in the middle, profile and
  a month calendar with her day marked on the right.
- Cost: the smallest; the grid needs only `list_thumb` (63 × ~30 KB baked).

### C · Wardrobe
- **Grid** (`c-grid.png`): compact cards in debut order, her main outfit cropped to the face
  on her colour, a row of outfit swatches and the count.
- **Talent page** (`c-page.png`): every outfit standing side by side at one height, the one
  picked large and in front, the rest faded behind; arrows step through; profile chips above.
- Cost: the talent page loads all her outfits at once (Calliope: 13 × ~70 KB).

## 5. What moving Talent and the Calendar changes

**Routes.** Proposal: under the Hololive tile's own address.

| Today | Proposed | Astro page |
|---|---|---|
| `#/holodori/holomems` | `#/hololive/talent` | `site/src/pages/hololive/talent.astro` |
| — | `#/hololive/talent/<slug>` (official slug: `ouro-kronii`) | `site/src/pages/hololive/talent/[slug].astro`, 63 pages |
| `#/holodori/calendar` | `#/hololive/calendar` | `site/src/pages/hololive/calendar.astro` |

The official slug is the one id all 63 share (the game's are `chr-00001…`, the others
`outside-<slug>`). The old two routes stay as aliases in `router.ts` and `ported-routes.json`
so links and bookmarks still land.

**Files that change** (from a grep of the two routes, 8 December 2026):

| File | Change |
|---|---|
| `src/web/router.ts` | Three new routes, two old ones kept as aliases |
| `site/src/ported-routes.json` | The same, plus `#/hololive/talent/` for the per-talent pages |
| `src/web/shell.ts` `GAMES` | `holodori.roster` stops being the sheet; a Talent section gets its own links (Talent, Calendar); `gameOf` keeps the new pages on the Hololive tile; the sister pill (hololive Dreams ↔ Holojang) needs a third place or becomes a pair of links |
| `src/web/index.html` | `#nav-calendar` (the topbar's calendar icon and its drop-down menu) moves to the Talent section's links |
| `src/web/render/holodori-home-html.ts` | Its Talent and Calendar tiles link to the new section |
| `src/web/render/hololive-html.ts` | The Hololive page grows a third way in (Talent), beside its two halves |
| `src/web/render/holodori-holomem-html.ts` | Its "Return" crumb points at the sheet; decide whether a holomem's Dreams page links to her Talent page and back |
| `scripts/route-inventory.mjs`, `scripts/shots.mjs` | New routes; `npm run routes` count goes up by 65 |
| `scripts/build-holodori-index.mjs` or a new `build-talent-index.mjs` | Read the 63 official pages, record the outfits (page order), bake `pr-img` |
| `src/web/footer.ts` | The section's sources: hololive official site, hololive.wiki |
| CLAUDE.md | The section, its routes, its source |

## 6. Decisions (the owner, 8 December 2026)

1. **Direction: A + C.** A's line-up is the grid (`#/hololive/talent`); C's wardrobe is the
   talent page (`#/hololive/talent/<slug>`). B is dropped, so `list_thumb` is not needed.
2. **Download approved**: every talent's full-body outfit files (`pr-img`). With the 7 below,
   **469 files, ~98 MB fetched, ~33 MB baked** as 1024px WebP. `megane`, `list_thumb` and `bg_`
   are not fetched.
3. **Outfit names from hololive.wiki**, recorded by hand. Where the wiki has a real name
   ("Kimono", "Sheriff") the page shows it; where it has an ordinal ("Sixth full body") or no
   file for that outfit, the page shows the number ("Outfit 06"). Matched by eye, since the two
   numberings do not line up.
4. **Talent leaves hololive Dreams.** The new section is the only Talent page and the
   Calendar moves with it. hololive Dreams keeps a link named **"Member"** in its place.
   Assumption, to confirm: "Member" is hololive Dreams' own roster of the members the game has
   (its 54, with their ★3/★5 cards, today's sheet), at `#/holodori/holomems`; it no longer
   lists the talent the game lacks.
5. **The 7 missing talents are added** (Justice 4, holoAN 3): to the section's roster, the
   calendar, and `holodori-outside.mjs` with `holodori-channels.mjs` and a run of
   `bake-holodori-avatars.mjs` for their faces. Their profiles (birthday, debut, fan name)
   are recorded from hololive.wiki as the 9 already there were.

**Built 8 December 2026** (see "The Talent section" in CLAUDE.md). What differs from the above:

- **Baked size: 39 MB**, not ~33 (469 files, 70 talents).
- **holoAN are not on the calendar.** They are announcers (staff), and no birthday is
  published for any of the three, so they are in the line-up and have a page, with no birthday
  or debut, and are not added to `holodori-outside.mjs`. Their debuts, from news, if a later
  pass wants them: Izuki Michiru 15 October 2025 (kai-you.net/article/93620), Hanazono Sayaka
  10 November 2025 (kai-you.net/article/93834), Kazeshiro Yuki 30 December 2025
  (dengekionline.com/article/202512/62229).
- **The old calendar address still serves**: `#/holodori/calendar` is a second Astro page of
  the same view, since an Astro redirect page wrote its address without the site's base.
- **Low confidence names**: Nerissa 05 "Pajama"; Mococo 03 "New Year" taken from Fuwawa's.

## Found on the way

- **The roster is short of the official site.** Active there and in neither the game's 54 nor
  `holodori-outside.mjs`: hololive English -Justice- (Elizabeth Rose Bloodflame, Gigi Murin,
  Cecilia Immergreen, Raora Panthera) and holoAN (Izuki Michiru, Hanazono Sayaka, Kazeshiro
  Yuki; debut dates not checked). The file's comment says every talent the game lacks has
  graduated or is Holostars/UPROAR!!: Justice contradicts it. Also listed: Sakamata Chloe and
  Watson Amelia as "[Affiliate]". Each official page has the same art as the 63 (Justice 4–5
  outfits each; holoAN 1).
- **Hakos Baelz's switcher skips `08`.** No action; noted so a build that expects 01–NN does not fail.
