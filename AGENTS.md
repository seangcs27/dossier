# AGENTS.md

This file provides guidance to coding agents (OpenCode, Claude Code and others) working in this repository. `CLAUDE.md` imports it, so the two never drift.

## Project Overview

**Dossier** is an Arknights operator lookup tool with two targets built from a shared codebase:

1. **Browser extension** (Firefox/Chrome, Manifest V3) — operator lookup in a popup
2. **Web SPA** — operator search and detail view, plus the Global event schedule,
   deployable to GitHub Pages. It also carries four more games: **Arknights: Endfield**, as
   a roster and a first dossier page (see "Endfield" below), **Path to Nowhere**, as a
   roster with search and filters and a dossier per Sinner, **Hololive**, one sidebar tile
   holding a page of its own (`#/hololive`, Shiori Novella's holo print), a **Talent** section
   of every active hololive talent and her outfits, with the calendar of their days (see "The
   Talent section"), **hololive Dreams**, as a front page, its songs, its cards, its gachas and a
   page per holomem, and **Holojang** (hololive Mahjong -Holojang-), its characters, a page each
   and a beginner's guide, and **Fate/Grand Order**, as a roster
   with a summoning circle for its classes, search and filters, and no dossier yet (see "The
   other games' rosters"); the extension is Arknights alone.

Everything is resolved **at build time**: the operator index, one full detail payload per
operator, every attack range, and the branch icons are all baked into the bundle. At
runtime both targets read same-origin static files and nothing else — there is no API behind
them, so an operator the last build didn't know about waits for the next rebuild.

`TODO.md` is the running backlog — read it before starting feature work; it records what's
blocking each item so you don't re-investigate.

## Build & Development Commands

```bash
npm install          # Install dependencies

npm run dev          # Watch mode — extension only
npm run dev:web      # Watch mode — web SPA only

npm run build        # Production build — both targets
npm run build:ext    # Production build — extension only  → dist/ext/
npm run build:web    # Production build — web SPA only   → dist/web/
npm run build:site   # The Astro site (site/), one page so far (see "The Astro site")  → dist/astro/
npm run dev:site     # Its dev server, http://localhost:4321/dossier/
npm run serve [-- <folder>]  # Serves a build (dist/astro by default) on 4173, or the next free port
                     # while 4173 is held by another checkout's or worktree's server

npm run build:index  # Regenerate everything under src/shared/generated/ (runs automatically
                     # via prebuild:*/predev:* hooks — rarely needed by hand)

npm run design       # build:web, then regenerate design/components/*.html previews

npm run routes       # Every route the web target answers (1040), checked against router.ts → dist/routes.txt
npm run render-check # Every module in src/web/render/ in plain Node, twice from a fixed clock
npm run l2d-check -- <site-url> [ids]  # Each PtN animated picture's recording against its still
npm run ak-l2d-check -- <site-url> [ids]  # Each Arknights Live2D and sprite on its page: plays, fits, switch, viewer, phone
npm run shots -- capture dist/web .shots/<set>   # Screenshots at 3 widths, and the smoke run
npm run shots -- compare .shots/<a> .shots/<b>   # Pixel diff of two sets; changed ones to <b>/diff/

npm run clean        # Remove ./dist/
```

`build:index` is eight scripts: `build:index:operators` (the index, the per-operator detail
payloads, the branch icons), `build:index:ranges` (`ranges.json`), `build:index:events`
(`events.json` and the event banners), `build:index:endfield` (the Endfield roster, its
portraits, splash art and glyphs, and a payload per operator), and `build:index:ptn`,
`build:index:holodori` and `build:index:fgo` (a roster each, and its card art), and
`build:index:talent` (the Talent section's roster and outfit art, after `build:index:holodori`,
whose roster it joins). All run under `node --no-network-family-autoselection`.

**Building behind an HTTP proxy** (sandboxes, some corporate networks): the build scripts
fetch with Node's built-in `fetch`, which — unlike `curl` and `git` — **ignores
`HTTPS_PROXY`**. The requests bypass the proxy and come back as an opaque `wiki 403` /
`tree 403` rather than a connection error, which reads like the upstream rejecting you.
Run it as:

```bash
NODE_USE_ENV_PROXY=1 npm run build:index
```

Deliberately not baked into the npm scripts: GitHub Actions has no proxy, where the plain
fetch is correct and the flag would only add an experimental-warning banner to every build.

**Loading the extension:**
- **Firefox**: `about:debugging` → "Load Temporary Add-on" → select `dist/ext/manifest.json`
- **Chrome**: `chrome://extensions` → Developer mode ON → "Load unpacked" → select `dist/ext/`

**Running the web SPA:** Open `dist/web/index.html` in a browser. Detail pages read
`operator-details/<id>.json` relative to the page, so `file://` works.

**Deploying the web site:** Push to `master` on GitHub — `.github/workflows/deploy-pages.yml`
builds the Astro site (`dist/astro/`, see "The Astro site") and publishes it to GitHub Pages at
https://seangcs27.github.io/dossier/. The webpack SPA has not been deployed since 3 November 2026.
A cron every 6 hours (02:30, 08:30, 14:30 and 20:30 UTC; 31 October 2026) rebuilds so newly released operators appear without a manual push;
it was weekly until 20 October 2026, when hololive Dreams' ★5 previews, up for about a day
before their gacha, made the owner pick daily over the Chinese wiki's 567s; on 31 October the owner made it 6-hourly, the first run of the four half an hour after a gacha opens at 11:00 in Japan.
Requires repo Settings → Pages → Source = "GitHub Actions" (one-time).

## Repository Layout

```
scripts/
  build-operator-index.mjs   ← operators.json + operator-details/ + branch-icons/ + portraits/
  build-range-index.mjs      ← ranges.json
  build-event-index.mjs      ← events.json + event-banners/
  build-endfield-index.mjs   ← endfield/operators.json + portraits/, splash/, icons/, operator-details/
  build-ptn-index.mjs        ← ptn/sinners.json + ptn/figures/ + ptn/sinner-details/
  build-holodori-index.mjs   ← holodori/characters.json + figures/ + stickers/ + icons/ + songs.json +
                               jackets/ + song-rewards.json + cards.json + card-art/ + card-full/ +
                               card-details/ + holomem-details/ + gachas.json + upcoming.json +
                               announcements.json
  lib/holodori-gachas.mjs    ← hololive Dreams' gacha banners: names, dates and featured cards,
                               recorded by hand from holodori.best, one entry a banner
  lib/holodori-news.mjs      ← hololive Dreams' announcements, from hololive Dreams Lab's Game updates
                               page and Steam's news for the game: a headline, its day and the
                               official post's link each
  lib/holodori-outside.mjs   ← the hololive talent the game lacks (FLOW GLOW, ASOBI★MAWARI-TAI!), recorded
                               by hand from hololive.wiki; the build writes holodori/outside.json
  lib/holodori-channels.mjs  ← each hololive talent's YouTube channel (63), recorded by hand from hololive.wiki
  bake-holodori-avatars.mjs  ← each one's avatar into icons/holodori/avatars/<id>.webp, run by hand
  lib/holodori-clips.mjs     ← where each song's clip plays in its music video where the game's window is
                               not right for it, and the videos of two songs the dump has none for,
                               recorded by hand from YouTube
  backup-holodori-media.mjs  ← hololive Dreams' audio, video and full card art onto the media-backup release, run monthly
  backup-art.mjs             ← Arknights', Path to Nowhere's and hololive Dreams' remote art onto the source-art-backup release, run monthly
  backup-wiki-videos.mjs     ← the wiki videos the Arknights and PtN pages play onto two releases (arknights-video-backup,
                               ptn-video-backup), run monthly
  lib/release-backup.mjs     ← the backups' fetch, restore and upload
  measure-l2d-fit.mjs        ← where each Live2D recording's figure sits on its still, into lib/l2d-fit.json, run by hand
  build-fgo-index.mjs        ← fgo/servants.json + fgo/figures/
  build-talent-index.mjs     ← talent/talents.json + talent/outfits/
  lib/talent-outfit-names.mjs  ← hololive.wiki's names for the official outfits, matched by eye, and the two
                               outfits taken from the wiki (WIKI_OUTFITS), recorded by hand
  lib/mode-order.mjs         ← where each mode-only operator sorts, recorded by hand
  lib/wiki-text.mjs          ← reads an arknights.wiki.gg operator page: templates, wiki markup to the game's
  lib/endfield-page.mjs      ← reads an endfield.wiki.gg operator page into its payload
  lib/endfield-thumb.mjs     ← finds an operator's bust on their splash art, for the filmstrip's frame
  lib/endfield-frames.json   ← where each operator's filmstrip frame is cut from their splash, set by hand
  lib/ptn-page.mjs           ← reads a pathtonowhere.wiki.gg Sinner page into its payload
  lib/ptn-record.mjs         ← when each Sinner was released, and the files of five the wiki has
                               no page for: recorded by hand from S1N, one line a release
  lib/ptn-attire-videos.mjs  ← each attire's showcase video on the game's YouTube channel, recorded
                               by hand, one line an attire
  lib/ptn-bili.mjs           ← reads the game's Chinese wiki: every Sinner's Chinese name, tags and
                               flags, the CN-only Sinners and their pages, a picture's address
  lib/ptn-bili-page.mjs      ← that wiki's {{禁闭者图鉴}} page into the same payload as ptn-page.mjs
  lib/ptn-bili-snapshot.json ← what that wiki last gave whole: its roster, 160 pages' text, the crimebrands' and their terms', for a
                               build it will not answer (tracked; a local build rewrites it)
  lib/ptn-ranges.mjs         ← the shape of every skill range the Chinese wiki draws, recorded by hand
  lib/ptn-cn-english.mjs/.json ← the CN-only Sinners' skills and the rest in English, translated by hand
  lib/ptn-font.mjs           ← cuts Noto Sans SC to the characters PtN's placards set, into src/web/fonts/noto-sans-sc/
  lib/fetch.mjs              ← timedFetch / fetchJson / wikiApi, shared by the three roster scripts
  lib/bake-images.mjs        ← bakeImages: card art fetched once, re-encoded to WebP and kept
  collab-logos/<slug>.svg|png  ← the four collabs' own logos, from Wikimedia Commons (tracked)
  build-design-previews.mjs  ← design/components/*.html (inlines the real compiled CSS)
  route-inventory.mjs        ← every route the web target answers, from the generated data, checked against router.ts
  render-check.mjs           ← runs every module in src/web/render/ in plain Node (see "The Astro site")
  l2d-check.mjs              ← each PtN animated picture's recording laid over its still: place, size, the switch
  ak-l2d-check.mjs           ← each Arknights Live2D piece on its page, desktop and phone
  lib/shot-fit.mjs           ← what the two share: the browser, and reading a shot
  shots.mjs                  ← screenshots of 21 pages at 3 widths, the smoke run, and the diff of two sets

design/            ← Claude Design mirror; components/ and manifest.json are generated
                     (gitignored), source/ holds the icon artwork
icons/             ← extension + favicon PNGs; 7 Wiš'adel variants per size (-1 to -7, the
                     logo's rotation), and the plain avatar with no suffix, which the
                     extension and the fallback markup use
  games/<game>.webp  ← the sidebar's five game emblems, white on transparency (tracked)
  ptn/<kind>-<name>.webp  ← Path to Nowhere's 25 rank, tendency and libram badges, 72px (tracked)
  holodori/type-<type>.webp  ← hololive Dreams' three card type icons, 64px, from Gamerch (tracked)
  holodori/avatars/<id>.webp  ← each hololive talent's YouTube avatar, 256px, the face the pages show (63, tracked)
  holodori/motif/<asset>.webp  ← each holomem's mascot as line art, 256px, from the game's asset catalog; no page loads it (tracked)
  holodori/mark/<asset>.webp  ← the emblem behind a reveal's line: that mascot's head, 384px, by scripts/bake-holodori-marks.mjs (tracked)
  holodori/star.webp  ← the game's rarity star, 72px, holodori.best's copy (tracked)
  holodori/cursor-04013.png  ← the Hololive page's cursor over Shiori's print: her emblem in her purple, 48px (tracked)
  holodori/cutout/card-<id>.webp  ← Shiori Novella's figure cut out of her card art, shown on the Hololive page until 14 December 2026 and unused since (4, 108 to 153 KB; baked by hand, scripts/lib/holodori-cutouts.py records the run; tracked)
docs/              ← local process docs (gitignored)
TODO.md            ← running backlog
site/              ← the Astro site (an npm workspace), the deployed web target since 3 November 2026
                     (PLAN-astro-hybrid.md); see "The Astro site"

src/
  shared/           ← shared by both targets
    api/
      hella-api.ts  ← static-first operator fetch + every image URL helper
    cache/
      operator-cache.ts  ← 1hr TTL in-memory cache; ranges served from the bundle
    generated/      ← ALL gitignored, rebuilt every build
      operators.json          ← slim grid index, bundled into both targets
      operator-details/<id>.json  ← 460 full Operator payloads, copied as static files
      ranges.json             ← every attack range in use (~57), bundled
      branch-icons/<sub>.png  ← self-hosted archetype glyphs, copied as static files
      portraits/<id>.webp     ← card art, re-encoded from PNG at build, copied as static files
      faction-logos/<id>.webp ← one badge per faction (45): the nation on the card back
                                (the team for the ones with no nation), the most specific
                                faction in the detail header; plus collab-<slug>.webp, the
                                four collab logos, which take the badge's place on both
      items.json              ← name/icon/rarity of the ~90 materials any payload prices, bundled
      item-icons/<iconId>.webp  ← those materials' icons at 96px, copied as static files
      elite-icons/<0-2>.webp    ← the game's elite badges, 40px, painted as CSS masks
      potential-icons/<1-6>.webp  ← the game's potential rank badges, 48px, full colour
      game-consts.json        ← keyword glossary + promotion LMD, from gamedata_const, bundled
      events.json             ← the Global schedule: ~27 events and ~34 headhunting pools, bundled into the web target
      event-banners/<stem>.webp  ← those events' banners at 960px, copied as static files
      endfield/operators.json    ← the Endfield roster (33), bundled into the web target
      endfield/portraits/<id>.webp  ← its card art, 180x360, copied as static files
      endfield/splash/<id>.webp     ← each operator's full illustration at 1024px, copied as static files
      endfield/frames/<id>.webp     ← each operator's filmstrip frame, 336x504, cut from the 2048px splash
      endfield/icons/<kind>-<name>.webp  ← 16 class, element and weapon glyphs, 64px
      endfield/operator-details/<id>.json  ← 33 payloads parsed from the wiki's pages; nothing reads them yet
      ptn/sinners.json           ← Path to Nowhere's roster (160, 11 of them CN only), bundled into the web target
      ptn/figures/mugshot/<id>.webp   ← each Sinner whole, as the wall stands them (160), up to 1100 tall
      ptn/figures/original/<id>.webp  ← the same of their original illustration (160); both copied as static files
      ptn/sinner-details/<id>.json  ← 160 dossier payloads parsed from the wiki's pages, with the Chinese wiki's text beside the English (`zh`), copied as static files
      holodori/characters.json   ← hololive Dreams' roster (54), bundled into the web target
      holodori/figures/<id>.webp ← each holomem's key art as a bust, 176x232 on transparency (54), copied as static files
      holodori/icons/<id>.webp   ← the game's round icon of each holomem, 128px (54), copied as static files
      holodori/stickers/<asset>.webp  ← each holomem's six membership stickers, 256px (318), copied as static files
      holodori/songs.json        ← its songs (215) with their four charts' levels and credits, bundled into the web target
      holodori/jackets/<id>.webp ← every song's jacket (215: 157 from the game's site, 58 from HolodoriDB's CDN), 240px
      holodori/song-rewards.json ← what songs give (4 groups: best rank, clears, max combo, full combo), the same for every song, bundled into the web target
      holodori/cards.json        ← its cards (192): name, holomem, rarity, type, outfit, bundled into the web target
      holodori/card-art/<id>.webp   ← each card's portrait, 256x512 (192), copied as static files
      holodori/card-full/<id>.webp  ← each card's illustration at 1024 wide (192), copied as static files
      holodori/card-hd/<id>.webp    ← the Hololive page's four cards of Shiori whole, 1820 wide, copied as static files
      holodori/card-details/<id>.json  ← 192 card payloads: stats by level, blooms, skills, voice lines, dialogues
      holodori/holomem-details/<id>.json  ← 54 holomem payloads: her voice lines by the game's groups (2,960 in all), copied as static files
      holodori/gachas.json       ← the gacha record (17 entries), bundled into the web target
      holodori/upcoming.json     ← the ★5s announced for a gacha the record lacks, from hololive Dreams Lab, bundled
      holodori/announcements.json  ← its 40 newest announcements (headline, day, official link), bundled into the web target
      fgo/servants.json          ← Fate/Grand Order's roster (470), bundled into the web target
      fgo/figures/<id>.webp      ← its card art (470), 148x296, copied as static files
      talent/talents.json        ← the Talent section's roster (70), bundled into the web target
      talent/outfits/<slug>-<no>.webp  ← every talent's full-body outfits (471), 1024px tall, copied as static files
    types/
      operator.ts   ← Operator, OperatorData, Rarity, Profession, Position, …
      index.ts      ← re-export barrel

  styles/           ← SCSS shared by both targets
    _tokens.scss    ← palette maps + type / spacing / radius scales
    _base.scss      ← :root custom properties (colour + scale tokens), reset, rarity
                      colour modifiers, spin

  extension/        ← MV3 browser extension (popup only)
    popup/
      index.ts      ← search + grid/detail switching; imports the generated index
      render.ts     ← renderLoading / renderError / renderGrid / renderDetail /
                      bindAvatarFallbacks
      popup.scss    ← popup sizing (fixed 380px panel)
      popup.html    ← markup shell; links popup.css
    utils/
      html.ts       ← escHtml

  web/              ← SPA
    index.ts        ← app entry: the hash-router dispatch (grid, detail, events, the other
                      games' pages), over shell.ts
    shell.ts        ← the page around a view: initShell() (random logo, image mirror,
                      tooltips, scrollbars, the phone's games drawer) and showShell(view)
                      (the table of games, GAMES: each one's roster and its word for its
                      cast; which game the sidebar and which page the section links mark).
                      index.ts and the Astro pages (site/) both start it; hideSearch() puts
                      the topbar's search box away on a page that is not a roster
    render/         ← the pure string renderers the views and the Astro pages share (see "The
                      Astro site"): `<name>-html.ts` for hololive Dreams' front page, gachas,
                      holomem and card pages, songs and cards tiles, the Events page and the
                      Endfield dossier; holodori-dates.ts, clock-text.ts and events-clock.ts,
                      the date and clock formatters with no data of their own
    footer.ts       ← each game's sources and its not-affiliated line, as the footer's markup
                      (footerHtml); no document in it
    fresh.ts        ← sets the clock-dependent text of a page built at build time from the
                      reader's clock (freshen)
    filter-box.ts   ← focusSelector, settlePress, riseLines, sinkLines and watchFilterTab, the
                      search box's and filter tab's handling every roster shares
    router.ts       ← hash routing (#/ , #/op/<id> , #/events , #/events/pools ,
                      #/events/calendar , #/endfield , #/endfield/op/<id> , #/ptn ,
                      #/ptn/sinner/<id> , #/holodori , #/holodori/holomems (the old address, the Talent page) ,
                      #/holodori/gachas , #/holodori/songs , #/holodori/calendar ,
                      #/holodori/members , #/holodori/cards (its old address) , #/holodori/members/<id> , #/holodori/card/<id> (its old address) ,
                      #/holodori/holomem/<id> (the old address, her card's Profile tab) , #/hololive , #/hololive/talent ,
                      #/hololive/talent/<slug> , #/hololive/calendar , #/holojong , #/fgo)
    talent-index.ts / talent-wardrobe.ts  ← the Talent section's data store, and its wardrobe's stepping
    views/talent.ts / render/talent-html.ts  ← its line-up and a talent's wardrobe (see "The Talent section")
    holojong-members.ts  ← Holojang's 37 characters, their favourite gifts and unlocks, recorded by hand
    card.ts         ← the card and the roster page the games after Endfield share: RosterCard,
                      mountRoster, and its search box and filter panel for a game that asks
    roster-state.ts ← newRosterState, apart from card.ts so a page can hold a roster's state
                      without loading the roster
    ptn-roster.ts   ← Path to Nowhere's roster state, which a Sinner's dossier reads for the
                      picture to open on, without loading the roster page (24 November 2026:
                      that import alone was 10 KB of the dossier's first-load JavaScript)
    logo.ts         ← picks one of 7 Wiš'adel icon variants per page load, again on hover, and
                      then once a second for as long as a mouse rests on the logo. All seven
                      are on the emoticon set's red square: the plain avatar (-1) was given
                      one by laying the cut-out over the other six's shared background, at the
                      1.17x (and 1px) a search over scale and shift found it best fits them
                      (they fit themselves at 1.00). Per game since 21 October 2026
                      (`setLogoGame`, from `showShell`): hololive Dreams rests on hololive's
                      triangle in white on its blue (`icons/logo-holodori.webp`, the
                      sidebar's emblem) and, with a mouse on the logo, rolls Kronie, Ouro
                      Kronii's blue clock bear (`icons/holodori-kronie.webp`, the owner's own
                      copy of the emoji from their hololive-helper repo) every 2.5 s, and one
                      roll in 8 an animated Ina'nis chibi (`icons/holodori-ina.webp`, from
                      that repo's `ina-nis.gif`, cropped to a square on her body); it goes
                      back to the triangle when the mouse leaves. Endfield, Path to Nowhere
                      and Fate/Grand Order wear their sidebar emblem in white on a square of
                      our own choice (`icons/logo-<game>.webp`: charcoal, red, blue; one face
                      each), and with a mouse on Path to Nowhere's, one roll in 20 (every second while
                      it rests there) is the duck of its April Fools 2025
                      (`icons/ptn-duck.webp`, the game's own "Ga" avatar from the Chinese
                      wiki), until the mouse leaves. The owner's first plan for hololive Dreams was
                      a mascot per holomem from hololive.wiki's "List of Mascots" (50
                      baked; only 10 were clean, the rest video screenshots, a smudge at
                      44px) and they cut it down. All of it is third-party art the owner
                      approved on 21 and 22 October; baked once by hand, not by the build
    sections.ts     ← the fill behind the section link being shown, and its move from one
                      link to the other as a drop with a tail (markSection)
    holodori-flip.ts  ← turning a hololive Dreams song's jacket over to its back
    holodori-audio.ts  ← one sound at a time across hololive Dreams' pages, their volume, and the waveform strip
    holodori-cdn.ts  ← HolodoriDB's CDN's address and a voice line's, apart from the data holodori-index.ts bundles
    holodori-voice.ts  ← a card page's voice lines as bubbles, with the one dock they share
    holodori-reveal.ts  ← a 5-star card's reveal: the card-get line, then the animation with the signature over it
    holodori-clip.ts  ← a song's chorus, played from its music video in a YouTube embed
    tooltip.ts      ← the one floating tooltip behind every [data-tip]; nothing uses `title`
    theme.ts / _theme.scss  ← the topbar's light/dark switch and the choice, and the `dark` mixin (see "Styles")
    scrollbar.ts    ← lights a scrollbar gold while its box is scrolled, and eases it back
    art-viewer.ts   ← the artwork viewer popup the detail page's art opens
    format.ts       ← escHtml/cleanText, descriptionToHtml, rarity/profession/alter helpers,
                      crumbsHtml (the breadcrumb over a dossier and the schedule)
    icons.ts        ← inline SVG glyphs for the detail page (stats, skill meta, elite ranks)
    operator-index.ts  ← grid data store: getOperators/filterOps/sortOps/subclassesFor/allTags
    event-index.ts  ← schedule data store: getEvents/getPools/lagDays, and the GameEvent / GamePool types
    endfield-index.ts  ← Endfield data store: getEndfieldOperators, fetchEndfieldOperator, and
                         the roster entry's and the payload's types
    ptn-index.ts / holodori-index.ts / fgo-index.ts  ← each of those games' data store and entry
                      type; PtN's also has the dossier payload's types and fetchPtnSinner
    holodori-news.ts  ← hololive Dreams' announcements, getHolodoriAnnouncements and its entry type; a
                      module of its own so that the index does not carry them to every page
    ptn-lang.ts     ← Path to Nowhere's two languages: which is on (kept in localStorage), this
                      site's own words in each (t), and a Sinner's name, tags and code in it
    styles.scss     ← full-page layout, sidebar, topbar, chips, grid, detail, events; loads
                      the games' own partials last
    _endfield-grid.scss / _endfield-detail.scss  ← Endfield's world (paper, ink and signal yellow), its
                      showcase and its panel; the dossier's rules on that paper
    _ptn.scss / _fgo.scss  ← PtN's roster, a world of its own (the line-up wall), and its dossier's
                      own rules; FGO's world (Chaldea navy and gold), its summoning circle and its frames
    _holodori.scss  ← hololive Dreams' world: its front page, its calendar, songs, cards,
                      gachas and a card's page
    views/
      grid.ts       ← operator grid, live search, filter popover
      detail.ts     ← operator dossier, cloned from Sanity Gone (see below)
      events.ts     ← the Global event schedule, after Arkpedia's (see below)
      endfield.ts   ← the Endfield roster, a showcase of one operator and a filmstrip, with its search and filters (see below)
      endfield-detail.ts  ← the Endfield dossier (see below)
      ptn.ts / holodori.ts / fgo.ts  ← those games' roster pages: each fills card.ts's slots
      holodori-songs.ts / holodori-cards.ts  ← hololive Dreams' Songs and Cards pages, on the same roster
      holodori-home.ts  ← hololive Dreams' front page: a tile to each page, gachas running, birthdays, newest songs
      holodori-gachas.ts  ← hololive Dreams' gachas: every banner recorded, with its logo, dates and cards
      holodori-card.ts  ← a card's own page: its art and videos, stats, skills, voice lines, and its holomem's under tabs
      ptn-detail.ts  ← a Sinner's dossier, after the game's Chinese wiki (see below)
    index.html      ← markup shell; links styles.css
    fonts/barlow-condensed/  ← Path to Nowhere's placard face: two weights, each a WOFF2 and the
                      TTF behind it, and their licence (tracked)
    fonts/noto-sans-sc/  ← that face's Chinese: two weights cut by the build to what the placard
                      sets (scripts/lib/ptn-font.mjs), and the licence (tracked)
    fonts/poppins/  ← hololive Dreams' face: four weights (600 to 900) as WOFF2, and the licence (tracked)
    fonts/archivo/, fonts/jetbrains-mono/  ← Endfield's two faces, variable Latin WOFF2s, and their licences (tracked)
    fonts/cinzel/, fonts/eb-garamond/  ← FGO's two faces (Garamond with its italic), the same (tracked)

  styles.d.ts       ← `declare module '*.scss'` for the side-effect imports
```

## Webpack

Three config files:
- **`webpack.base.js`** — shared TS loader, SCSS loader chain (`MiniCssExtractPlugin.loader` → `css-loader` → `sass-loader`), resolve settings
- **`webpack.ext.js`** — extension entry (popup); copies `manifest.json`, `popup.html`, the four unsuffixed icon sizes, and `operator-details/` → `dist/ext/`
- **`webpack.web.js`** — SPA entry (app); copies `index.html`, all of `icons/`, `operator-details/`, `branch-icons/`, `portraits/`, `faction-logos/`, `endfield/portraits/`, `endfield/splash/`, `endfield/frames/`, `endfield/icons/`, `endfield/operator-details/`, `ptn/figures/`, `ptn/sinner-details/`, `holodori/figures/`, `holodori/jackets/`, `holodori/card-art/`, `holodori/card-full/`, `holodori/card-details/`, `holodori/holomem-details/`, `holodori/stickers/`, `holodori/icons/`, `fgo/figures/`, `talent/outfits/`, `item-icons/`, `elite-icons/`, `potential-icons/` and `event-banners/` → `dist/web/`

`operator-details/` is ~32 MB, so both `dist/` folders are large. That's a known, accepted
trade (see TODO.md, "Extension bundle size").

## Styles

SCSS, compiled by webpack. Each entry point imports its own stylesheet for the build-time
side effect (`import './styles.scss'`), which `MiniCssExtractPlugin` pulls out into a real
`.css` file that the HTML shell `<link>`s — no inline `<style>` blocks, no runtime style
injection.

`src/styles/` holds what both targets render identically: the palette and the type /
spacing / radius scales (as Sass maps), the `:root` custom properties generated from them,
the reset, the rarity colour modifiers, and the spinner keyframe. Changing a rarity colour
means editing **one map** in `_tokens.scss`.

**Scrollbars are the web target's alone** (`src/web/styles.scss`; the popup keeps the
browser's, by the owner's choice): an 8px gutter holding a 4px pill, no track and no arrow
buttons, 金藍 at rest (the one blue above 3:1 on both the page and a panel) and the accent's
gold while its box is being scrolled or the pointer is on it. Chromium and Safari take the
`::-webkit-scrollbar` parts; Firefox takes `scrollbar-width` / `scrollbar-color`, which sit
behind `@supports not selector(::-webkit-scrollbar)` because Chromium, given both, uses the
standard pair and goes back to a square thumb between arrows. The filter panel's track
stops 4px short of its round foot, where the thumb's tip crossed the corner.

The gold while scrolling is `scrollbar.ts`: one capturing `scroll` listener puts
`.is-scrolling` on the box and takes it off 700 ms after the last event, easing `--thumb`
between the two colours by hand with the Web Animations API (120 ms in, 600 ms out, from
whatever colour the thumb is at, so a scroll that resumes mid-fade does not jump). By hand
because a CSS transition would have to join each scroller's own `transition` list.
`--thumb` is a registered `<color>` (`@property`) so it can be eased at all, and it does not
inherit, since easing an inherited property on the page would restyle every element under it
each frame; the thumb reads its own box's value with `--thumb: inherit`. **The page's
scrollbar is styled from `<body>`, not `<html>`**: lit on `<html>`, the colour changed in
the computed style and never in the pixels, so the page's scroll events light the body.

**The dark theme** (3 November 2026, the owner's ask: every game, the system's choice with a
switch to override it). It is on when the system asks for dark and the reader has not chosen
light, or when they have chosen dark: `theme.ts` keeps the choice in `localStorage`
**per game** (`dossier-theme-endfield`, `-ptn`, `-holodori`; 4 December 2026, the owner's ask;
it was one `dossier-theme` for all) and puts the shown game's on `<html>` as `data-theme`
(`setThemeGame`, from `showShell`), an inline script in `index.html`'s head sets it before the
first paint from the address (`themeGameOf`, whose pattern the script repeats), and it is put on
the next page's `<html>` on `astro:before-swap`, since Astro's router swaps the root's
attributes. **The settings panel** (`settings.ts`, a `<dialog>` opened by the gear tile at the
sidebar's foot, `#settings-open`) sets each game's theme (System, Light, Dark) and where a
phone's search box sits: Top, or Bottom, fixed at the window's foot (`dossier-search`, put on
`<html>` as `data-search`; the filter panel then opens upward by mirroring the box and the
panel's shape top to bottom and their contents back, the phone rules at the foot of
`styles.scss`). The switch is in the
topbar at its right end, after the section links (`#theme-toggle`, pressed while dark is on; 4 November
2026, moved there from the sidebar's foot at the owner's ask; after the links since 6 December
2026, where it had split the search box from them): a track whose knob is the sun or
the moon, placed by the `dark` mixin so a page that opens dark does not slide it over. A light
runs round its rim (a square of conic gradient turned by `transform`, 4 s a turn, clipped to the
track by `.theme-rim`; 17 November 2026 it was a registered `--rim-angle` animated in the
gradient, which repainted on the main thread every frame and, with hardware acceleration off,
held the Songs page's scrolling to about 30 fps), the same light
blurred is a halo under it, brighter under the pointer, and a glow inside follows the pointer
(`--mx`/`--my`), after a YouTube short of a glowing button the owner pointed to. It takes the
world's `--accent`. With the switch beside them, hololive Dreams' four section links take row 2
under a 780px bar, as on a phone. A press that lands on the
system's own theme forgets the choice, so the system is followed again. In SCSS, `@include
dark { … }` (`_theme.scss`) inside a rule restates it for the dark theme. Arknights and
Fate/Grand Order were drawn dark and are the same in both, so the switch is hidden on their
pages (`showShell`, 5 November 2026, the owner's ask). The three light worlds keep their
palette as custom properties that the dark theme restates: Endfield's graphite with the same
yellow (`--ef-ink`, `--ef-paper`…; `--ef-on-ink` is what stands on an ink fill), Path to
Nowhere's wall with the lights down (`--ptn-wall`, `--ptn-wall-ink`…; the placards, the rail
and a Sinner's file stay ink), hololive Dreams at night (`--hd-*`; a sticker's die-cut edge,
a ring round a face and the reveal's white screen stay `#fff`, and ink printed on a pastel or
the sun is `$ink-print`, which no theme changes).

The scales emit `--fs-*` (11 steps, 10→36px), `--sp-*` (9 steps, named by value — `--sp-8`
is 8px), and `--radius-*` (6 steps). They were read off the shipped stylesheet rather than
imposed on it, so adopting them moved no pixels. **Off-scale values stay literal on
purpose** — `.op-stars`' `11px 6px 7px` is tuned against its 13px clip-path fold, not to a
rhythm — and an exception written as an exception is the point. `src/web/styles.scss` is
fully on the scales; `src/extension/popup/popup.scss` is not yet.

**Colour encodes rarity only.** Class is deliberately neutral — eight saturated hues on
every card made the grid read as noise, and neither reference site colour-codes class.
Surfaces are mineral blue and gold leaf, from five named pigments (石青沉 #1A3550, 石青
#2D5A7C, 群青 #3A6BAA, 金藍 #7C9CC0, 泥金箔 #E8C870 — `_tokens.scss` says which role gets
which). A few colours in `styles.scss` / `popup.scss` are literal copies of these (tab fills,
card back, overlay gradients) and have to move with the map. Rarity
tiers 1–5 are Sanity Gone's hues (white/green/blue/purple/yellow); **tier 6 is ours — red, not
their orange**, which sat one hue step from 5★ yellow and was hard to tell apart at card
size. Each tier carries a `dark` partner (for gradients) and an `fg` (for filled
backgrounds).

**Operator card structure** (`.op-card`, web):
- Aspect-ratio 1/2, no solid panel. `.op-avatar` is the **portrait** (`yuanyan3060`, a
  180×360 bust crop), served as the baked `portraits/<id>.webp` and falling back to the
  CDN's `_1` → `_2` → square avatar → `?` placeholder.
- `.op-card-body` is a plain rectangle — `overflow: hidden`, no corner treatment. The
  hover lift (`translateY(-2px)`) sits on the `<a>`, so card and rarity tab travel
  together as one object.
- `.op-overlay` paints a transparent → navy gradient over the lower art (clear to 55%, so the
  chest and props show) and holds name, alter epithet, class glyph + class label, the branch
  line (`.op-serial`: branch glyph + branch name, so each glyph sits beside the name it stands
  for), and `.op-cta` (nothing at rest; it grows to 32px on hover to become the "View
  operator" CTA). The name reserves no second line: the overlay is bottom-anchored, so a long
  name grows upward and the rows under it stay aligned. The nation strip up the left edge
  (`.op-edge`) is kept faint, 22%, since it repeats on every card. Polished 2 December 2026,
  the owner's pick of three mocked directions (a black roster plate and a PRTS hazard-tape
  tag were the others).
- `.op-stars` is a **sibling** of `.op-card-body`, not a child — a folded-corner tab
  at `left: 100%`, abutting the card's right edge with no overlap and extending into the
  24px column gutter. Its height *is* the rarity. `.op-card` itself must stay unclipped
  or the tab gets cut off.
- `.op-info` holds a **40px** right inset, which is composition rather than clearance
  (the tab no longer overlaps). It couples the card to `#grid`'s **148px** column floor:
  below a 148px column the class label elides, so the two numbers move together.

The card follows the "Web SPA Recreation Complete" Claude Design canvas rather than the
older `Dossier Design System` project, which predates the current UI. Neither is
authoritative on its own — the shipped CSS is.

Sizing deliberately stays per-target: the popup is a fixed 380px panel and the SPA is a
full page. `src/web/styles.scss` and `src/extension/popup/popup.scss` each own their layout.

`design/components/*.html` are standalone previews that **inline the real compiled
`dist/web/styles.css`**, so they can't drift from what the app renders. Regenerate with
`npm run design` after changing styles.

## Shared Layer (`src/shared/`)

### hella-api.ts

Static only. `fetchOperator` reads the baked `operator-details/<id>.json` and throws if it
isn't there — no API sits behind it. The module name is historical; what is left beside that
one read is the image URL helpers.

```ts
fetchOperator(id): Promise<Operator>       // baked file, same origin; throws if absent
operatorAvatarUrl(id)                      // square crop      — Arknight-Images CDN
operatorPortraitUrl(id, '1' | '2')         // 180x360 bust     — yuanyan3060 CDN
operatorPortraitLocalUrl(id)               // the same bust, bundle-relative portraits/ WebP
endfieldPortraitUrl(id)                    // an Endfield operator's bust, bundle-relative endfield/portraits/
endfieldSplashUrl(id)                      // the same operator's full illustration, bundle-relative endfield/splash/
endfieldFrameUrl(id)                       // the same operator's filmstrip frame, bundle-relative endfield/frames/
endfieldIconUrl(kind, name)                // an Endfield class, element or weapon glyph, bundle-relative endfield/icons/
factionLogoUrl(nationId)                   // bundle-relative faction-logos/ — a mask; takes any faction id
artUrl(rawUrl, width, quality?)            // full illustration, resized through wsrv.nl
operatorSkinAvatarUrl(id, suffix)          // per-outfit avatar — Arknight-Images CDN
itemIconUrl(iconId)                        // bundle-relative item-icons/ — keyed by iconId, not item id
eliteIconUrl(phase)                        // bundle-relative elite-icons/ — a mask, see eliteIcon()
potentialIconUrl(rank)                     // bundle-relative potential-icons/ — full colour, never masked
eventBannerUrl(banner)                     // bundle-relative event-banners/ — takes events.json's `banner` stem
skillIconUrl(skillId)                      // Arknight-Images CDN
moduleTypeIconUrl(typeIcon)                // module type badge ('gua-y') — Arknight-Images CDN
riicSkillIconUrl(skillIcon)                // base skill badge ('bskill_ws_nian') — Arknight-Images CDN
moduleImageUrl(uniEquipId)                 // module illustration — Arknight-Images CDN, ~300 KB, pass through artUrl
classIconUrl(slug)                         // Arknight-Images CDN, takes the CSS slug
archetypeIconUrl(subProfessionId)          // bundle-relative branch-icons/ — self-hosted
IMAGE_BASE
bindImageMirror(document)                  // installed by both entries; see below
```

"Arknight-Images CDN" is `IMAGE_BASE`, the repository on GitHub's raw host
(`raw.githubusercontent.com`). An image from it that fails is asked once of the same file
through jsDelivr before its own `onerror` runs: `bindImageMirror`, one capturing `error`
listener on the document. jsDelivr was the first host and is the fallback only, since it
fetches the whole repository before serving a file from it, and for this one that failed
53 of 303 files that exist and took about 8.7 s a file cold (GitHub: none, 0.8 s; 20
October 2026). The illustrations go through wsrv.nl, which caches a year, so GitHub is
asked directly for little more than the avatars and icons.

Branch icons are self-hosted because the old source (Aceship's mirror) stopped updating in
2022. Coverage is 72/72. The wiki's `Category:Branch icons` isn't exhaustive — "Supportive
Ranger Supporter.png" was never filed under it — so a branch the listing misses is fetched by
filename; callers still hide the `<img>` on error for anything the build couldn't get.

### Generated Operator Index (`src/shared/generated/`)

Built by `scripts/build-operator-index.mjs` and `scripts/build-range-index.mjs`,
**gitignored**, regenerated every build.

`operators.json` — one slim entry per operator, bundled into both JS bundles:

```ts
{ id, name, appellation, rarity, profession, subProfessionId, archetype, tags, releaseDate, releaseOrder, nation, nationId, faction, factionId, collab, collabLogo?, cnOnly?, mode? }
```

`operator-details/<id>.json` — the full `Operator` payload for **every** operator (460),
copied as static files rather than bundled. This is what makes a detail page load from a
same-origin file (~100 ms) instead of a live API call (~2.3 s).

`ranges.json` — every attack range referenced by any operator, skill or talent (~57 unique; operators share
them heavily), a few KB, bundled.

Operators flagged `isNotObtainable` are **kept, marked with their game mode** (29): the
`Reserve Operator - *` set and the Sharp/Pith/Touch/Stormeye/Tulip trainer families, which a
mode lends for a run and nothing gives you. The mode goes by the id's band, the split
AN-EN-Tags makes: the 500s are Integrated Strategies' (`mode: 'IS'`, 11), the 600s Stronghold
Protocol's (`'SP'`, 18); an unobtainable id in neither band would be dropped. The flag is
used rather than a name match because the trainer "Mechanist" (`char_610_acfend`) shares its
name with a real 6★ operator, as do "Raidian" and "Shalem". On a grid card they carry the
mode's initials as a badge (`.op-mode`) and its name up the edge strip, and the extension's
popup leaves them out.

**Where they sort is recorded in the repo**, `scripts/lib/mode-order.mjs`: one line per
mode-only operator, naming the released operator of its rarity that it comes just after. It
takes a `releaseOrder` a fraction past that operator's (the Stronghold Protocol trainers
364.01–364.08, after Lappland the Decadenza), so it sits beside it under the Release sort.
They were never released, so nothing dates them: no release date (the name lookup would hand
a trainer its namesake's), no Sanity Gone ordinal, a default-skin `getTime` of 0 in the
game's skin table, and a `character_table` order that goes by class rather than by date.
The places were worked out once from AN-EN-Tags' own list, `json/tl-akhr.json`, whose file
order is the order its grid shows within each rarity (not alphabetical: its maintainer
appends to it as operators are added): each goes after the newest released operator of its
rarity that the list has before it. They were then checked against the wiki's dates for each
mode's first CN run: Integrated Strategies' first operators after the batch of 2020-08-24
(Ceobe's Fungimist opened that day), its later ones after Highmore, Stronghold Protocol's
after the batch of 2024-10-31 (it opened 2024-11-15) and after that of 2025-10-31 (Alliance,
2025-11-14). Recorded rather than fetched each build because they do not change and the
fetch was one more thing to fail. A mode-only operator the record lacks sorts last, with a
build warning that names it. Payloads and index entries also carry `welfare`: true where
`itemObtainApproach` is an event reward, an anniversary reward or an Integrated Strategies
reward (82 operators; the grid's Obtain filter reads it).

**Four collabs have a logo of their own**, kept in the repo (`scripts/collab-logos/`, named
for the collab: `persona-3.svg`, `monster-hunter.svg`, `ave-mujica.svg`,
`delicious-in-dungeon.png`) because the game ships none: it files the Rhodes Island badge
under `sees`, `mujica` and `laios`, and Monster Hunter's operators are Rhodes Island's own.
They are the series' logos as Wikimedia Commons has them, each filed there as a public-domain
text logo and a trademark (the build script names the four files). The build bakes each
into `faction-logos/collab-<slug>.webp`, keeping only the alpha under plain white, since the
sources are black, white and red and the badge is a luminance mask; and it sets `collabLogo`
on those 19 operators' index entries, and `collab` + `collabLogo` on their payloads. Where
`collabLogo` is set, the card back and the detail header show it in place of the faction's
badge, with the collab's name as the tooltip. A collab with no file keeps its faction's
badge: Rainbow Six Siege has Team Rainbow's from the game. A new collab's logo is one file
dropped in that folder under the collab's name.

**Seven sources are joined at build time.** Only the game's own excel tables are load-bearing
— every other fetch degrades with a `console.warn`. (The wiki's release dates did not until
21 October 2026, when a wiki.gg outage, 502s on every wiki on the platform, failed the whole
operator build and with it the daily deploy, since `build:index` is a chain of `&&`. They now
fall back to the last build's dates, and the two operators whose archetype only the wiki
names keep the last build's: run against the downed wiki, the index came out identical.) When those tables are unreachable, both index
scripts keep the previous build's `src/shared/generated/` and exit 0 rather than failing or
overwriting it with an empty bundle; CI restores that data from the last run's cache (see
`.github/workflows/deploy-pages.yml`). GitHub drops a cache nobody has used for 7 days, so
each deploy also uploads every baked image (not the JSON) as `dossier-img.tar` on the
`dossier-img-backup` release, and a run that finds no cache restores the images from it before
building; the payloads are rebuilt from their sources. What the pages load from other hosts
at runtime is backed up to four more releases on the 1st of each month
(`.github/workflows/backup-sources.yml`, 27 December 2026; by hand until then), by scripts that share
`scripts/lib/release-backup.mjs` (fetch what `backup/<name>/` lacks, start from the
release's tar when that folder is empty, upload only when something was fetched):
`node scripts/backup-art.mjs` (Arknights' illustrations, outfit avatars, module
illustrations and icons from Arknight-Images, Path to Nowhere's prints from its wikis and
hololive Dreams' key art from the official site's image host; the illustrations and prints
kept as 2048px WebP, the art viewer's largest size; the `source-art-backup` release, first made
19 October 2026 as `art-backup`), `node scripts/backup-holodori-media.mjs` (hololive Dreams,
below) and `node scripts/backup-wiki-videos.mjs` (the Arknights sprites and animated
illustrations and Path to Nowhere's animated outfits, as the two wikis have them; two
releases, since one tar would be over GitHub's 2 GiB a file: `arknights-video-backup` for
Arknights, first made 24 November 2026, and `ptn-video-backup` for Path to Nowhere's
reactions). **See "Where
the pictures and media live" below for what each backup is and why none of it is in the repo.** With nothing on disk to keep, the build still
fails — an empty bundle is worse than a red run. Every request goes
through a 20 s timeout (a stalled connection on a shared runner hung the build for 15+
minutes, twice, before this).

- **`ArknightsAssets/ArknightsGamedata`** — the game's own excel tables (`en/gamedata/excel/`),
  joined by `scripts/lib/build-payload.mjs` into the same `Operator` payload the app has
  always read: `character_table` (plus `char_patch_table`, which is where Amiya's Guard and
  Medic forms live), `skill_table`, `uniequip_table` + `battle_equip_table`, `building_data`,
  `handbook_team_table`, `range_table`, `skin_table`, and `handbook_info_table` for the Misc
  tab's files (the one of these that isn't load-bearing: without it operators ship with no
  files). Two more feed the detail page's costs
  and tooltips rather than the payload — `item_table` (→ `items.json` + `item-icons/`) and
  `gamedata_const` (→ `game-consts.json`); both are non-load-bearing, and on failure keep the
  last build's file or write an empty one so the bundle still builds. This replaced HellaAPI (`awedtan.ca`), a
  single self-hosted server whose certificate expired in September 2026 and blocked every
  deploy until the migration landed.
- **raw CN game data** (the same repo's `cn/gamedata/excel/character_table.json`) —
  supplements the EN tables, which lag the CN release frontier by roughly one patch (~10–15
  operators). For any id in CN data but not in the EN tables, a minimal entry is
  added using CN's own `appellation` (a pre-romanized name the game data carries before
  official localization — this is how Sanity Gone displays brand-new operators too; some,
  like `Вий`, are Cyrillic by design, not a translation gap). `archetype` is looked up by
  matching `subProfessionId` against an operator the EN tables already name, falling back to the
  wiki's `Operators.branch` when none shares it (Supportive Ranger); `tags` come from a
  static CN→EN table (recruitment tags are a frozen ~18-value vocabulary). Filtered to the
  real 8-class set — `character_table.json` also includes summons, traps and RIIC
  assistants (`TOKEN`/`TRAP`). `isSpChar` looks like a junk-data flag but isn't — it's set
  on every alter as much as on test records, so it is not used as a filter.
- **arknights.wiki.gg Cargo API** — CN release dates (`Operators` → debut event →
  `EventServerDetails.startTime`), plus trait text for CN-supplement operators. The game
  data has **no** release-date field, and char-id numbers are banded by category (`0xxx`
  standard, `1xxx` alters, `2xxx` limiteds, `4xxx` newer), so they do *not* track release
  order. Fallbacks: earliest any-server date; a surname swap for JP collab names
  (`Sakiko Togawa` ↔ `Togawa Sakiko`); and a fuzzy prefix match against known event names
  when `Operators.event` is blank but `obtain`'s wikitext links a real place.
  CN-supplemented operators have no dateable event yet, but are known to be newer than
  everything the EN tables carry, so they get the `9999-12-31` sentinel and sort **first**.

  The same wiki is where a CN-only operator's **English text** comes from: its page spells
  out every talent (per elite and potential), every skill rank and each module stage in
  templates, as unofficial translations. `fetchWikiPages` takes all of them in a handful of
  batched requests — the wiki answers a page-by-page crawl with a 429 after about a dozen —
  `scripts/lib/wiki-text.mjs` parses them and converts wiki markup to the game's, and
  `applyWikiText` fills in only what is still Chinese, and only on an exact elite/potential
  match. A page is read without its editors' comments, as the wiki reads it: a new operator's
  page keeps the untranslated Chinese in one where the English is to go, and taken as text
  it came out on the site inside its `<!-- -->` markers (de Toledo's and Homebound's skills
  did). Pages are matched by the game id in the infobox, not the name ("Viy" is Вий). The
  handbook comes from two more places on the same wiki: the `OperatorFiles` table answers
  Basic Info and the Physical Exam line by line, and each operator's `/File` subpage holds
  the prose files — in English only where someone has translated them (Aphrissa in full, a
  Profile here and there), in Chinese otherwise. These operators carry `cnOnly` in the index
  and the payload: an "Upcoming" tag on the detail page's artwork and the "CN" side of the grid's Server filter.

  **No source has it**, so it is still Chinese: base-skill *names* for these operators (the
  wiki's `BaseSkills` table has 1 of their 41, and its own page prints "Unknown base skill";
  AN-EN-Tags translates the descriptions but not the names), a module's talent text at a
  raised potential, module flavour text, most archive files, and missions on a few pages.
- **sanitygone.help** — `releaseOrder`, a PRTS-scraped ordinal baked into Sanity Gone's own
  bundle. Near-universal coverage and verified accurate, including for operators the wiki
  can't date at all, so it's the **preferred** sort signal at runtime; `releaseDate` is the
  fallback, not the reverse. The asset URL is content-hashed and changes on every deploy,
  so it's discovered live by chasing page → `OperatorList.[hash].js` →
  `operators-index.json.[hash].js` rather than hardcoded. An operator Sanity Gone has not
  numbered yet has no `releaseOrder` in its entry, so the pattern that reads one stays
  inside the entry's own braces: left free to run on, it gave Timeslot the next entry's
  ordinal (Mayer's 57, then Scene's 148) and left that operator with none.
- **PuppiizSunniiz/AN-EN-Tags** — community translations applied to CN-only operators'
  baked payloads: `tl-skills.json` / `tl-talents.json` (Ace), `puppiiz/riic_data.json`
  (RIIC buffs, keyed by `buffId`), `tl-potential.json` (a keyword substitution table —
  potential descriptions are templated strings from a closed vocabulary, not prose). The
  two Ace files stopped being updated in April 2026, so they cover no operator released
  since; the wiki pages above do.
- **PuppiizSunniiz/Arknight-Images** — the character-art tree, read at build time to know
  which outfit illustrations actually exist before listing them in `arts`.
- **yuanyan3060/ArknightsGameResource** — 180×360 bust portraits, the card art. Downloaded
  and re-encoded to WebP q80 with `sharp` (117 KB PNG → ~20 KB), because the win is latency:
  each portrait is wanted by one card, so it is almost always a cold CDN miss (~800–1200 ms
  against ~30 ms same-origin). Existing files are kept, not refetched — CI restores them from
  the generated-data cache — so upstream re-drawing a portrait never reaches us; delete
  `portraits/` to force a refresh.

The script hard-fails below **300** genuinely-dated operators (the `9999-12-31` sentinel
doesn't count toward it), so a wiki schema change breaks the build instead of silently
shipping a wrong order. Current state: ~460 operators, ~404 with a real CN date, ~430 with
a Sanity Gone `releaseOrder`.

### Operator Cache (`src/shared/cache/operator-cache.ts`)

Module-level in-memory cache with a 1-hour TTL, for `getOperator` only. `getRange` has no
cache of its own — it reads straight from the bundled `ranges.json` and throws if the id
isn't there; there's no live fallback left to cache the result of.

```ts
getOperator(id): Promise<Operator>
getRange(id): Promise<AttackRange>
clearCache(): void
```

### Types (`src/shared/types/operator.ts`)

Key types: `Operator`, `OperatorData`, `OperatorSummary`, `OperatorSlim`,
`OperatorIndexEntry`, `OperatorArt`, `Rarity` (`TIER_1`–`TIER_6`), `Profession`
(`PIONEER` = Vanguard in-game, `SUPPORT` = Supporter), `Position`.

`Profession` uses the game's internal enums (`TANK` = Defender, `WARRIOR` = Guard); label
maps in `src/web/format.ts` translate for display.

## Extension Architecture (`src/extension/`)

Single entry point: **`popup/index.ts`**. No background service worker and no content
script. The popup renders its grid from the bundled `operators.json` — it opens with
**zero network requests** — sorted rarity-desc then name, and filters on name/appellation.
It leaves out the operators only a game mode lends (`mode`): it has nowhere to say what they
are.
Opening an operator calls `getOperator()`, which reads the copied
`operator-details/<id>.json`. State (search text, current view) lives in module-level
variables and does not persist across popup close/reopen.

- `popup/index.ts` — search input, grid/detail switching, click delegation on `#view`
- `popup/render.ts` — pure render functions plus `bindAvatarFallbacks`
- `popup/popup.html` — layout shell; links `popup.css`

## Web SPA (`src/web/`)

Vanilla TS, no framework. Hash-routed: `#/` shows the operator grid; `#/op/<id>` shows the
operator dossier; `#/events` shows the Global event schedule; `#/endfield` and
`#/endfield/op/<id>` are the second game's roster and dossier; `#/ptn` and
`#/ptn/sinner/<id>` are Path to Nowhere's; `#/holodori` is hololive Dreams' front page, `#/holodori/holomems` the old
address of its sticker sheet (retired 13 December 2026; it lands on the Talent page), `#/holodori/songs`, `#/holodori/members` (`#/holodori/cards` until 8 December 2026; the Astro site answers an old path with a redirect page, which `site-check.mjs` passes over) and `#/holodori/gachas` its game's songs, cards and gachas, `#/holodori/members/<id>` a card's page, the id without its `card-` (`cardHref`; `#/holodori/card/<whole id>` until 26 December 2026, the owner's ask, and it redirects)
(`?tab=profile`, `songs`, `stickers` or `voices` opens that tab; `#/holodori/holomem/<id>`, a holomem's page until 26 December 2026, lands on her first card's Profile tab);
`#/fgo` is the roster of the one game that has nothing else yet. Every link to `#/`
(the wordmark on Arknights' pages, the Arknights tile, Operators, a breadcrumb) is taken over
on a plain click to land on the bare URL instead (`index.ts`). **The wordmark leads to the
front of the game showing** (`GAMES[game].home`, set by `showShell`: `#/`, `#/endfield`,
`#/ptn`, `#/hololive`, `#/fgo`), as that game's sidebar tile does; it led to Arknights' grid
from every game until 16 December 2026, which the owner found.

**The sidebar** (`.sidebar`, in `index.html`) lists the games, one tile each, down the
window's left edge. It is fixed, and `body` is padded to clear it (`--side-w`), so nothing in
the page moved into a wrapper. A tile carries the game's emblem, painted as an alpha mask in
the tile's colour (金藍, the text colour under the pointer, the accent's gold for the game
showing): Rhodes Island's triangle for Arknights and Endfield Industries' for Endfield, from
the two wikis' `File:Rhodes_Island.png` and `File:Endfield_Industries.png`, baked once to
128px WebP in `icons/games/` (alpha times luminance, so the tower's black detail is cut out,
then white). The three games after them (PtN, Holodori, FGO, the owner's names for them)
have theirs from files the owner approved on 11 October 2026, baked the same way: for Fate/
Grand Order, Chaldea's laurel (the FGO Fandom wiki's `Chaldea Security Organization Logo`,
black on transparency, so its alpha is the shape); for hololive Dreams, hololive's triangle
(Wikimedia Commons' `Hololive 2026 logo triangle.svg`; hololive's mark, not the game's own);
for Path to Nowhere, the X of its logo (the wiki's `PtN Logo.png` is the name in white
across a red X of chain and brush, which one colour cannot hold and a 30px tile cannot
read, so the emblem is how red a pixel is, its gaps closed and its spatter dropped). A
squarer emblem dropped into `icons/games/` under the same name replaces any of them.
Which game a page belongs to is `gameOf()` in `shell.ts`, by the route: everything that is
not another game's is Arknights', so a link made before there were others still lands where
it did. `GAMES` beside it holds each game's front (the wordmark's link), its roster and its
word for its cast; a game's tile is `#nav-<its name there>`.

**On a phone (640px and under) the sidebar is a drawer**, since a rail would cost the grid a
column (it was a bar along the window's foot before, which the owner found was not a sidebar
at all). A menu button at the start of the topbar (`#side-toggle`) pulls it out from the left
over a dimmed page; it shows a "Games" heading and a close button, and a row per game with
the emblem and the name. It closes on the scrim, the close button, Escape, any change of
page (which is how picking a game closes it), and the window widening past 640px. While it
is out the topbar and the page are `inert`. Like the filter panel it animates whatever
`prefers-reduced-motion` says. **On hololive Dreams' and Holojang's pages the phone rules say the
bar's columns and the wordmark's place again** (`body:is([data-view^='holodori'],
[data-view^='holojong'])` at the foot of `styles.scss`): those pages' container queries, which
are more specific than the phone's rules, put the wordmark over the menu button, so a phone
there had no way to the drawer (a press on the button hit the wordmark) until 16 December 2026.

**The section links** (`.sections`, at the topbar's right end on every page) are the game's
own pages as a segmented pair: Operators and Events, the one showing filled in 群青. They
replaced a lone Events link, from which the only way back was the wordmark. The first goes
to the roster of whichever game is showing and is named for that game's cast (Operators,
Sinners, Holomems, Servants: `GAMES` in `shell.ts`); it stays lit on a dossier. Events is
Arknights' alone and hides on the other games. hololive Dreams names its three Songs, Holomem and Gacha Banner (Holomem was Characters from 31 October 2026 and Members from 8 to 26 December 2026; see "The words" under hololive Dreams; the route keeps gachas), led by the game's own crown (`#nav-home`, `icons/holodori/home.webp`, baked on 5 November 2026 from the favicon of hololive-dreams.com; no tooltip, the owner's ask) as a link to its front page, which lights it; it has three of its own, Songs,
Cards and Gachas, which show on its pages alone; its front page (`#/holodori`, where its
tile lands) lights the logo. On a phone they drop their glyphs, and hololive Dreams' four
take a row of their own under the wordmark, with the search box under them on its rosters.

**The fill travels between the two as a drop of water** (`sections.ts`; the owner's ask:
"a water drop or blob moving to another"). It is not the link's own background: a blob
(`.sections-blob`) sits under the link being shown, in a layer of its own under the links
(`.sections-goo`), and on a change of section it goes to the other link over 520 ms, its
front edge setting off first so that it draws out on the way, trailing a thinner tail
(`.sections-drop`) that it pulls in after it. The layer wears a second goo filter,
`#goo-drop` in `index.html` (the filter panel's blur and cut, with no rim and a blur of 3,
since a wider one would cut the tail away), which is what tapers the tail into the blob.
The move is written out as 25 keyframes for each of the two, not left to an easing: the
tail's length is the gap between two edges that each ease on their own. The blob is placed
by measuring the link, and a `ResizeObserver` on the links re-places it when one changes
size (another game's label, a phone's smaller type); CSS cannot lay it out against the
links, for the reason the filter panel's tab is measured. `markSection()` does nothing but
re-place for the link already marked, which matters: **a change of hash fires a `popstate`
and then a `hashchange`**, and until 21 October 2026 every view was mounted twice per
navigation because `onRouteChange` acted on both, the second call cancelling the move as it
began. The router now skips a route whose address is the one it last drew for (`drawn` in
`router.ts`, which `goHome()` also sets, since it changes the address through the history API
and fires only `popstate`), so a view mounts once. Like the filter panel it plays whatever
`prefers-reduced-motion` says.

**The topbar lays itself out by its own width**, a container query on `.topbar`, because the
sidebar takes a share of the window that the bar never has. **Its controls share one height**,
`--bar-h` (36px, 32 on a phone): the other game's pill, the search box, the section links and the
theme switch (6 December 2026; they were 26 to 38px). **The result count is a number inside the
search box** at its right end (`#search-count`), at every width; `#count` keeps the words for a
screen reader only (6 December 2026: a pill beside the box repeated the section link's word,
"63 holomems" beside "Talent"). With 960px or more the bar is one row: wordmark, search box,
then the section links and the theme switch at the far end. The search box is the one thing
that gives way, from 420px down to about 340. Under 960px it is two rows: the wordmark, the
section links and the switch above, the search box below at the bar's full width. **hololive
Dreams' and Holojang's pages take the two rows under 1280px**: with the other game's pill and
six section links one row wants about 1274px, and from 960 to 1280 the search box was squeezed
to nothing (found 6 December 2026). The phone rules at the foot of `styles.scss` lay the bar out
the same way by the window's width, which is what a browser without container queries is left
with, with the menu button first. Under 360px the wordmark shrinks to fit a 320px phone, and hololive Dreams' six section links take 5px a side so that they fit their row.

**The footer** (`#site-foot`, 18 November 2026, the owner's ask for "a footer and credit the sources") closes every page, below `#view` in `index.html`, so the Astro layout takes it from the same file and keeps it across a page swap (`data-astro-transition-persist`); it is in the flow, not pinned (`body` is a flex column and the footer's `margin-top: auto` holds it at the window's foot on a short page; 26 November 2026, the owner's ask, with the disclaimer on the left and a column to each source on the right), so a card page's voice dock (sticky inside its own section) always ends above it. `showShell` fills it from `footer.ts`'s table, one entry per game: its owners, and a line per source (Arknights: ArknightsGamedata, arknights.wiki.gg, Sanity Gone, AN-EN-Tags, Arknight-Images, ArknightsGameResource, the dossier's layout after Sanity Gone and the schedule's after Arkpedia; Endfield: its wiki, warfarin.wiki; Path to Nowhere: its wiki, the Chinese wiki, S1N; hololive Dreams: HolodoriDB, the official site, holodori.best, hololive Dreams Lab and Steam, hololive Fan Wiki, YouTube; Talent: the hololive official site, hololive Fan Wiki, HolodoriDB, YouTube; Holojang: its official site, COVER's announcement, Mahjong Soul, Gamerch; the Hololive page: hololive Dreams', Holojang's and Talent's outfit art, with its own owners line, COVER, QualiArts and Aiming, where each game's names only its own (hololive Dreams named Aiming, Holojang's maker, until 16 December 2026); FGO: Atlas Academy and its ODC-BY 1.0 licence), then a fan-made, unofficial, not-affiliated line, the repository link and, on the Astro site, the build's date (`DOSSIER_NOW` pins it; the SPA leaves it empty). The Astro pages draw only that fixed part at build time and the credit list is set when the page's script runs. **A new source is a line in that table**; the pages no longer carry credit lines of their own, but for the card page's "Numbers checked against holodori.best" link to that card. Its colours are the surface variables of the world showing (Path to Nowhere restates them for its wall, which the footer stands on), so it reads in every world and theme; on Path to Nowhere's roster, the wall being a window tall, the footer is a scroll below it. Styles: `_footer.scss`.

**Breadcrumbs** (`crumbsHtml` in `format.ts`) open a dossier and the schedule: the way back
as a pill with a back chevron ("‹ Operators", or "‹ Sinners" on a Sinner's page), a chevron, and the page's own name, in the
small caps the section labels use. A long name ellipsizes before the pill gives way.

### Grid (`src/web/views/grid.ts`)

Reads the bundled index through `src/web/operator-index.ts` and makes **no network requests
for data** (only images). Cards are built 48 at a time as the page nears the end of what
exists: all ~430 at once was ~550 ms of paint and layerize before first paint, and held
back every portrait request until it finished. The topbar's search box sits on the left,
beside the wordmark, 420px wide where the bar has the room (see above). It is one box with the Filters
button inside it at its right end: `.search-wrap` draws the one fill and the one line, so
nothing in the outline says where the field (`.search-field`) stops and the buttons' part
(`.filter-tab`) starts. Every corner follows the box's own radius, `--box-radius` (8px):
what sits inside the box is inset `--box-inset` (4px) from its outer edge and takes the
radius less the inset (4px), so inner and outer corners turn about the same centre. The
box's magnifier is its clear button: it turns into a cross once there is text
(a quarter-turn and a fade, played whatever `prefers-reduced-motion` says, like the filter
panel), and pressing it empties the box. The result count is a number inside it, before the magnifier. The Filters button opens a popover that hangs from the search box, as wide as the
box, and closes on the toggle, the close button, Escape, or a press anywhere outside the
cluster (a press in the search box is inside it: typing a name while picking filters is one
job). While it is open, Clear and the close button unfold beside the toggle
(`.filter-extra`, folded to no width when shut).

The popover is a folder with a tab. Its body hangs flush from the box's lower edge; its tab
stands up inside the box's right end, behind Filters, Clear and the close button, so the
buttons that work the panel sit on the panel's own tab and the field sits in the notch
beside it, closed off into a box of its own. Two of that box's corners are round: the top
left, which is the search box's own, and the bottom right, where the shape turns round the
end of the field. The other two are turned inside out: the outline's top edge runs flat
from the field on over the tab's corner, its left edge flat from the field on down past the
body's, and the field's boundary there is the round corner of the tab, or of the body,
curving in to meet that edge. That is the owner's mock; a pass that left those two joins
square, with no curve, was sent back. The
shape is two plain blocks behind the panel (`.blob-tab`, `.blob-body`), run together by an
SVG "goo" filter in `index.html` (blur, then cut the blur back to a hard edge, then a 1px
rim); the panel's own content sits over them unfiltered. The body starts at the box's lower
edge. The blocks are square, and the filter's blur is what rounds every corner of the shape:
a corner comes out at about 1.86 times the blur, and 4.3 makes that the box's 8px, so the
tab and the panel's foot carry the radius of the box they hang from. The two corners the
field turns inside out are not the filter's, though. The tab's top left and the body's top
left are put out of sight behind the field (the tab block runs 12px further left than the
buttons, and a stub stands up from the body's corner, `.blob-body::before`), and the round
corner seen at each is drawn by the field: `.search-field::before` and `::after`, 9px
squares whose radial gradient leaves the inside of the curve clear, draws the line along
it and fills the rest with the field's fill, with the flat edge's line as a border down one
side. So the curve is the field's own line and turns the accent with it. The top right one
fades in with the field's line; the bottom left one, and that corner of the field going
square, wait 0.56s for the body, which is within 2px of the edge by then. The field's bottom right
corner is a little tighter than the filter's (6px) and is the only line there, with the
shape solid behind it. Filters gives up its lit state for a quiet outline while the panel
is open, like Clear beside it. The box is on a layer above the shape. Open, the box's own
fill and line fade out, which is what uncovers the tab, and the field shows the fill and
line it keeps underneath (its border lies exactly on the box's, by negative margins, and
its fill stops short of it). Both blocks stop 1px short of the box's edges, so the filter's
rim, drawn outside a block, lands on the box's own border line. The tab ends where the body
begins and no lower: two blocks that only touch still join, because their blurs add, and
nothing is left hanging under the box when the body has run back up. `grid.ts` measures the tab's width and the box's height with a
`ResizeObserver` (`--tab-w`, `--box-h`): the first moves with the Filters label and all
through Clear and the close button folding. CSS anchor positioning cannot do that job here:
a `filter` makes its element the containing block for everything positioned inside it, and
an anchor has to be reachable from that containing block, so the blocks inside the filtered
layer cannot anchor to the buttons outside it. **It opens as a folder** (25 October 2026, the
owner's pick of five tried, after a pour and an iris): the body is clipped, and a strip as
wide as the tab drops down under it, then the panel opens out from it to the left; closing
folds it back in and the strip goes up. Two registered numbers, `--fold-down` and
`--fold-out`, drive the clip's bottom and left edges on timings of their own, so a press
mid-way turns it round where it is. The blocks never fade, because the filter cuts on
opacity. Once it is open out, **the panel's lines rise into place one after another**
(`riseLines` in `filter-box.ts`, 16px over 380 ms, up to 70 ms apart): a line is the largest
boxes standing at one height, so a frame of buttons moves with its frame and tiles that
wrap move as two lines. It is played from the press that opens the panel, not from CSS,
since the panel is rebuilt on every change. **Shutting is the same backwards** (the owner's
ask): the lines sink out from the last up (`sinkLines`, 12px over 220 ms, up to 40 ms apart),
and only then does the view close and the folder fold in, about 1 s in all. The view's state
stays open while they sink, so every way to shut (the toggle, the close button, a press
outside, Escape) goes through `sinkLines`; the toggle pressed again meanwhile reverses them
and keeps the panel open (`unsink`). A chevron after the Filters label turns over while the
panel is open. `#more-filters[hidden]`
keeps its layout: the shape takes its height from the panel and still has to run back up.

**It animates whatever `prefers-reduced-motion` says, on purpose** (the comment on
`.filter-pop` has the reasoning). On Windows that setting is the "Animation effects" switch,
off on the owner's machine, and with it honoured the panel appeared and vanished with no
animation at all. An earlier rule honoured it only half, by a specificity accident: the open
state still animated and the close did not, which is what "the close has no animation" was.
`card-spin.ts` takes the same view of that setting.

Inside the popover: class tiles (glyph over name, four across); Archetype / Subclass tiles in
the same style, grouped under a header per picked class and shown only once a class is picked
— multi-select, where a picked branch narrows only its own class (Caster + Supporter + Mech-accord
Caster is every Supporter plus the Mech-accord Casters), and a branch that would yield nothing
under the other filters dims; a six-segment rarity group tinted by rarity; collab
chips; a Server button split in two, GLOBAL and CN (the CN-only operators), each half with its count;
a Game mode button split in three the same way, ROSTER, IS and SP (the operators only
Integrated Strategies or Stronghold Protocol lends); an Obtain button split in two, WELFARE
and OTHER (the operators an event, an anniversary or Integrated Strategies gives free, the
index's `welfare`; 25 October 2026); and an Advanced options disclosure
holding Sort (Release order / Name — clicking the
active one reverses it) and multi-select recruitment tags with an any/all mode.
`renderMore()` rebuilds the panel on every change and restores focus to the equivalent
control afterwards. A pressed control is held down at 0.92 (`:active` in `styles.scss`), and
its replacement after the rebuild settles from there with a small overshoot (`settlePress` in
`filter-box.ts`, 220 ms; the Endfield and `card.ts` panels do the same). Operators without a `releaseDate` sort last in both release directions.

### Detail view (`src/web/views/detail.ts`)

A deliberate clone of **Sanity Gone's** operator page (`sanitygone.help`) — layout, control
set and information architecture all follow theirs, so read
[SanityGoneAK/sanity-gone](https://github.com/SanityGoneAK/sanity-gone)
(`src/components/operator/`) before changing the shape of this page:

- **Page** — the selected artwork fills a fixed background at low opacity, faded into
  `--bg`. Art column left (breadcrumb, splash, a vertical skin-thumbnail rail overlaying
  the art, illustrator caption); a fixed data panel right, collapsing to one column below
  1200px. The still holds its square before it loads (`.splash-art`), with the outfit's
  avatar blurred in its middle (`.splash-wait`) until it does. Clicking the art opens `art-viewer.ts`: a centred modal `<dialog>` popup (960×840
  at most, the page dimmed around it, an X in its top-right corner) with the piece at 2048px;
  zoom, 50–400% (every piece opens at 100%, which fits the stage), by buttons, slider, wheel,
  a two-finger pinch on a screen or a trackpad; drag to pan once zoomed in; and every piece
  the operator has by arrow buttons, the arrow keys, a thumbnail row, a sideways drag at 100%
  or below, or a two-finger sideways swipe on a trackpad. The piece's name is at the bar's
  left and its "2 / 3" count at the right, in the popup's bottom-right corner. The
  stage sets `touch-action: none` and reads every gesture itself from pointer and wheel
  events (a trackpad pinch is a wheel with ctrl held; Safari's is its own `gesturechange`).
  The page takes whichever piece was showing when it closed. A single piece (a hololive Dreams card's
  illustration; 31 October 2026) opens as a frame of the picture's own shape with no arrows or
  bar: the close button floats on its top-right corner and the zoom (minus, slider, plus, and
  the percent, which fits again) in its bottom-right one. Zoomed out below fit, any piece is dragged where it is wanted and stays there.
  The zoom and the drag move the picture's frame (`.av-art`), not the picture, and a caller may
  pass `srcOf` (the address a piece is shown at) and `onShow` (told each piece with that frame,
  to lay something over it): Path to Nowhere's animated outfits use both.
- **Skin rail** — renders each outfit's **55 KB square avatar**, not its illustration.
  Pointing 64px thumbnails at full art meant SilverAsh pulled 16.4 MB before the page
  settled; avatars put that at ~2.9 MB. A missing avatar falls back to the illustration.
- **Animated art and the sprite** (24 November 2026, the owner's "media such as L2D") — an art
  piece the game animates has a "Live2D" switch in its caption (a play glyph and a track),
  which plays the animated illustration in place of the still (on at first since 27 November
  2026, the owner's ask, though one is 1 to 10 MB; **off at first on a phone**, 640px and
  under, where it and the sprite, two videos with alpha at once, dropped frames: 29 November
  2026, the owner's ask after a day of it on by default there, and after the sprite was moved
  into the gallery on phones for a day and moved back; kept from operator to operator; the art
  viewer plays it too while the switch is on, over the piece's frame through `onShow`, so it
  zooms and drags with it, and gives way to the 2048px still past 100%, since the
  recordings are 1024px and showed their pixels zoomed in; 28 November 2026), and every piece
  with a battle sprite plays it,
  looped, in the art's bottom-right corner (on a phone in a row of its own under the art) (a 220x225 box, the recording's full height, that
  takes no pointer events). The animation has no background: the game builds it from its own
  particle effects in the scene, and no source checked (the wiki, ArknightsSpines' idle
  WebMs, the Spine atlases) has it, so the still stands behind it as it is
  (`.splash-backdrop`, the owner's pick over leaving it bare or blurring it). **The recordings
  are framed by the game's camera, not the illustration** (26 November 2026): their figure was
  drawn at 0.68 to 1.07 of the still's and up to 20% of the box off it, so the still showed a
  second figure. `node scripts/measure-l2d-fit.mjs` (by hand, after a build that adds
  animations; needs local Chrome or Edge) matches each recording's first frame to its still
  into `scripts/lib/l2d-fit.json`, `[k, dx, dy]` by file name; the build puts it on the art as
  `l2dFit` and the page draws the video at `translate(dx%, dy%) scale(k)` (68 on 27 November
  2026, all checked by eye; a best at the search's edge is searched again wider, which
  Texas the Omertosa's Elite 2 render needed at 1.68). An unmeasured one
  plays unmoved and the build names it. Both are arknights.wiki.gg's screen recordings, WebM on
  transparency, played from the wiki and not downloaded: the payload's `arts[].l2d` and
  `arts[].sprite` (`fetchWikiVideos` and `addVideos` in `build-operator-index.mjs`, one
  listing of the wiki's WebMs). **Not the game's Spine files**: playing those needs the Spine
  runtime, whose licence asks for a paid Spine Editor licence. The wiki names a file
  `<Name>.webm` (the sprite), `<Name>_L2D.webm` (Elite 2's animation) and
  `<Name>_Skin_<n>[_L2D].webm`, where n is the outfit's place among the operator's outfits by
  release (`getTime`): 1,211 of 1,427 pieces have a sprite and 59 an animation (38
  operators); the one file that rule misses is Amiya (Medic)'s, numbered across Amiya's forms.
  A browser on another origin may play them; a fetch with a browser's user agent and no cookie
  is refused (403), which is why the build asks with its own. **A piece the wiki has no
  animation of takes ArknightsSpines' render** (`ArknightsAssets/ArknightsSpines`, cn branch,
  `illust/Idle/dyn_illust_<skin>.webm`, on transparency, played from GitHub's raw host;
  `fetchSpineVideos`, matched by the skin's `dynIllustId`, less its `_2` for Elite 2): 9 more
  on 24 November 2026, so 68 of the 94 the game animates. That branch was last updated in July
  2025, so the 26 left are the newer pieces.
  **`npm run ak-l2d-check -- <site-url> [ids]`** (`scripts/ak-l2d-check.mjs`, 29 November 2026)
  opens every operator with an animation at 1400 and 375px: the animation and the sprite play,
  the first frame lies on the still, the switch and the viewer work, and a phone starts with
  Live2D off and the sprite under the art. The fit is judged by correlation, since the game lights
  a recording otherwise than its still. Its first full run found two wrong fits, Ines's Melodic
  Flutter (small and low) and Nian's Unfettered Freedom (4% small): those two entries in
  `l2d-fit.json` are set from that match, checked by eye, and `measure-l2d-fit --force` would put
  the wrong ones back.
- **Panel** — a 4px band in the rarity's colour, then faction badge + the stars over a serif
  operator name (the alter epithet in `--dim`) + class / branch / position row (the stars sat
  at 8px on a tinted strip until 2 December 2026; Endfield's dossier keeps that strip). The badge is the operator's most
  specific faction (team, else group, else nation), painted as a luminance mask in one colour
  for every operator (the accent's gold at 60%, as on the back of a card; it followed rarity
  until the owner found that odd, and gold was their pick over a pale neutral). A crossover
  operator shows its collab's own logo there instead (Persona 3 Reload, Monster Hunter, Ave
  Mujica, Delicious in Dungeon; see `collabLogo` above), because the game files the Rhodes
  Island badge under `sees`, `mujica` and `laios`. **LIMITED** sits in the artwork's
  top-right corner (`splashTagsHtml`), for the 26 operators the CN gacha table's LIMITED
  pools name plus every collab operator (27; they come from LINKAGE pools, which that table
  doesn't flag). It and the other tags are the same outlined pill, stacked one above the
  other at one width: a grey "Upcoming" (CN-only), a grey "IS" or "SP" (an operator only
  that mode lends), "Welfare" in the text colour (a free operator, the payload's `welfare`),
  and LIMITED in the rarity colour. All but LIMITED carry a tooltip. Beside the name they
  squeezed it on a phone. The branch name carries the
  class trait as its tooltip. Position is Melee, Ranged, or — the reference's rule —
  Melee & Ranged when the trait says the operator "can be deployed on ranged" tiles.
- **Tabs** — Attributes, Talents, Skills, Modules, RIIC, Misc. Every panel opens with its
  own controls above a rule. **Elite and potential are shared state across panels**, unlike
  the reference, which resets them per tab.
- **Attributes** — elite button group, level slider + typed input, module checkbox/pills
  (never disabled: picking a pill turns the module on; 2 December 2026, with the words
  "Elite" and "Potential" before their controls),
  trust checkbox + 0–200 input, and a potential menu of the game's rank badges with no words
  (a menu button, since a native `<select>` can't show images). Like the reference it offers
  Potential 1 plus only the ranks that change a stat shown here — Makoto Yuki gets 1, 2, 4, 6.
  The trust bonus scales by
  `min(trust, 100) / 100`. Attack speed from potentials and modules shortens the attack
  interval as the game does, `interval × 100 / (100 + ASPD)`, without the reference's
  rounding to a 30 fps frame (so Kal'tsit's PHY-Y reads 2.66 sec where it reads 2.67). Stats render as a two-column `dl` with a centre rule, then what
  promoting into the selected elite costs: LMD (from `gamedata_const.evolveGoldCost`, which
  the phase's own `evolveCost` leaves out) followed by the materials.
- **Talents** — elite button group and the same potential badge menu, here offering
  Potential 1 plus the ranks that change a talent unlocked at or below the selected elite
  (Makoto Yuki: 1, 3, 5). One live version per talent — the strongest the elite and potential
  unlock — under its unlock elite's badge and a serif name. A talent with a range of its own
  (28 operators) shows it under the description, overlaid on the operator's only when the
  talent replaces it (`talent_override_rangeid_flag`: Tomimi, Bena, Specter the Unchained).
  CN-only operators' talents stay in Chinese where AN-EN-Tags has no translation; the
  reference shows the same.
- **Skills** — skill pills + a 1–10 rank slider with a field you can type into (`5`, or `M2`
  in either case), both blue where the level's are gold, as in the reference. Then the skill
  header (trigger type and SP recovery type, coloured per type), an SP-cost / initial-SP /
  duration row, the description, the skill's range overlaid on the operator's (added cells
  blue, removed cells red), and what reaching the selected rank takes: its elite/level
  requirement (omitted at Elite 0 Lv1, as the reference does), for M1–M3 the training time —
  ours, the reference has none — and the materials. The recovery label is the game's "Auto"
  where the reference says "Per Second".
- **Modules** — module pills, stage pills and the potential badge menu (the ranks the stage's
  changes are written for). The game's type badge, the module's name and code; its stat
  changes as glyph / name / value rows, two or three across; what the stage does to the trait
  ("Trait (Added)" for an extra line, "(Updated)" for a rewrite) and to the talents ("Talent N
  (Updated)", "New Talent (Added)"), each the strongest candidate the potential unlocks, with
  what it changes marked in value-up blue — `markChanges` in `format.ts`, a word
  diff (the game data carries no such markup itself). A toggle on the name's row picks what
  it is a change from: **vs no module**, the operator's own trait or talent at Elite 2 and the
  same potential, where an added line is all marked; or **vs prev. stage**, the same effect
  one stage down, which marks only what this stage moved (stage 1 has no previous stage, so
  the toggle is disabled there); the
  module's illustration (resized through `artUrl`, the upstream PNG is ~300 KB); what
  unlocking or reaching the stage costs; the unlock missions; and the flavour text in a
  collapsed `<details>`, since it can spoil the story.
- **RIIC** — elite button group (only the elites some base skill unlocks at), then one live
  stage per base skill: its badge, serif name, an unlock badge when it needs more than Lv1,
  and the description. Stages are grouped by `bases[].slot`, the game's own `buffChar` entry,
  because an upgrade is often renamed outright ("Penguin Logistics α" into "Logistics
  Expert"); matching on the name is only a fallback for a payload baked without the slot.
- **Misc** — the reference's handbook layout, from `handbook_info_table` (baked into each
  payload as `handbook`, a list of titled files): recruitment tags, Profile, Basic Info beside
  the Physical Exam (a robot's Performance Review), Infection Status with the Clinical
  Analysis on a plate, then every other file — Archive Files, Promotion Record, Amiya's Class
  Conversion Records — as collapsed `<details>` under its own title. The token row follows
  (the operator's face beside `itemUsage` and `itemDesc`), then what the reference has no
  place for: trait, obtain source, the potential ladder, every named outfit and a fact
  list. CN-only operators' files are the CN table's, in Chinese; the Persona 3 operators'
  files have titles of their own and all show as collapsed sections.

Costs render as the reference's material discs (`costListHtml` in `detail.ts`): a 52px circle
ringed and washed in the item's rarity colour, the baked icon filling it, and the count in
a dark badge formatted compact ("180K"). The names come from `items.json`,
which holds only the materials some payload references; an id it lacks still shows its
count, unnamed, rather than the cost silently looking cheaper.

Descriptions are rendered by `descriptionToHtml` in `format.ts`, not `cleanText`: the game
data is a markup language (`<@ba.vup>+{atk:0%}</>`), so tags become styled spans and
`{placeholders}` are interpolated from the entry's own `blackboard`. An unresolvable key
renders as the raw token rather than vanishing. `$` tags (`<$ba.sluggish>`) are game keywords:
they render muted with the game's own definition ("Slow: -80% Movement Speed") from
`game-consts.json`, shown by `tooltip.ts` — one floating tooltip for every `[data-tip]`, on
hover (after a 300 ms rest, so the grid's cards don't flash theirs), on a tap, and on
keyboard focus. Every tooltip on the site goes through it; no element carries `title`. That covers ~98% of keyword uses; the rest render without one.

Not cloned, for lack of data: **summon/token** stat blocks, the Misc tab's potential-token
row, and outfit prices. `src/web/icons.ts` draws the stat, skill and position
glyphs inline rather than fetching them — ATK, attack interval, block, DP cost and the three
position glyphs are Sanity Gone's own drawings (GPL-2.0 via iansjk/sanity-gone), since the game
ships none. The elite and potential badges are the game's own art, baked by the build.

### Events view (`src/web/views/events.ts`)

The Global server's schedule, after **Arkpedia's** Schedule page (`arkpedia.net/schedule`),
as three tabs that are routes of their own: **Events** (`#/events`), **Headhunting**
(`#/events/pools`) and **Calendar** (`#/events/calendar`).

The two lists share one layout: sections of banner cards — Live now, Upcoming (announced for
Global), and Predicted (run on CN, not yet announced for Global). A card is the banner, the
kind as tags (Side Story, Vignette, Rerun, Crossover, the Celebration / Festival / Carnival
group…; for a pool Standard, Kernel, New Operators, Limited, Joint Operation…), the name, the
dates in server time (UTC-7) and a countdown; the dates' tooltip gives the reader's own
time, or for a prediction the CN run it came from. An event whose stages have closed stays
under Live now until its shop does, reading "Stages closed · Shop closes in 3d". A pool card
also lists its featured operators, highest rarity first, in their rarity's colour, each a
link to the dossier. Which section a thing is in is decided at render time from the reader's
clock, since the page is read for up to a week after the build. The countdowns are a live
clock, to the second ("3d 18h 26m 05s"): the schedule is baked but "now" is the reader's, so
one `setInterval` rewrites each card's line every second and rebuilds the list when
something starts, closes or ends. The views have no unmount hook, so the timer stops itself
once its panel is gone from the page.

The calendar is one month of the server's days, a grid per week: the dates in the first row
and a lane per overlapping bar under it. An event is a filled bar, a prediction a dashed
one, what is running today takes the accent, and a Headhunting toggle adds the pools as
outlined bars. Previous / next stop at the first and last month there is anything to show
(the build keeps 92 days of what has ended, so the current month is whole). The month and the
toggle are module state, kept across visits like the grid's filters.

`scripts/build-event-index.mjs` bakes `events.json`. **Events come from arknights.wiki.gg's
Cargo tables**: `Events` (English name, type, rerun / crossover flags, CN-exclusive flag) and
`EventServerDetails` (each server's start, end and banner, times in UTC). The game's own
`activity_table` was the other candidate and lost: it names a CN-only event in Chinese, has
no Contingency Contract, and knows nothing of a Global event until the client update that
carries it, where the wiki has one as soon as it is announced. It is still read for the one
thing the wiki lacks, `rewardEndTime`, when the shop closes: the game's activity for an event
is the one that ends on the same second and starts within two days (the names differ).

**Pools are a join.** The wiki's `Banners` table has every pool's featured operators, and the
dates of the named ones on both servers. The rotating standard and kernel pools it lists with
no dates at all, so those come from the game's `gacha_table`, matched by number: the Nth
standard pool the game has opened ("Rare Operators…", `NORMAL` / `DOUBLE` rules) is the
wiki's Standard Pool N, and likewise `CLASSIC` / `CLASSIC_DOUBLE` for kernel, whose operators
the game names by id in `dynMeta`. The wiki's operator names are matched to the index blind
to punctuation and accents ("Kal'tsit - Esperanta" for "Kal'tsit·Esperanta"); one that does
not match stays a plain name.

**A predicted date is the CN run plus a lag in calendar days**, each server's own (CN is
UTC+8, Global UTC-7): the median, over the last 10 events both servers have run, of the days
between the two starts (159 in October 2026), put on Global's hours (opens 10:00, closes
03:59 server time). That reproduced Arkpedia's predicted schedule to the day for three months
ahead. Two things override the usual lag. **A neighbour's:** anything that opened on CN
within 4 days of an event whose Global date is known takes that event's real lag, which is
how a pool lands on the day its own event was announced for. **The anniversary:** the CN
summer carnival (the wiki's `Carnival` group) is pinned to 16 January, Global's launch day,
where it has opened in 2024, 2025 and 2026 (the Friday before in 2022 and 2023), and its
pool follows it. Nothing after the carnival is moved: in past years the lag was back to
normal by the next event, and Arkpedia's later predictions, which run 10–16 days after ours,
could not be reproduced from any rule. A CN run whose predicted Global end has passed with no
Global run is dropped as not coming, as is the event the wiki flags CN-exclusive.

Banners are the wiki's 1560×500 PNGs (~1 MB), fetched as its 960px thumbnail and re-encoded
to WebP (~50 KB), for the events and pools the lists show (~32 files). Files are named for
the wiki image, not the event, so an event's banner changing from the CN one to the EN one is
a new file; ones nothing listed uses are deleted. None of this is load-bearing: with the wiki
unreachable the last build's `events.json` is kept, or an empty one written, and the page
says it has no schedule; with only the game's tables unreachable the schedule is written
without shop times and rotating pools.

Not built: Arkpedia's birthdays on the calendar and its pull planner.

### Endfield (`src/web/views/endfield.ts`, `endfield-detail.ts`)

Arknights: Endfield, the second game. It was the owner's "you pick one", and picked because
its wiki (`endfield.wiki.gg`, the same platform as the Arknights one) keeps the same kind of
Cargo table the Arknights build already reads, and because an operator there is close enough
to one here to go on the same card.

**The roster** (`#/endfield`) is a showcase, the owner's pick of three directions on 22
October 2026 (a design canvas of Endfield's and FGO's directions, built with the real art):
one operator at a time, their splash art at full size on a drafting grid with a ruler down
its edge, their element written out huge behind it in outline and its colour, and their file
on a plate beside it: rarity as ticks in the game's colours (6★ orange, 5★ gold, 4★ violet),
the name in wide capitals, faction, class / element / weapon with their glyphs, the quote,
the tags and an "Open dossier" bar in the yellow. Under it a filmstrip holds every operator
the search and the picks leave, in a group to each rarity; a frame, the plate's arrows or
the arrow keys anywhere in the showcase put an operator up (only the feature is redrawn, so
the strip keeps its scroll), and the operator up is kept across visits and through a search
that keeps them. There are 36, the Endministrator's two forms as two. Under 900px the art
goes over the plate.

**The filmstrip is a carousel of faces** (3 December 2026, the owner's picks: frame B of two,
the carousel of two sizes, frames cut from the splash). A frame is 104x156, the operator's face
and shoulders, with their element as a 3px rule along its foot; the one up is held in four
yellow corner marks (the drafting grid's registration marks), and the pointer draws them in
ink. The strip snaps to a frame (`scroll-snap-type: x proximity`) and the operator put up
scrolls to its middle. Frames stand 20px apart, so the marks (6px out from a frame) never
reach the next one, and an arrow at either end (`.ef-strip-go`, 6 December 2026, the owner's
"make this a carousel") turns the strip 80% of its width that way, and at the far end goes round to the other end
(the owner's ask, the same day); a strip that all fits has none, and neither has a touch
screen, which swipes. The arrows are bars beside the strip, as tall as a frame and on its line
(the owner's ask, the same day, after square buttons over the fade), 16px wide in the signal
yellow with an ink glyph (ink with a yellow glyph under the pointer) and 8px from the frames
(the owner's "thinner and closer", the same day; they were 28px of paper), so the strip has no
scrollbar, which would push the frames 8px off that line. A mouse drags the strip: a press that
moves 5px is a drag, snapping waits for its release, and the click that ends it is swallowed. It was a 54x108 frame of the whole 180x360 bust at 78% opacity, where a
face was about 12px across and the owner found it poor beside the Arknights cards. **The
frame is baked, not cropped in CSS**: `build-endfield-index.mjs` cuts it from the 2048px
original of the splash at 336x504 (`endfield/frames/`, about 39 KB each), so it is sharp on a
2x screen; the 180px bust, enlarged in CSS, was soft. **Where it is cut is a setting,
`scripts/lib/endfield-frames.json`**: a box to an operator on the 1024px splash (left, top,
width; the height is the frame's 2:3), set with the owner one by one on 5 December 2026. The
frame is the figure from the head to about the knees (the owner's "zoom out wider, focus on
their pose", after the face-and-shoulders crop of 3 December), and every operator is aligned:
the eyes 26% down the frame and the face about 12% of its width, so that no one looks bigger
than the rest. **An operator the file lacks is framed by the same rule from their bust**:
`scripts/lib/endfield-thumb.mjs` finds the bust on the 1024px splash by normalised
cross-correlation (a coarse search at 128px over every size, then a fine one at 512px; every
operator scored 0.93 to 0.999 on 3 December 2026, about a second each), and the box is 1.8
times the bust's width, centred on it and dropped (the file's boxes on average, not aligned by
eye). A match under 0.8 is taken as a miss and the frame left out with a warning. A new
operator's frame is the owner's to adjust: their line in the file. **The box a frame was cut
with is recorded** (`endfield/frame-boxes.json`, beside the roster), so a frame on disk is kept
until its line in the file changes, and then cut again; a new operator costs one 2 to 7 MB
download. A frame with no record (restored from the image backup, which has no JSON) is cut
again. A box past the art's edge is filled out with transparency. A frame that will not load falls back to the
bust, hung from its top, and then to the first letter. A 1440x900 window shows the strip whole
at its foot (the feature is `100vh - 307px`); a window under 820px tall takes the frames to
84x126.

A design pass of 28 October 2026 (the owner's "further improve them") fitted it to the
window. **The feature is the window's height less the topbar and the strip**, and the stage
is a size container that asks for no height of its own, so it stretches with the plate and
never leaves concrete under the art; a window under 820px tall tightens the plate and drops
the profile so the strip stays in sight. **The element's word is sized to fit the stage
whole**, from its letter count (`--len`) and the widest capitals measured (Cryo's, 0.81em);
cut off mid-letter it read as noise. The plate carries the rest of the profile under the
specs (gender, birthday, the two attributes, headhunting), which filled the gap a tall
window left. The strip moves sideways under a mouse's wheel (the page's again at either
end) and fades at an edge it has more past. The game's glyphs, drawn light for its dark
screens, are inverted to ink wherever they sit on the paper (the plate, the panel's tiles,
the dossier's header), and the panel's 4★ and 5★ labels are taken darker to read on it. A
search that leaves nobody is the plate's own empty file with a button that clears the box
and the panel. The element colours are ours (Electric is violet so it never reads as
the yellow); the game's own were not checked. The Events section link is Arknights' and is
hidden; Operators links here.

**The world** is the game's own interface, on both its pages (`body[data-view='endfield']`
and `'endfield-detail'`, `_endfield-grid.scss`): off-white and concrete, ink, one signal
yellow, Archivo at its widest for names and JetBrains Mono for codes (Google Fonts' variable
Latin cuts, self-hosted; the owner approved the download on 22 October 2026). Like Path to
Nowhere's it is the site's surface variables restated, so the sidebar, the topbar and the
panel follow; the game showing is its emblem in ink on the yellow, the section link ink with
the yellow on it. The dossier is still the Arknights dossier's parts on that paper, its
header band paper with an ink rule (the Arknights header's charcoal glass left the ink name
unreadable) and the name in the roster's wide capitals.

It has the topbar's search box and filter panel, which are the same elements the Arknights
grid works: whichever grid mounted last has them, each keeps its own state, and every handler
is assigned, not added, so that only one grid is listening. The search is by name. The
panel's groups are Class (6 tiles), Element (5), Weapon (5), Rarity (4 to 6) and Faction (9
chips): any pick within a group, every group across them. Its buttons carry `data-group` /
`data-value` where the Arknights panel's carry `data-kind`, so that neither grid's handler
takes the other's buttons in the half second the panel takes to hide after a change of page.
`filter-box.ts` has the two things both grids need, `focusSelector` and `watchFilterTab`; the
rest of the box's and the panel's handling is a second copy of `grid.ts`'s, about 45 lines:
a change to either there has to be made here too.

**The dossier** (`#/endfield/op/<id>`, `views/endfield-detail.ts`) is on the Arknights
dossier's layout: the splash art behind the page and in the art column, and in the panel the
rarity strip, the name (with the form, for the Endministrator), class / element / weapon
with their glyphs, the quote, a fact list (faction, gender, birthday, main and secondary
attribute, headhunting, expertise, hobbies, gift preference; a row the wiki has nothing for
is left out) and the tags. All of that is from the roster index. **It does not read the
per-operator payload yet**, so it has no attributes, potentials, skills, talents, base skills
or file; `fetchEndfieldOperator` and the payload's types in `endfield-index.ts` are there
for that pass, and the page's body is one function per section so that those sections are
appended. An id the index lacks reads "Unknown operator".

`scripts/build-endfield-index.mjs` bakes all of it from the one wiki. From its `Operators`
table: `endfield/operators.json` (id, name, rarity, class, element, weapon, faction, tags,
and the profile: gender, birthday, quote, expertise, hobbies, gift preference, main and
secondary attribute, headhunting; a '???' the wiki writes for "not known yet" is dropped;
highest rarity first, then by name); each operator's portrait, the image the table calls
`tooltip`, which is the same 180x360 bust as an Arknights card's (the Endministrator's two
are a little smaller), re-encoded to WebP at about 21 KB; and each one's splash, fetched as
the wiki's 1024px thumbnail of a 2048px PNG and re-encoded to WebP (8.5 MB for the 33). The
16 glyphs are the files the wiki keeps under each class, element and weapon type's own name
(`Guard.png`, `Great Sword.png`), baked to 64px WebP; three of them (Guard, Caster, Defender)
carry a soft shadow, so they are shown as pictures, not painted as masks. And from each
operator's own page, read 50 pages to a request and parsed by `scripts/lib/endfield-page.mjs`:
`endfield/operator-details/<id>.json`, with the rest of the file (full name, race, the
physical exam, what each expertise and hobby is, the profile), attributes at six levels,
potentials, skills with their twelve ranks (Arcane's two sets, each under its form's name),
talents and base skills. The Endministrator's two ids share a page and so a payload. Costs
are left on the page, as are the lead paragraph, the recommended weapons and the voice
actors.

Images already on disk are kept; the payloads are written again every build. None of it is
load-bearing: with the wiki unreachable the last roster is kept, or an empty one written,
and the page says it has no operators; a single image or page that cannot be had is named
in that set's summary line and whatever is on disk for it stays. An operator whose bust the
wiki has no file of is cut from their splash art instead (`BUST_FROM_SPLASH` in the script:
a box on the 1024px splash, set by eye, 180x360 out; Si's, 28 October 2026, the owner's pick
of two crops: her table row names a `Si tooltip.png` the wiki never had; Argent Flow's and
Kay's are cut the same way). A new operator whose bust the wiki lacks needs a box added there
by hand; until it has one, its bust is the game's card icon from warfarin.wiki (29 November 2026,
the owner's approval; 150x210, scaled up, so softer than a cut, and a warning says so; none today).
A cut bust, or one of warfarin.wiki's (its Exif says so), is dropped at the
start of every build, so the wiki's own bust is fetched the build after it has one. One with
none of the three is marked `noPortrait` in the roster, so the filmstrip shows its first letter
without asking for a file that is not there.

Not built: the dossier's sections from the payload, what anything costs, a release order.

### The other games' rosters (`src/web/card.ts`, `views/ptn.ts`, `views/holodori.ts`, `views/fgo.ts`)

Path to Nowhere, hololive Dreams and Fate/Grand Order (PtN, Holodori and FGO on the sidebar,
the owner's names for them) are the rest of the owner's plan of 20 September 2026 for the
site to carry the games they play. The sources were researched then, and each was checked
again on 11 October. FGO has a roster with search and filters, and no dossier: its cards
open nothing. Path to Nowhere has search, filters and a dossier per Sinner as well, and
hololive Dreams search and filters (all below).

**The owner means each game to have a design of its own in time.** Path to Nowhere's roster
is the first to have one (the line-up wall, below), hololive Dreams' the second (the
sticker sheet, below). Until a game's turn comes it is on the
Arknights card and the Arknights dossier's parts, and its pages copy what its own reference
site shows, in this site's elements.

**One card, one page.** `card.ts` has both. `RosterCard` is the Arknights plate with a
game's own words in its slots (name, epithet, class line, micro line, the word up the edge,
tags on the back, art, and `href` where the card opens a page), and `mountRoster(container,
roster)` shows a `Roster`: its items, the function that makes a card of one, the noun the
count uses, and what to say when the build baked nothing. The count goes in the topbar's
pill, and the cards are built 48 at a time as the Arknights grid builds its own. With
`find`, the page also has the topbar's search box and filter panel: the text the search
looks in, and a list of `RosterFilter` groups, each its values and one of four looks
(tiles as the Arknights classes are, a joined row as its rarities are, loose chips, or
badges), with `folded` for a list too long to stand open. A group of badges is laid out as
a row of a table, its name in a cell at the left and its choices beside it (`.filter-row`);
a badge can carry a picture before its name (`icon`), say something other than the value
it filters by (`text`), and a group can be sorted into named kinds, a line to each (`sets`).
Any pick within a group, every group across them. The search and the picks live in a `RosterState` the game's own view keeps, so they
survive a visit elsewhere in the same game and never show on another game's roster; going to
another game puts every roster back as it starts (`game-change.ts`, fired by `showShell`; the
Arknights and Endfield grids and FGO's class register their own resets; 17 November 2026). With `looks`, a switch
over the grid (`.roster-bar`, the Any / All switch's construction) chooses between two or
more ways of drawing the same cards, and `toCard` is told which (`name` is what a screen
reader calls the switch, "Card art" if not given); with `orders`, a second
switch beside it chooses the order they are dealt in (the first is the one a page opens in;
one with no `compare` is the roster's own, any
other a `compare`, and the sort is stable, so what an order does not rank stays as the
roster has it). With `switches`, the page has switches of its own before those two, each
answered by its own `pick` (Path to Nowhere's language, which mounts the page again), and
`prompt` words the search box where "Search <noun>…" would be the wrong language.
**A roster that is not a grid of cards gives `draw` in place of `toCard`**:
it is handed the element to fill and the items in the order to show them, with the look
and the order that are on, and draws its own page; the count, the search, the filters and
the two switches are still `card.ts`'s. The handling of the box
and the panel is `grid.ts`'s once more (assigned handlers, since every roster works the
same elements; `data-group` / `data-value` on the buttons, as Endfield's), written here
once for any game that asks; a roster without `find` puts the box away. Whichever roster
mounts words the search box for its own cast. Three things about the plate that a view has
to know:

- **`tier` is the colour and `marks` is the tab**, and the two are separate. `tier` (1–6)
  picks the rarity colour; `marks` is what stands on the tab, a character to a line. The
  stylesheet cuts a tab's edges under each rarity class for a tab of that many lines, so
  `card.ts` gives the tab the class of its line count and sets the colour by hand. A view is
  then free to put five stars in the top colour (FGO) or a year in the plainest.
  `marksLabel` is the tab as a screen reader is to say it, since it is not a rarity
  on every roster.
- **`art` is optional.** Without it the plate shows the name's first letter.
- **The plate is 1:2 and `.op-avatar` contains its picture**, which suits the Arknights
  bust and not Fate/Grand Order's figure: that game's own partial (`_fgo.scss`, loaded
  last by `styles.scss`) switches its page to `object-fit: cover`, scoped by the
  `data-view` its route puts on `<body>`.

On a phone the pill drops the noun and keeps the number (`.count-noun`): the section link
beside it is the same word, and "54 holomems" beside "Holomems" did not fit the row.

**PtN's, hololive Dreams' and FGO's art is baked**, by `scripts/lib/bake-images.mjs`, which
the three scripts call: each picture is fetched from its source once, four at a time, cut to what a card shows
of it and written as WebP beside the roster, and kept from then on (CI restores it with the
rest of the generated data; delete the directory to refresh). An entry's `art` is the baked
file's address beside the page, or the original's on the source's own host for a picture
the bake could not get, which is why FGO's partial keeps its rule: on a baked picture it
changes nothing. The owner approved those downloads on 11 October 2026 (143 PNGs and about
44 MB from the PtN wiki, 470 PNGs and 42.5 MB from Atlas Academy, which baked to 6.1 MB and
5.3 MB), and on 12 October the same PtN files a second time, with the 142 originals, to be
baked whole for the wall (285 files, about 125 MB, baked to 20.5 MB). On 12 October too:
11 illustrations from the game's Chinese wiki, for the Sinners the English wiki has no
original of (1200x1500 PNGs), and its 25 badges for `icons/ptn/`. And on 13 October 10
mugshots (`证件照`, 600x1200 PNGs, 274 to 616 KB, 4 MB in all, baked to 39 to 86 KB) for
the Sinners the English wiki has none of.

**Path to Nowhere** (`#/ptn`, 160 Sinners: the English wiki's 144, five it has no page for
yet, and 11 only the CN server has, all below). `scripts/build-ptn-index.mjs` reads
`pathtonowhere.wiki.gg`, which has no Cargo tables. A playable Sinner's page is one call of
`{{SinnerPage}}` (or `{{ReforgePage}}`, ten of them), and both templates file the page
under `Category:Playable Sinners`, so that category is the roster and the head of the call
is the Sinner's file. (`Category:Sinners`, the likelier name, holds the two templates and
nothing else.) The category is read as a generator with the pages' text, 50 to a request,
and the mugshots' addresses are asked for the same way: six requests a build. An entry is
id (the page title as a slug), name, number (what follows `MBCC-S-`, which is not unique),
rank, height in centimetres (every file has one, 115 to 191), tendency, libram, birthplace,
tags, and the pictures: `figure` and `figureOriginal`, the mugshot (the standing figure the
wiki's own infobox shows, `File:<page> Prisonphoto.png`, 150 of 160; the other 10 the
Chinese wiki's) and the original illustration (all 160, 11 of them the Chinese wiki's),
each baked whole, cut back to the figure's own edges and no taller
than 1100px, with its width over its height; and `released`, the day they came to the
Global server, which is not the wiki's (below). The order is rank S, A, B and then name.

Its two references are the owner's: the game's Chinese wiki (`wiki.biligame.com/wqmt`) and
`s1n.gg`. **The Chinese wiki is a source for the build as well as the model for the
pages** (`scripts/lib/ptn-bili.mjs`). It was taken for one a script cannot read, and it
is not: it runs Semantic MediaWiki, its `api.php` answers the build's own user agent and
its `robots.txt` does not close it, and one `action=ask` over `[[分类:禁闭者]]` returns
every Sinner with the properties its own roster filters by. The build takes from it each
Sinner's Chinese name (`nameCn`), its tags for them (`tagsCn`: 体系 and 角色TAG, 59 in
all, which are not the English wiki's 47 translated), whether they are limited or a
collab's (`limited`), whether they deal core damage (`core`), and the day they came to the
CN server. A row is joined to the English roster by the Chinese name the English page
gives, then the English name the Chinese page gives, then the number where only one Sinner
has it; that matched all 149, and **the 11 left over are on the CN server alone**
(`cnOnly`): five still to come to Global (Arancia, Daffodil, Famorene Eirene, Requiem,
Helix) and the six of a JoJo collab (the owner's choice of 12 October 2026 to carry both).
**One the release record (`ptn-record.mjs`) has a day for loses `cnOnly`**: Famorene Eirene
and Helix came to Global on 3 November 2026 with no English wiki page (only their Attires and
Gallery subpages), so nothing the build reads said so until the record did; they keep the
Chinese wiki's file and stand under "Arrested 2026". The wiki's page for a new Sinner can lag
the game by days, so **a Sinner on the Chinese roster only is a line in `RELEASES` away from
Global**: S1N's Banners page (Archive tab) says who a banner added. **A CN-only Sinner's id is
their English name as that wiki gives it, slugged**, and it can give a variant the name of the
Sinner she is one of: 星渊·夏音 is "Summer" there, as 夏音 is (found 28 November 2026, when the
two wrote one `summer.json` at once and it came out as invalid JSON). Such a one is named in
`CN_ONLY_NAMES` in `build-ptn-index.mjs` (星渊·夏音 is `Bythastra·Summer`, `bythastra-summer`,
the name that wiki and S1N give her since December 2026; she was `Xingyuan·Summer` until then, whose address redirects), and a build where two Sinners share an id
throws before it writes anything, so the last build's files are kept. **A new CN-only Sinner
the snapshot has with no English name is named there too**: 叶文洁 is `Ye Wenjie` (6 December
2026), whose snapshot row, from the day before the wiki gave her name, made a build that fell
back to it give her an empty id and drop her, so she came and went with the wiki's 567s.
They have a `releasedCn` and a collab's own `code` where they have no MBCC number, and
**their whole file is that wiki's page for them, in Chinese**
(`scripts/lib/ptn-bili-page.mjs`, 13 October 2026; the first pass left them a head and
nothing under their tabs, which the owner found). The page is one `{{禁闭者图鉴}}` call
whose parameters are the same things the English wiki's call has: attributes (level 1, the
top of each promotion, level 90), the basic attack, ultimate and two passives with ten
levels each, five shackles, ten compliance stages, six materials, and the files. Its
four templates become game markup (`{{禁闭者数值}}` a raised value, `{{伤害文本}}` a
reminder, `{{术语查看}}` its text, `{{展开折叠}}` its text under the condition that
unlocks it). What it has that the English payload has no field for rides in two optional
payload fields, `title` (头衔, shown as a fact) and `extras` (梦魇天赋, 破碎防线, shown
after Mania Intensify); the compliance stages past 100% a Sinner has are one more file
entry. A Sinner's page there names no exclusive crimebrand; **the crimebrand's own page
does** (`专属烙印:<name>`, filed under `分类:专属烙印`, a `{{专属烙印图鉴}}` call whose
`专属角色` is the Sinner's Chinese name), and the build reads them all in one category
request (`fetchBiliBrands`, `parseBiliBrand`). Its effect is one text with each number as
its three levels have it ("20%/25%/30%", the wiki's `{{烙印数值}}`), and a skill it grants
is named inside that text, so the payload's brand has an unnamed skill of one level there,
and the tab shows no skill name. What that skill does is on the page of the term the text
names (`术语解释:【禁忌魇魔】-必杀`, the page the wiki's `{{术语查看}}` hover shows), and the
numbers often a term further down (the summon `【梦魇】` it makes, with the 120%/135%/150%
the English page has). So the build reads the terms the crimebrands and the Sinners' own
pages name, and the terms those name, three deep (`fetchBiliTerms`, about 460 pages in 10
requests), and a brand carries every term reachable from its effect as `terms`, listed
under it in the order met (140 of the 160 name one). A Sinner's page does the same for the
terms its skills, trait and shackles name ("【残锋】"), listed under the Skills tab
(`terms`; 149 Sinners). A term is shown by the name its page gives it, so a Sinner's own
version of a shared one keeps the suffix the wiki gives it ("【残锋-阿兰恰】" beside
"【残锋】"). **The rest of that page is kept as well** (17 October 2026, the owner's "I just
want the data"), in either language since the English wiki has none of it: the damage type
(a fact), the day they came to the CN server (now for every Sinner, not only the CN-only),
whether they have been reworked there (33), the day of their containment (2), their
capture video's Bilibili id (145, a link on the File tab), their dream (15, after Mania
Intensify), and the ultimate's energy cost and core damage (badges beside its name, on
the English ultimate too). **And everything else that page shows** (19 October 2026, the
owner's "achieve whatever you see from this page"), on both sides, keyed to the English
payload's skills and shackles by their order: each skill's range, drawn from the wiki's
shape codes (`{{技能范围|3*3}}`) by a table recorded by hand from its 47 range templates
(`scripts/lib/ptn-ranges.mjs`; rows set from the left as the wiki floats them, 'o' the
Sinner, 't' a target the skill is centred on); the phase-ups (`phases`: the stats' jump at
each old cap, what each unlocks, the 异方晶 each gives); what each phase-up and skill level
costs (`costs`), from the template's own per-rank tables (`PHASE_COST`, `SKILL_COST` in
`ptn-bili-page.mjs`) filled with the page's materials; the voice lines, from each Sinner's
`语音:<name>` page (`voiceLines`, Chinese in either language); the crimebrand's 世界观
quote; and the pictures beside the text: each skill's icon (`<name> 普攻 <skill>.png`), each
shackle's (`<name><shackle>.png`), the crimebrand's (`烙印<brand>.png`), the phase-up
unlocks' and each material's (`道具<item>.png`). Those are kept in the payload as the file's
title, turned into its address by one lookup of every title (`fetchBiliImages`, 50 to a
request), and shown through the proxy, never downloaded; a title the wiki has no file for
is dropped. Item names stay Chinese on the English side (in the tooltip): the English wiki
names a Sinner's materials but not in an order that lines up. Not taken: the danger
assessment, which is the rank on every page that has one.
**Their pictures** are that
wiki's three files under its own names, `<name>立绘.png` (the original),
`<name>升阶.png` (the phase-up art, 2040x1632, never downloaded: listed, and resized by
the proxy as every print is) and `<name>证件照.png` (the mugshot, 600x1200, baked). The
build asks for each kind a Sinner is short of, whoever they are: the 11 CN-only, Pine and
Pixel (no mugshot on the English wiki), Kisugi Ai (no original), and the three Kisugi
(no phase-up art). **That wiki is load-bearing once a build has used it**, which it was not
meant to be: it answers a client that asks too fast with HTTP 567 (14 October 2026, after a
day of probing it from one machine, and for hours after), and a build that took that for
"unreachable" came back with the CN-only Sinners and every Chinese name gone, and GitHub's
runners were refused the same way on the first deploy that read the pages, for the whole
run. So `ptn-bili.mjs` goes one request at a time with a 400 ms pause and asks again after
a 567 (waiting 5, 20 and 60 s), and a request that still fails falls to **the snapshot**
(and **the first 567 to outlast all three waits closes the wiki for the rest of the run**: it
is logged once and every later request fails at once, with no pause and no waits, to the
snapshot; each had cost 85 s, and the deploy of 23 November 2026 spent 10 of its 11 minutes
that way, 24 November 2026):
`scripts/lib/ptn-bili-snapshot.json`, tracked (2.0 MB, 0.5 compressed), which has that
wiki's roster rows, the text of each of its 160 pages (notes to editors dropped), every
exclusive crimebrand's page (`brands`) and the terms they and the pages name (`terms`), the voice pages (`voices`), and the addresses of the pictures asked of it (`files`, `images`), as the last build that read it whole left them. Any
such build writes it again, so **a local build refreshes it and its diff is committed with
the rest**; a build that fell back to it never writes it. **The same copy is written beside the
roster** (`src/shared/generated/ptn/bili-snapshot.json`; 26 December 2026), which the deploy's
cache carries from one run to the next, and the later of the two by `readAt` is the one used:
until then a deploy's good read went with its runner, 20 of 30 deploys were refused, and each of
those put the site back to the last committed copy. **The wiki is read once a day**, not on every
6-hourly run (`READ_EVERY_MS`): a run within 23 hours of a good read asks it nothing, and one
after a refusal tries again. To have it read sooner, delete that file and its `readAt` in the
tracked one. With no snapshot a later build
keeps the last build's files whole (`fromChinese` in `build-ptn-index.mjs`) with a warning,
and a first build with nothing to keep ships the English half.

**Every Sinner's page on that wiki is read, not only the CN-only ones**, and its text is
kept beside the English wiki's in each payload as `zh` (`scripts/lib/ptn-bili-page.mjs`,
one request to 50 pages). On the Chinese side the Sinner's page lays `zh` over the payload
(`localised` in `ptn-detail.ts`): bio, trait, Mania Intensify, skills, shackles,
compliance, materials, the files, their birthplace, ability, case, gender and birthday, and
the title and extras that wiki has, and the exclusive crimebrand from its own page. Only
what it has text for is kept, so what it lacks stays the English wiki's, and the numbers
(it has five levels where the English page has ten) are not taken from it. It names the CN
voice actor alone, so on the Chinese side that name, in Chinese, takes the "(CN)" one's
place in the English list of three, and every one's language is said in Chinese
("唐雅菁（中）, Hanamori Yumiri（日）"). The Chinese page's ten compliance stages replace the
English five and its sticker. An attire's name, which that page does not list, stays the
English wiki's.

**The roster's search and filters** are that wiki's own, laid out as it lays its own
filter table out (the owner's screenshot of it): a Sinner is found by either name or by
number ("019"), and the panel's rows are Rank (狂厄 / 高危 / 普管), Tendency (6), Libram
(16, sorted into its four kinds: 原罪, 天启, 不朽, 无界), Limited (standard, limited,
collab), Core damage (none, yes) and, folded, Tags. Every rank, tendency and libram has
the game's own badge before its name: 25 files from that wiki, baked once to 72px WebP
and tracked in `icons/ptn/` (the owner approved the downloads; the bake was a one-off
script, not part of the build). **A rank's badge has its Chinese character drawn in it,
so it is the Chinese side's alone**: in English a rank is its letter. The badges are in the
game's colours, as that wiki's filter shows them (the owner's ask, 14 October 2026): the
tendency and libram badges white at full strength, a rank's badge and name in its colour
(S amber, A violet, B periwinkle, sampled from the badges; `_ptn.scss`), names in the text
colour. Each group's badges stand in columns of one width (`.filter-row .collab-row`, as
many 5.25rem columns as fit, which is "PESTILENCE"'s width), so they line up as that
wiki's table does: three across in Chinese, two for the librams in English.

**The game's pages are in two languages**, English and Chinese (`ptn-lang.ts`), by a
switch on the roster (first of its three) and beside a Sinner's trail; the choice is kept
in `localStorage`, and the first visit goes by the browser's language. The owner's scope
for it, of three offered: **names and labels**. A Sinner's name, the placards, the
line-ups' titles, the tabs, the fact lists' labels, the filter and its badges, and the
search box's prompt change; and under a Sinner's tabs, the English side is the English
wiki's text and the Chinese side the Chinese wiki's (the owner's "fill zh", 14 October
2026, which widened the scope from the first pass). **The CN-only Sinners' English is
translated by hand** (20 October 2026, the owner's "translate them"): their trait, Mania
Intensify, skills, shackles, compliance, crimebrand, extras and terms, by
`scripts/lib/ptn-cn-english.mjs` (a term table, name table and the stock line shapes) and
`ptn-cn-english.json` beside it (every other text, Chinese to English). The build puts the
English on the payload and the Chinese under `zh`, as every other Sinner has it, marks the
entry `translated`, and logs how many texts are still Chinese (0 today); the English side
says it is an unofficial translation. Since 28 December 2026 their bio, facts (birthplace,
title, ability, birthday, case) and dream are translated too; their files and voice lines stay
Chinese in either language. A CN-only Sinner with no translation is held in Chinese whatever the
reader chose, its EN greyed with a tooltip, by `holdPtnLang` in `ptn-lang.ts`, which leaves
the stored choice alone and which every PtN view sets or lifts as it mounts. A new CN-only
Sinner is their terms and names in the module and their texts in the JSON; once the English
wiki writes their page they are no longer CN-only and its text takes over. The shell's own
words on these pages change too (the owner's ask, 14 October 2026): the Filters button,
Clear and an empty search's message through the roster's `words` (`card.ts`), and the
section link from each PtN view, since a change of language mounts the view again and not
the route. `showShell` in `shell.ts` puts Clear back to English on every change of page,
since the Arknights and Endfield grids never word it. The sidebar, the drawer and the
search box's clear and close buttons' screen-reader names stay English. The tags
are each wiki's own, so a pick among them does not carry over a change of language.

**Path to Nowhere is the first game to get a design of its own, and the owner's brief for
it is the game's**: its roster turns between its Sinners' mugshots and their original
illustrations, and a Sinner's page shows every picture the game has of them. So the roster
has a Mugshot / Original switch (`looks`, above), and the dossier opens on whichever of the
two the roster was showing.

**The roster is a line-up wall, not a grid of cards** (`drawWall` in `views/ptn.ts`,
`_ptn.scss`). The owner found the cards' art too small and the roster flat, and picked this
on 12 October 2026 from a page of directions, then slate over a paler wall and the mugshot
as the picture it opens on, after a proof that stood ten Sinners against both. Every Sinner
stands whole on a floor line, against a wall ruled every 10 cm with its numerals down the
left edge, **scaled to the height their file gives**: the wall shows 0 to 210 cm over the
top 86% of a row and the floor is the rest, so a figure's picture is its centimetres tall
and everything on a row is placed in centimetres. Under each, on the floor, is a black
placard with what a card printed: `MBCC-S-019`, the name, the rank's letter, tendency and
libram. **The roster is one wall, a window tall, that runs on sideways** (the owner's asks
of 12 and 13 October 2026; it wrapped at first, six or seven to a row, and was then a wall
to a line-up down the page): the line-ups stand one after another along it, a rule down
the wall between two. The wall is the scroller, and its rules and floor are its
background, so they stay where they are while the figures pass along them. The scale is a
strip of the same wall that sticks to the left edge (`.wall-scale`, a real element, since
a pseudo-element of the scroller would scroll away with it), so a figure leaving goes
behind the numerals. A line-up's name and head count are in a band over the wall
(`--ptn-head`) and stick beside the scale for as long as any of the line-up shows, pushed
out by the next one's; on a desktop the switches sit at that band's far end, a name going
out under them. The row's height is what the window has left: `--ptn-row` is `100vh` less
the topbar (`--ptn-over`, a number per breakpoint, measured: 77, 182 and 152px), the band
and the rail, so the page itself does not scroll on a window 620px tall or more.

**The ways along it** are `wireWall` in `views/ptn.ts`, beside the wall's own scrolling by
touch and trackpad. A mouse drags it (`onDrag`: a press that moves 5px is a drag, and the
click that ends one is swallowed, since every figure is a link). A wheel turned over it
moves it sideways, and at either end the turn is the page's again. An arrow at each end
(`.wall-nav`) moves it 80% of a window, and is gone at the end it would lead past. And
**the rail under the floor is its scrollbar** (`.wall-rail`; the browser's own is hidden):
a part to a line-up, as wide as that line-up's share of the wall and named in short
("CN", "2026", "S"), a press on a part to go to its line-up, a drag along it to take the wall with the pointer. **It is drawn as a measuring
tape** (6 December 2026, the owner's pick of three ruler mocks, after a red-topped window): a
tick every 8px and a long one where each line-up starts, a faint red stripe on its top edge
over what is showing, and a red needle at that stripe's middle under a tag naming the line-up
it reads, which is also the part lit (the line-up at the middle of the window, where it was
the one at the left edge). The tag is the rail's own element (`.rail-tag`), placed by `sync`:
at either end it stops at the rail's edge and its pointer slides along it to the needle. The arrows and the rail
move the wall by hand over 420 ms (`glide`), not by the browser's smooth scroll, which
Firefox turns off with the system's motion setting. **The wall comes back to where it was
left** from a Sinner's page, a change of picture or of language: the Sinner at its left
edge and how far into their place the edge was are kept (`left`), for the same order and
the same number standing; a search or a pick starts it from its head. Pictures wait for
the wall to reach them (`loading="lazy"`), each place held by its outline until then.

**Rank is no longer a colour but a place**: by rank there is a line-up to
each of S, A and B, with its name and head count; newest first there is one to a year of
arrests ("Arrested 2026" down to "Arrested 2022", which is the launch and the four that
year then added; "arrest" is the game's own word for getting a Sinner, and was picked
over the owner's "detained" for that), whose placards give the month, and before them one
of the Sinners only the CN server has ("At large", 13 November 2026, the owner's ask for two words that say they are still on the run; it was "CN server only", and the rail still says "CN"), who go by the day they came to it. Under the
pointer or the keyboard's focus a figure steps forward, the rest of its wall falls back,
its placard takes the world's one red and its height is read off over its head. A press
opens its page. **Only the figure and the placard answer the pointer**: a Sinner's box is a
row tall, and the owner found the bare wall at the 200 line setting off whoever stood
under it, so the box itself takes no pointer events. There is no card to turn: the tags
are in the filters and on the page.

Three things about it that are not what they seem:
- **The height is the picture's, so it is only as true as the picture.** A raised arm or
  a carried thing counts: 000, at 168 cm, has her head near 150, and under Original
  Demon's shield and OwO's lion head stand taller than they do. That is why the mugshot is
  the picture the wall opens on: in it every Sinner stands for a line-up already, name
  board in hand.
- **A figure's place is held before its picture comes**, by the picture's shape (an entry's
  `ratio`): an outline at the right height. **A Sinner with no picture at all is a redacted
  file card** at their height (6 December 2026, the owner's pick of three, over the bare
  outline and its line of text): ink, blacked-out lines, "No photograph on file" in bone
  between two red rules, and the height on file. It is 0.3 as wide as tall and no wider than 6rem
  (4.5rem on a phone), with 2rem of floor either side, so that two cards and their placards
  keep apart as two figures do (Bythastra·Summer and Ye Wenjie, both CN-only, today).
  A Sinner's own page stands the same card on its wall (the `file-card` mixin in `_ptn.scss`). A Sinner missing one of the two stands as the other under either
  look, which nobody needs now but a build that could not reach that wiki.
- **The numerals are a picture the wall's edge is masked by**, so that they take the
  wall's ink, and a picture cannot load a font: they are set in the reader's own narrow
  face whatever the placards come to be set in.

**The shell goes with it**: on this game's two pages (`body[data-view='ptn']` and
`'ptn-detail'`, `$world` in `_ptn.scss`), the sidebar, the topbar, the filter panel and the
tooltip go from Dossier's navy and gold to ink and bone, which is nothing but the surface
variables restated, since the shell takes every colour from them; the page under them
restates them again for the wall. **The placard face is Barlow Condensed**, the owner's
pick of three on 12 October 2026 (the others were League Gothic and Big Shoulders): its
Medium and Bold, as the Google Fonts repository has them, in `src/web/fonts/barlow-
condensed/` with their Open Font License beside them. Each weight is a WOFF2 first, Google
Fonts' own Latin cut (44 KB the pair, from `fonts.gstatic.com`, the owner's ask), with the
TTF behind it (213 KB the pair) for a browser that cannot read one; a stylesheet's `url()`
to a file is all webpack needs to emit one, and a browser asks for them only on a page that
sets something in them. Neither has Chinese, so **the Chinese is Noto Sans SC** (17 October
2026, the owner's pick of three from a specimen against Noto Serif SC and ZCOOL QingKe
HuangYou): Source Han Sans under Google's name, the face the game's own CN site sets its
interface in, its Black standing for the placard's 700. The whole font is a 17.8 MB
variable TTF (the owner approved the download), so `scripts/lib/ptn-font.mjs` cuts it at
build time with `subset-font` to the characters the placard sets (the roster's names and
tags, a file's headings, `ptn-lang.ts`; 1,742 today), at 500 and 900, about 250 KB each,
into `src/web/fonts/noto-sans-sc/`. The cut is tracked, as the snapshot is, and written
only when it changes; the TTF is kept with the generated data, which CI caches, and a
build that cannot fetch or cut keeps the last cut. A character the cut lacks, and all the
running text, is in the reader's own face. After them in `--ptn-placard` is the reader's
own nearest (Bahnschrift, where Windows has it), which is what the wall was designed in. **Every rule in that face
asks for 500 or 700**, the two it ships (17 October 2026): one that asked for the shell's
400 or 600 got the nearest anyway, so nothing moved but the rule. The small labels went
into it too (a line-up's head count, the trail, a fact's label, a badge, the Filters
button), the placard's number and kind lines went from 10.5px to 12, and on the Chinese
side the page is `lang="zh-CN"` (set by both views, put back to English by `showShell`),
which picks the Chinese glyphs and sets the names, titles and tabs without tracking.

**Beside that switch is the order's: Newest, which the page opens in by the owner's choice,
or Rank, the roster's own.** Newest goes by an entry's `released`, the day the Sinner came
to the Global server, and **that day is recorded by hand**, in `scripts/lib/ptn-record.mjs`:
the 45 who were there when it opened on 27 October 2022, and every release since as a line
of a day and its Sinners, 48 of them to October 2026. The wiki has no release dates (no
field for one on a page, a `Patch History` page that is a table's header, an `Arrests`
page that leaves its later banners undated). **They were read off S1N** (`s1n.gg`, the
owner's reference), which has them on its own pages: its Sinners page is sorted by release,
and its Banners page has an Archive tab of every Global banner, dated, with who stood on
it; a Sinner's day is the first banner they are on. Where the wiki dates the same banner
the two agree to the day (40 Sinners of 51). Recorded and not fetched, as the Arknights
mode-only operators' places are: the site has no API a build is meant to read and states
no terms. **A new release is one line added there.** A Sinner the roster has and the record
has not is taken to be newer than everyone in it: no `released`, first under Newest in a
line-up of their own, and named in a build warning; so is a name in the record that is
nobody's, which is a slip or a page the wiki has renamed. A Sinner's page gives the day
among its facts.

**Birthdays** (7 November 2026, the owner's "a birthday section just like hololive Dreams'"):
a roster entry's `birthday` is the day of the year, `'03-17'`, from the file's own (`birthdayOf`
in `build-ptn-index.mjs`: 'March 17', 'Dec 27' and 'December 14th' on the English wiki,
'5月29日' on the Chinese). 151 of 160 have one: the Kisugi sisters and the JoJo six give "Data
Unknown", and the four with no wiki page (`UNFILED`) have theirs recorded from S1N's Birthday
Calendar (`/guides/birthdays`, a month at a time). The date helpers are hololive Dreams'
(`render/holodori-dates.ts`, the same `'MM-DD'`), and like hers it all goes by the reader's own
clock. **A birthday within 14 days lifts the figure and puts a red tab at the top of the wall over
it**, the day and how far off ("7 Nov · Tomorrow"; today's is bone edged in red), in every
order. It sat just over the head until 6 December 2026 (the owner's ask). It topped the placard until 4 December 2026,
which made that placard taller than its neighbours' (the owner's ask). **The
first line-up's band carries the notice**, the MBCC's own word for it: who has a birthday today
("Happy birthday") and who is next with the day and the days to go, names linking to their
files; it is of the whole roster whatever a search leaves, and a phone has no room for it, the
tabs being what it shows. **The third order, Birthday**, is a line-up to a month, this one
first (a day already gone this month stays at its head), the placard's last line the day, and
last a line-up for the 9 with no day. Not built: a Sinner's age or debut anniversary (a file
has no year of birth), and a front page to carry the next six as hololive Dreams' does.

The first Newest order, a day earlier, was made from what the wiki does have (the day a
Sinner's pictures were first uploaded, and the banners it dates) and kept only from 2024
on. Against the record it had 97% of pairs right, 11 Sinners more than 60 days out
(Lysandra by 320) and 31 Sinners of 2022 and 2023 with no day at all. It was made that way
because the first look at S1N went to its data, found a backend no build should lean on,
and never read the pages; the owner said there was a sorting out there, and there was.

**Five Sinners have no page on the wiki and are on the roster anyway** (Norma, Isomer,
Pixel, Phanuel and Evie, released from July to October 2026). The wiki has their pictures
and their `Attires` and `Gallery` subpages before it has the page, so those are read as
anyone's; the head of their file (number, rank, tendency, libram, birthplace, height and
tags) is in the same record (`UNFILED`), as S1N's own page for each has it, and their page
here says so in its first paragraph and has nothing under the other tabs. Pixel has no
pictures there either, and stands as the Chinese wiki's illustration. Once the wiki writes a Sinner's page, that page is read and the record's
entry is passed over.

**A Sinner's dossier** (`#/ptn/sinner/<id>`, `views/ptn-detail.ts`) is in the same world:
the wall goes on down its left, and the Sinner's file stands on the right as a slab of ink.
What the file shows is that wiki's Sinner page, section for section, on the Arknights
dossier's panel, tabs, entries and fact lists, squared off and set in the placard's face
where the Arknights page has a serif; its head is the roster's placard at a page's size
(`.file-head`: the number, the name, the rank beside both, tendency and libram).

**The wall there is one Sinner's** (`.cell`). It is as tall as the window has left under
the topbar and the trail, and **its scale is the Sinner's own**, where the roster's is one
for everybody: it tops out at their height and a twelfth (`HEADROOM`), so whoever they are
they stand at about 60% of an 800px window and 70% of a 1080px one. Its rules and numerals
are real elements, a rule every 10 cm from the floor, in the placard's face; a red line
marks their own height, labelled. On the floor is the name of the picture on show (an
attire's led by its collection, with its stars) over **a frame for each picture the game
has of them**, the owner's ask for this game: the original, the phase-up art, the mugshot,
the interrogation's pictures where the wiki has them, then each attire, newest first. **The
mugshot and the original stand on the floor**, from the baked figures, so the first of them
is on the wall before the payload has come. **Every other picture hangs on the wall as a
framed print**: the attires and the phase-up art were to stand too and turned out to be
scenes as wide as they are tall, the Sinner among effects and scenery with no floor under
them (Hecate's are 1178 by 1100 once their empty margin is cut). The phase-up art hangs
with no frame or mount (`.cell-print.bare`, 20 October 2026, the owner's ask): it is cut
out on transparency, so the bone mount showed through it as a white sheet. A press on either opens
the Arknights art viewer (`openArtViewer`, which takes a `thumbOf` for callers whose pieces
have no outfit avatars). The list is the payload's `arts`: 716 pieces across the roster
(160 originals, 147 phase-up, 150 mugshots, 68 interrogation pictures, 191 attires), which
`parseSinnerArt` reads out of each Sinner's `Attires` and `Gallery` subpages (six requests,
50 titles each) before the build asks the wiki for every file's address (another dozen); a
file a page names and the wiki never got is left out. **None of the prints is downloaded**:
the files are 1 to 9 MB each and about 1.4 GB in all, so the page asks the resizing proxy
for each at the size shown (`artUrl`: 128px for a frame, 1024 on the wall with `trim` to
cut an empty margin away, 2048 in the viewer), as the Arknights illustrations are and for
the same reason; the Chinese wiki's illustrations go through the same proxy. A Sinner with
only one of the two baked figures opens on that one. Under 1200px the
wall is on top, at about 70% of the screen's height, and the file under it.

The file's long page of tables becomes six
tabs. **Profile** is its basic information and attributes: the wiki's lead paragraph, a fact
list, the tags, each stat as "level 1 / highest level the wiki has" as that page prints
one, the 溢变 (overflow) line that page prints under them, the trait, and Mania Intensify. **Skills** is the basic attack, the ultimate and the
passives, each as it is at level 1 and then a line for what each later level changes, which
is how both wikis write them (there is no full text per level to put under a slider), with
its icon and its range. **Phase-up** is the three phase-ups (the cap each raises, the stats'
jump, what it unlocks, what it costs) and then each skill level's cost, as the Arknights
material discs squared off. **Crimebrand** is the exclusive crimebrand's picture, its quote
and the skill it grants. **Shackles** is the five shackles with their icons, then
compliance (what each tenth gives, and the sticker at 100%), and the materials' names where
there are no costs. **File** is who the Sinner is, each document under the wiki's heading
for it, folded away as the Arknights archive files are, and the voice lines. The tab on show is kept from one
Sinner to the next. The header and the art are the roster's entry; everything under the
tabs is `ptn/sinner-details/<id>.json`, fetched when the page opens, which the same build
script bakes from the rest of the same page text (`scripts/lib/ptn-page.mjs`), at no
further request. Its texts are in the game markup `descriptionToHtml` renders: a number the
wiki colours blue is a raised value, what it colours orange a reminder. The wiki's slips are
mended on the way (an unclosed style attribute, a stray brace in a template, a placeholder
nobody filled in), and a stat level it marks "TBA" is left out; three Sinners have no
numbers at all yet, and 20 have only level 1 of each skill.

**The Outfits tab** (12 November 2026, the owner's "we did not cover the sinner's skins") lists
every attire with its picture, stars, collection, the day it came to the CN server, how it is
had, its price, its text and its Bilibili video. The English wiki's `Attires` page is one
`{{Attire}}` call of numbered parameters (1 to 3 the default outfit; then four to each attire,
oldest first: name, stars or what it came with such as `SO` (Surveillance Order), collection,
description), with no file names: the files are `<name> Skin<n>.png`, Skin1 the phase-up art and
attires from Skin2 on (the three Kisugi under their given name alone). It was a `Title=` / `Image=`
layout until about 9 November 2026, and the old parser returned no attire at all from the new
one. The Chinese wiki has one page each under `分类:装束` (`{{装束图鉴}}`, read by
`parseBiliAttire`; its 一阶 / 二阶 are the commander's, not a Sinner's), paired to the English
list by order and checked by stars; the newest it has that the English wiki lacks, and every one
of a CN-only Sinner, are added with the file `<Sinner><attire>.png`. The pages are in the snapshot
(`attires`). The price has no currency named; an outfit only the Chinese wiki has is in Chinese on
the English side too.

**An animated outfit plays its reactions** (24 November 2026, the owner's "media such as L2D"):
on the wall, where the picture hangs. A picture that moves has a red play mark on its frame.
With it on show, an ink strip pinned to the top of the wall (`.cell-motions`, 26 November 2026,
the owner's ask that it fit the game: a camera's REC tag, like the height's tag at the other end)
starts with the **Live2D switch** (`.cell-live`, on by default, the owner's ask, but off at first on a phone, 640px and
under, where it did not play smoothly, 29 November 2026; kept from picture
to picture and Sinner to Sinner while the page is open), whose square lamp is red and slowly
pulsing while the Idle loop plays in the picture's place, muted, from the moment the picture is
shown; off, the lamp is hollow and the still stands. Then a cell to each other reaction
(Greeting, Waiting, Level up, then the touches, Head, Body, Body 2, Hand and Leg, under the word
"Touch", as the picture has them; Milly's Timeless Silhouette has all eight) plays it once, with
sound, and goes back to the loop or the still; the cell pressed again stops it, and the one
playing fills red. **Each reaction's tooltip says what sets it off in the game** (26 November
2026, the owner's ask; `MOTION_TIP` in `ptn-detail.ts`): a touch on that part, the Sinner's
greeting, left alone a while (the wiki's `Boring`), a level up. That is what the wiki's file names
say; no page of either wiki captions them. A picture with reactions and no Idle (7) has no switch,
only its reactions after "Animation". **The art viewer plays them too** (26 November 2026, the
owner's ask): the PtN page passes `openArtViewer` a `srcOf` (the picture cut to its edges, as on
the wall) and an `onShow`, which puts the strip over the stage's corner and the recording in the
picture's frame (`.av-art`, which the viewer zooms and drags in place of the picture). They are
the English wiki's recordings of the
Live2D picture, `<Stem>_Skin<n>_<Part>_Animation.webm` or `.mp4`, 2600 to 3600 px wide and 5 to
33 MB a video, played from the wiki and never downloaded; the payload's `arts[].motions`
(`fetchMotions` and `addMotions` in `build-ptn-index.mjs`). Skin1 is the phase-up art and Skin2
on the attires, oldest first; the stem is the Sinner's name, or the name less its first word
(Kisugi). On 24 November 2026 that is 42 pictures (3 phase-up, 39 attires, of 226). **The wiki's
`<Stem>_Skin<n>_Animated_Wallpaper.gif` is not taken** (24 November 2026, the owner's call; tried
again for a day on 29 November, when the owner found its Chinese game screen out of place): it
was the Idle of 63 phase-up arts, and it records the game's whole screen, the Sinner's name,
tendency and logos over the picture. Nothing better was found: the Chinese wiki has no
animated art (its one video field is the attire's `装束影像`), and the game's Live2D models
would need its extracted files and the Cubism runtime. **101 of the 120 recordings are MP4s on a
plain ground, and the black one is keyed out** (25 and 26 November 2026, the owner's ask: it stood
as a box where the still has a transparent edge). The ground is black for 16 pictures, white for
21 and a pale blue (`#e2e7fd`) for Milly's Skin3; the WebMs are on transparency but for Milly's
Skin2 (brown, `#412714`; the owner's screenshot, where it ran past the still) and Bianca's Skin1
(black, filled by its art). It is **recorded by hand** in `GROUND` in `build-ptn-index.mjs` from a
frame of each (the wiki's own thumbnails of its videos are HTTP 500, and nothing else a build can
read says which); a part's payload carries `ground` where it is not black or transparent, and a new
MP4 the record lacks is keyed as black. The key is an SVG filter on the video (`KEY_HTML` in
`ptn-detail.ts`, the page's `#ptn-key`): a pixel's alpha is its brightness, the sum of its R, G and
B, steeply, so only what is within about 0.15 of black goes (a filter can show a video from another
host; a canvas could not read it back, wiki.gg sending no CORS headers). **Every other ground stays
and is cut back to the art's box** (`clip-path`), a card the still's size: the owner's call of 26
November 2026 ("drop white"), after a key for white took the art's own whites with it (000's
guitar and shards showed the wall through). **A recording is sized to its still**
(26 November 2026, the owner's report that turning Live2D on zoomed out): the still is served cut
to the art's edges (`&trim=10`), while a recording keeps a margin round the art and is narrower
(1.25:1 to a still's 1.5 or so), so fitted whole into the still's frame it came out smaller. The
art's box in each recording is **recorded by hand** in `BOX` beside `GROUND` (x, y, width, height
as shares of it, measured from the same frames; 38 pictures, the 4 others filling theirs; 27
November 2026, a review of all 42 against their stills found 7 off, Angell, Cassian, Che, Demon's
Skin2, Dreya's Skin1 and Skin2 and Ignis, measured again by matching the still to the frame; 28
November, `l2d-check` below found six more, Bianca's Skin3, Christina, Coquelic's Skin3, Crache's
Skin4, Dreya's Skin2 again and EMP's Skin3, set from the scale and shift it measured), carried
as `box`, and `fitBox` in `ptn-detail.ts` fits that box to the still's frame, keeping its shape,
the rest of the recording running past the frame on its transparent ground. **An MP4 on black whose
art is too dark for the key is cut to the still's outline instead** (`CUT_TO_STILL` in the build,
the payload's `cut`; 27 November 2026, Dreya's Cosmic Escapist, whose stairs and walls the key took):
the recording sits in a box the still's size (`.cell-cut`) masked by the still itself, which wsrv.nl
serves with CORS, as a mask image needs. **`npm run l2d-check -- <site-url> [ids]`**
(`scripts/l2d-check.mjs`, 27 November 2026) checks every animated picture: it shoots the picture's
box with the recording held on its first frame and again with the still over magenta, finds the
scale and shift that best lay one on the other over the still's art alone (so a white card does
not count), and fails a picture that needs more than 4% of either, or whose Live2D switch does not
put the still back. Hamel's Azure Waltz is listed as known (`KNOWN`): its greeting zooms its own
camera. On 28 November 2026 the other 40 pictures it could read fit (Summer's payload was unreadable). Run it after adding to `GROUND`, `BOX` or the wiki's
recordings; a full run fetches every recording, about 1 GB. Kujo Jolyne's files are
under `Jolyne_Cujoh` and are missed. The detail page's figure no longer grows under the pointer (24 November 2026, the
owner's ask; the roster's still does).

**An attire's showcase video plays on the Outfits tab, from the game's own YouTube channel**
(26 November 2026, the owner's ask): `@pathtonowhere` has a "Sinner Attire - [MBCC-S-459 Milly] -
★★★ Timeless Silhouette" video to an attire, about 40 s (the art, the chibi, a voice line). The
ids are **recorded by hand** in `scripts/lib/ptn-attire-videos.mjs`, a line to an attire (the
Sinner's id, the attire's label as the payload has it, the video's id), from the channel's
"■ Sinner Attire" playlist (204 videos; 24 attires uploaded twice, the first taken) and its search,
each checked with YouTube's oEmbed (the channel's own, embeddable): 182 of 226 attires. The 44 with
none are listed at the file's foot; a new attire's video is one line there, and the build warns
of a line no attire has (`addAttireVideos` in `build-ptn-index.mjs`, the art's `youtube`). **S1N's
attire pages embed mostly fan uploads** (175 of 220: Jiu Jiu, AwokenDreamer…), so they are not
the source. On the tab a "Play showcase" button (a cell of the wall's REC strip, a red play
triangle) puts a 16:9 `youtube-nocookie.com` player under it, autoplaying, and a second press takes
it away; one plays at a time. **YouTube is asked for nothing before the press**: the button has
no poster from YouTube's image host, the outfit's own picture being beside its name. Any press
that draws the page again (a tab, a picture) takes the player with it. **Three attires have a "Play
wallpaper" button as well** (1 December 2026, the owner's ask): the channel's dynamic wallpaper, the
picture moving with nothing over it, in the same player and on repeat (`ATTIRE_WALLPAPERS` in the
same file, the art's `wallpaper`; Ninety-nine's Chaotic Restraint, Serpent's Awake from Slumber and
Stargazer's Moonlit Enchantment, none of which the wiki animates). The Bilibili video (the
payload's `video`, 211 of 226) stays a link beside it: Bilibili's embedded player was tried on
the wall on 24 and 25 November and dropped, since in a frame it played Bilibili's own error clip
("视频链接失效", its API answering 412, likely the frame's blocked cookies), a viewer not signed in
gets 640x360, and a phone gets a cover that waits for a tap and shows the bullet comments
whatever it is asked. Neither channel nor any other source found (the official X account, S1N,
Reddit) has the separate reactions: the English wiki's recordings are the only ones.

Not on the dossier, though the English wiki has them: the interrogation records' own pages. The
ranges, costs and voice lines are the Chinese wiki's (above).

**Hololive** (1 December 2026, the owner's ask: a Holojang section, with it and hololive
Dreams under one "Hololive"). The sidebar tile that read Holodori reads Hololive and opens
`#/hololive`, a page with a way into each game and no section links; the tile stays lit on
both games' pages and the Talent section's (below), whose sticker runs wide above the two games'. **That page is Shiori Novella's holo print** (14 December 2026, the owner's design, worked out with impeccable over two days of mocks in place of a scrapbook of three stickers; `render/hololive-html.ts` draws it, `hololive-hub.ts` moves it, styles under `.hl-` in `_holodori.scss`). One drawing in one unit, `--u`, a 1440x900 window's pixel scaled to the room under the topbar (`container-type: size` on `.hl-page`, the window less the topbar's measured 77px), so a 1440p or 32" screen shows the same page larger; `hololive-hub.ts` reads the unit off `.hl-unit`. **The print** is one of her four cards' own illustrations (`HUB_CARDS`, one per visit) in a photograph's square white border, shaped to the card (Archived Night Pool near square, Library Inquisitor and Lured by Candlelight 4:3, Unmasked Performance 16:9 and lifted), as large as the room the name and the sections leave and running a little under them. It tilts toward the pointer (9°) under a faint holographic film that shifts with the angle, and on a phone two more ways (14 December 2026, the owner's ask for both): a finger held still on the photo for a quarter-second tilts it toward the finger, the page not scrolling meanwhile and the link not opening when it lifts; and the gyroscope leans it as the phone is leaned, about a resting angle that follows the hand slowly. Android and Chrome give the readings freely; an iPhone gives none until asked, and only from a tap, so where none have come 0.8 s after the page opens and the browser can be asked, a round "Tilt the photo" button (`.hl-tilt`, 48px, the leaning phone alone, named for a screen reader and in its tooltip; it had the words until 15 December 2026, pulsing) stands on the photo's top-right corner until it is answered; only a "no" is kept (`dossier-hl-motion`), since iOS may forget a "yes" between visits, and then, the readings not coming, the button is back (16 December 2026). It was the first tap on the photo itself until 14 December 2026, which said nothing of what it did, and the owner's iPhone showed no tilt. The resting angle follows the hand over several seconds (a lean of about 14° is the full tilt); it drifted back within a second at first, so a lean barely showed. **On a touch screen** (the same day, after a ui-ux-pro-max pass): the Talent card names the talents standing on it along its foot (`.hl-cast`, links), there being no hover to name them; the calendar's two pages stand side by side, there being no pointer to flip the sheet, no word under 13px; her name is a size down so the photo starts higher; a press scales a card down a little; and nothing a hover lifts stays lifted after a tap (`hover: none`). The readings need a secure page, so the LAN preview over plain HTTP has no gyroscope tilt, its cursor her emblem (`icons/holodori/cursor-04013.png`, the game's mascot line art for her, `icons/holodori/motif/04013.webp`, in her purple with a die-cut edge; there is no official Novelite icon). **Her autograph** is the game's signature video (`mov_card_sign_<asset>`, from HolodoriDB's CDN): its top half is the writing in colour and its bottom half a matte, so each of its two pieces (her line, her name; boxes in the 1280x720 frame read off the videos, `parts`) is cut out of every frame onto two canvases and composited as the card page's reveal does, writing itself when the page opens and again each time the pointer comes onto the print, and stopping on the frame before the video's fade; it sits as near the photo's bottom-right corner as nothing covers, her line over her name or beside it. The ★4 has none in the game. **Two or three of her membership stickers** are stuck at random on the photo, raised off it so they ride the tilt, never on her (`fig`, her box in the art), the autograph or under a section. On a screen where the print is wider than the 1024px copy it loads `holodori/card-hd/` (the four at 1820, baked by the build: the owner's ask to serve them from this site). **hololive Dreams' logo** (the official site's castle over the name, `icons/holodori/logo-dreams.webp`, 900px, baked once by hand from `hololive-dreams.com/_astro/logo.*.png`; 15 December 2026, the owner's ask for a theme park's sign in place of her name in letters) floats at the top right (the top left until 17 December 2026, when the owner had it swap with Talent and then with the Calendar; on a phone it still leads, to the left) as a die-cut sticker with sparkles twinkling round it, over "Open Hololive Dreams" (no song count, the owner's ask). **Talent** (top left since 17 December 2026; bottom left from 15 December, when it and the Calendar swapped places, and top right before) is a card with one talent standing on its floor, her head over its top, picked per visit from four, Shiori Novella, Ouro Kronii, Ninomae Ina'nis and Hyakuto Kyoko (`FEATURED` in `hololive-hub.ts`, the owner's pick; it was as many random talents as the card held), in one of her outfits; she is a link to her page and hops under the pointer. It has no counts, and it is narrow and tilted up to the right so that it keeps off the print, the arrow under the word (27 December 2026, the owner's asks; the tilt alone did not clear it). **The Calendar** (bottom left since 17 December 2026; top right before) is a small daily pad, a page to a date (16 December 2026, the owner's ask; it was a wide pad with today's date and three dates listed beside it): its pink band carries the rings and no word (the owner's "keep it clean"; the heading is for a screen reader), and its top sheet is the nearest birthday or debut anniversary, today's when someone has one ("Next · in 13 days", the date, the month and weekday, her avatar, short name and what it is), by the reader's clock, from hololive Dreams' talent; it has no arrow: the whole pad is its link (`.hl-cal-link`), and under the pointer its top sheet flips up about the rings onto the page under it, the one after (`.hl-next`, "Then · in 18 days"; the flip is the owner's of 15 December, kept). Talent's way in is a bare arrow that slides whole (a disc stood round it until then, and only the arrow moved inside it). **Holojang** (bottom right) is nothing but mahjong tiles drawn as 3D blocks on a table tilted toward the reader (an ivory body and a blue back, the owner's angle from a photo): at rest one hololive tile (the triangle, white on the blue back); under the pointer eight more tiles slide out face down (blue backs) from under it, fan out into a hand, a row bent in a gentle curve, and close up into one straight line with it, touching; then the whole line is turned over at once, toward the reader (16 December 2026, the owner's ask; it went over away from them for a day), as a hand is laid open, to ivory faces: the hololive tile's a Holojang character's own tile art (`icons/holojong/tile/`, one of the 37 at random, drawn again each time the line is face down; the owner's ask of 16 December 2026), then H O L O J A N G cut in blue (15 and 16 December 2026, the owner's asks; until then the tiles showed Holojang characters dealt at random, ran round a loop over the row, stopped a little apart and turned over one by one to white letters on blue). No riichi stick is thrown after them: one was, for two days (placed, spun, then the Eminem meme's toss), and the owner dropped it on 16 December 2026. Only the tiles answer the pointer and the click: the section takes no pointer events, and its link (`.hl-cover`) is placed by the script, the hololive tile's size at rest and the hand's once it is out, measured at each `build`; it starts the run on entering and plays it back on leaving. Until 15 December 2026 the link was the whole corner of the page. At rest the hololive tile rattles every 2.8 s as a crate with something in it does in a Zelda game: a quick burst of jolts side to side, rocking up onto one bottom edge and then the other, then still (`hl-rattle`, on its faces, so its shadow stays on the table; 16 December 2026, the owner's ask, after a hop with a twist in the table's plane that they found read wrong). The pointer leaving is the run backwards (the owner's ask): the line turns face down (`.is-unwinding`, `UNWIND` in the script), then the tiles open out into the fan and slide back under the hololive tile, which rests askew (`REST`, -11°) and straightens as they come out. The motion is sampled per tile into Web Animations keyframes (`backOut` into the fan, then closing up into the line). Every way in is its object's link (Talent's with a bare arrow, no "Open" words); nothing on the page drags. **It stacks into a column** on a phone (760px and under) and on any window the drawing would shrink in, a portrait one (a tablet held upright, a half-screen window: under 23:20) or a short one (under 560px tall, a phone on its side): 14 December 2026, after the first deploy left a tablet's page a small drawing in a corner of empty sky. The column's unit is a 480px column's, the column no wider than 600px. **On it the print comes first, Talent runs across under it, and the Calendar and Holojang share the row under that** (17 December 2026, reworked with the owner and impeccable; it was one column, the logo, the print, the calendar's two pages, the Holojang row and the Talent card, and none of the ways in showed on the first screen; then, for an hour, four doors two by two, one of them hololive Dreams', which the owner found redundant beside the logo, and Talent too small): hololive Dreams' logo hangs off the print's top left corner, smaller and tilted (no "Open" pill); Talent is the card at the column's width, one talent standing at its right with her head over its top, the arrow's link stretched over the whole card under her own link; the Calendar is a short, wide pad at the left (the owner's ask, after a tall one and one at half its size): the date at the left (the tag without "Next", the day, the month and weekday), whose it is at the right (her avatar, short name and occasion, stacked), no word under 11px, its top sheet the nearest date, no flip and no page under it; Holojang is its tiles alone, big and bare on the sky, the hand climbing steeply from the pad's right edge, clear of its words, to the column's edge once it comes into view, its link the tiles (measured by the script), no box, name or count. `$hl-stacked` in `_holodori.scss` and `STACKED` in `hololive-hub.ts` are the same query. The page clips its sides (`overflow-x: clip`), as a tile's corner widened it into a sideways scroll. Both themes: the Talent card and the pad go navy in the dark. The four hand-made cut-outs of her (`icons/holodori/cutout/`, below) are no longer shown: the owner chose the cards' own art with the signature on 13 December 2026. **A pill after the wordmark crosses to the other game** (`#nav-sister`, `.brand` in `index.html`, set by `showShell`; 4 December 2026, the owner's ask): "Holojang" on hololive Dreams' pages, "Hololive Dreams" (title case, the owner's ask of 7 December 2026) on Holojang's, none on the Hololive page or the Talent section's; outside the `<h1>`, so the heading stays "Dossier", and under 360px its arrow alone. **Holojang's section** is its characters (`#/holojong`: each as a mahjong
tile with its favourite gift, then the eight gift sets with who likes each, and what a
character unlocks) and the guide, as the section links Characters and Guide, with a footer of
its own. Both pages are `render/hololive-html.ts` and `views/hololive.ts`, in hololive
Dreams' world; **the Holojang section restates that world's colours as the official site's**
(2 December 2026, the owner's "violet look"; `$jong-world` at the foot of `_holodori.scss`: a
pastel sky or navy, violet fills, white titles outlined violet), on its characters and its
guide, not on the Hololive page. The data is `holojong-members.ts`, **recorded by hand** from the official site
and the Gamerch wiki. **The faces are the game's own character art** (2 December 2026: the
first pass was YouTube avatars, which the owner found did not look like the game; the second
the chibi faces the official site prints on each mahjong tile, `hai-2x/chara/`, which they
did not want either, "more like the character art"): the bust the official site shows for
each character (`/wp-content/themes/officialsite/dist/webp/home/character-detail/<its
key>/normal.webp`, 750x1006 on transparency, 3.1 MB for 37), cut to 480px wide and baked into
`icons/holojong/art/<hololive Dreams roster id>.webp` (tracked, 1.8 MB; the owner approved
the download), in a white tile frame on a blue back. **The tile stands as the guide's tiles do**
(2 December 2026, the owner's pick): a pale band under the face and a thick blue back, lifted
and tilted under the pointer, with her favourite gift as a violet tag on its top-right corner
(it was a pill under the names, which left the names of a row at different heights). A new character is one line in
`holojong-members.ts` and its art fetched and baked the same way. **Each character has a page** (2 December 2026, `#/holojong/<id>`,
`render/hololive-html.ts`'s `holojongCharacterHtml`, `site/src/pages/holojong/[id].astro`): the
full-length art the official site shows when a character is opened (`big.webp`, 700x1000 on
transparency, baked to 560 wide in `icons/holojong/full/`), her favourite gifts and unlocks, her
X, YouTube and official-page links, and previous and next. The art, the name lettering the site
also has (`icons/holojong/name/`, on the violet plate) and `holojong-links.ts` come from the
home page's `js-char-popup-data` JSON by `node scripts/bake-holojong-art.mjs` (by hand; `--force`
to take every file again). **Her page also has** (2 December 2026, the owner's "focus on the
characters' data and art"): **her in-game profile**, three or four lines in Japanese, with our
English over it (`holojong-profiles.ts`, written by `node scripts/bake-holojong-profiles.mjs`
from Gamerch's page for her, which Game8's character page prints word for word; the English,
`holojong-profiles-en.ts`, is **ours, by hand, unofficial**, and has to have as many lines as
the Japanese); **a voice sample**, the official site's MP3 (`/wp-content/uploads/<key>.mp3`,
about 100 KB) in the browser's own `<audio>` with `preload="none"`, so no script of ours runs
and nothing is fetched until it is pressed; and **an Art section**: her full-length art, the
bust and her two illustrations before and after her awakening (`icons/holojong/awaken/<id>-1`
and `-2`, 640px, 3.5 MB for the 74, cut from the game by Gamerch's wiki, JPEG with a fade on the
right edge), and **her mahjong tile** (`icons/holojong/tile/<id>.webp`, 360px, 572 KB for the 37,
the official site's `hai-2x/chara/<key>.webp`: her chibi face on a white tile, the one the
owner did not want for the roster's faces and asked for on 2 December 2026 as a picture of its
own). The same scripts bake them, by hand (`--force` to take every file again). **The
gifts, their values and the unlocks were checked on 2 December 2026** against Gamerch's table
and its 37 character pages and, for the gifts, HJNote (`holojong.com`): no difference. They are
all **fan-compiled; no official or datamined source exists** (searched in Japanese and English).
The unlocks as listed (stamp, cut-in and home voice by star rank) are Gamerch's alone; the
other system, **affection** (5 levels, each unlocking a story and voices; at the top, with
the items it takes, "forming a bond", which gives a bond story, voice and an exclusive stamp),
is described by Game8, HJNote and Gamerch, which agree, and is **carried since 2 December
2026** (`AFFINITY_WAYS` and `AFFINITY_UNLOCKS` in `holojong-members.ts`, on the characters page
and on each character's, under "Affection"): a gift gives three times as much if she likes it,
with a daily limit shared by every character; a match with her gives a fixed +20 in single mode
for 5 matches a day; missions give titles and accessories. A commenter's "50 blue and 10 gold
liked gifts to form a bond" is one unverified remark and is not carried. The game id in the code stays `holodori`,
and no address moved: the guide is still `#/holodori/mahjong`.

**hololive Dreams** (`#/holodori`, 54 holomems, the game's own word for its cast). The
Hololive page leads to its **front page** (`views/holodori-home.ts`, 18 October 2026, the owner's "home
page"): a tile into each of Holomems, Songs, Cards and Gachas with its count and a few of
its pictures, and one into the calendar with the next four faces and who is next (17 November
2026; three to a row under 1320px, the calendar's two wide; on a phone two to a row, the count over the name and the pictures overlapping more rather than squeezed out of shape, a song's jacket kept square; under 360px closer still, the name a size down), the gachas running now, the next six birthdays as the game's round icons,
the next six debut anniversaries under them (15 November 2026, the owner's ask; "Upcoming
Birthdays" and "Upcoming Anniversaries", the owner's wording, and "New Songs": a birthday's face
has the calendar's cake on its corner, on pink, and an anniversary's a seal (`.hh-seal`):
hololive's triangle itself (`icons/games/holodori.webp` as a mask, 32px, about the cake's size: 46px until 6 December 2026, when the owner found it outweighed the cake) in the game's blue
(`$cover-deep`, the owner's pick over the sun), edged in white by a drop-shadow, with "5th" in
white on its larger triangle, over "5th anniversary", the day and
the days to go; a star beside the number was tried first, which the owner found read as a
rarity, then a round stamp with the triangle inside it, where they wanted the badge to be the
triangle; the cake
is ours still, a search of the game's stamps and items and of the web that day finding no
hololive one; an anniversary's "in N days" carries the birthdays' `data-bday` hook with the
debut's month and day, so `freshen()` sets it with no rule of its own),
and the six newest songs. Its first tile leads to the Talent section's line-up, where the sticker sheet's did until 13 December 2026.
`scripts/build-holodori-index.mjs` reads six tables of HolodoriDB's dump of the game's
master database from `raw.githubusercontent.com` (`HolodoriDB/holodori-db-eng-diff`, one of
six per-language repositories that are each the whole database; a bot refreshes them every
three hours). The roster is the `Character` table's playable rows, 54 of 62, which are
exactly the talents the game's own site lists; the other eight, talents who have graduated,
have a name and a costume and no profile. An entry is id, name, short name, branch, groups,
fan name, birthday, debut, greeting and colours (the table's five), in the game's own order,
and `art`. The dump itself is unofficial and carries no licence; what is baked from it are
facts the official site also publishes. The owner was told so on 11 October 2026 and kept
the roster.

**The pictures are the official site's, not the game's.** The game's assets are encrypted
and its terms forbid extracted ones; its site's holomem page
(`www.hololive-dreams.com/en/holomem`) publishes each talent's key art, the whole figure on
transparency, through its image host (`images.microcms-assets.io`). The build reads that
page, matches each picture to a holomem by her English name, fetches it once at 560px and
bakes a bust (`holodori/figures/<id>.webp`, 176x232 on transparency; the page paints her
colour behind it): a crop 0.72 of the figure's height, its top 4% down, centred on the
head, which is where the opaque pixels of the figure's top quarter centre, or a place
recorded by hand (`FACE_X`) for the seven whose hair, ears or a prop pull that off. The
owner chose these pictures after being told that the game's guidelines bar reproducing its
promotional material without permission, and approved the download on 15 October 2026 (54
pictures, about 1.6 MB, baked to 750 KB). The footer credits both sources.

**Retired 13 December 2026** (see "The Talent section"): what follows is the sheet as it was, kept for its history; its code was deleted.
**The roster was a sheet of stickers** (`draw` in `views/holodori.ts`, `_holodori.scss`); its
calendar has a page of its own, below. It began on 15 October 2026
as a sticker album, the owner's pick from the fifth hand of directions, with the category's
grid beside it; the sheet came before both on 16 October, and on 17 October the owner had
the album and the grid taken out. **The sheet** is every sticker at once, the owner's ask
for the whole cast on one page: a block to a branch, flowing on beside the last where
there is room, a block to a generation (a dashed die-cut line round its stickers, its name on a tab stood on that line; 3 December 2026, the owner's pick over a strip down its side, whose sideways lettering read oddly) and her short name under each sticker, each holomem
once (Fubuki in her first group, Gen 1). The sticker's width is set from the sheet's (`--s`,
56 to 84px) so that all 54 stand on a 1280x800 or 1440x900 screen; on a phone it scrolls.
The branches are the game's own: DEV_IS is a Japanese branch, and the game has only ReGLOSS
of it (four; Hiodoshi Ao's row is not playable), and no FLOW GLOW at all, in its data or on
its site (checked 17 October 2026). **The sheet listed the talent the game lacks as well until 8 December 2026**, when every
talent went to the Talent section (below) and the sheet became the game's **Member** page,
the game's 54 alone (`getHolodoriCharacters()`) (9 November 2026, the owner's ask: "DEV_IS FlowGlow and newer members such as asobi
mawaritai"): the five of FLOW GLOW and the four of ASOBI★MAWARI-TAI!, **recorded by hand** in
`scripts/lib/holodori-outside.mjs` from hololive.wiki's infobox of each (`Debut Date`,
`Birthday`, `Fan Name`; the owner's pick of that wiki over the official site). Only active
talent: every other one the game lacks has graduated or belongs to Holostars or UPROAR!!, brands
the game does not carry. The build writes them to `holodori/outside.json`, and
`getHolodoriTalent()` (the game's 54, then these) is what the sheet, the calendar and the front
page's birthdays read; every other page keeps `getHolodoriCharacters()`, the game's own. They
have no card, song or page of their own: a sticker with their avatar (below), their `profile` link
(the official hololivepro.com page, which `holomemLinkAttrs` in `render/holodori-format.ts` puts
in place of her page's), the sky for their colour, and a number that goes on from the game's.
A new debut is one line in the record, and a talent the game gets is dropped from it once the
dump has her.

**Every round face is the talent's YouTube avatar** (10 November 2026, the owner's ask: "for all
the icons use vtuber's YouTube profile picture, keep a copy for asset"), the game's 54 and the
9 outside it, in place of the game's own icon: the calendar, its dates list and its menu, the
next-birthday banner, the front page's birthdays and its tile, and a song's singers. Each is
the og:image of her channel's page at 256px (the owner approved the downloads: 63 files, about
2.5 MB fetched) baked to **256px WebP in `icons/holodori/avatars/<id>.webp`, 1.3 MB, tracked**, the
copy kept as an asset, by `node scripts/bake-holodori-avatars.mjs` (`--force` to take them all
again) from `scripts/lib/holodori-channels.mjs`, which records each channel by hand from
hololive.wiki's infobox of her (a `UC…` id or an `@handle`; FUWAMOCO have one channel for both).
It is run by hand and not by the build, which would fail on YouTube's consent page, and the
build only reads the folder (`addAvatars` sets `avatar` on a roster entry that has a file).
`faceOf` in `render/holodori-format.ts` is where a face is chosen: the avatar, else the game's
icon (drawn at 130% so that its ring falls outside the circle), else the bust. The sticker's
picture, the cards' and the Profile tab's stay the game's own art. A new debut is a line in the
channels file and a run of the script. Koganei Niko's birthday is 25 July as the wiki
and the Japanese site give it; the English site printed Isaki Riona's by mistake.
**A birthday in the next 60 days lifts her sticker**:
tilted, a corner peeled, a sun-yellow tab with the date ("Next" on the nearest of all 54,
whatever a search leaves on show); on the day it lies flat in a ring of the same yellow.
**The next birthday is spotlit** (18 October 2026, the owner's ask): a sun banner over the
sheet and the calendar names whoever is next, with her icon, the date and the days to go
(and today's on pink), and on the sheet her card has an ink "Next" tab, **a hand-drawn loop**
round the card, its tab and her name, and **a curling arrow** coming down from above onto the
loop's upper right, under the words "birthday next" in a hand (`.next-note`: Segoe Print,
Bradley Hand or the reader's cursive, no font of ours; the arrow starts where the words begin,
the owner's sketch, and where the sheet ends first all three are mirrored to her card's left
(`.arrow-left` on her slot, set by `draw` from the words' width; `.arrow-mid`, the words over the
arrow's start, where neither side has room); on a phone her row drops to make
room above, and the loop and arrow are cut at the screen's edge, not scrolled to),
all in the game's blue and drawn once as the sheet comes up, the loop
first (`.next-circle`, `.next-arrow`, `NEXT_ARROW` in `views/holodori.ts`; 6 December 2026,
the owner's sketch and then "circle the upcoming birthday holomem", in place of a sun ring, a
bob and rays turning behind her). "Next" is everyone on the nearest day, so two who share a
birthday are both lit (none of the 54 do today).
Hakos Baelz's 29 February is the 28th in a year without one. All of it goes by the reader's
clock. **A search or a filter greys the other slots** to their printed outline in place, so
nobody's place moves. The filters are Branch and Generation, the generations sorted by
branch. **A holomem in the game is her two cards, one on each side** (4 December 2026, the
owner's ask, in place of the bust sticker): her one ★3 in front, its art a little closer in
since its generation is lettered round her, and behind it her standard ★5, the first of her
★5s that no pickup banner in `gachas.json` features (her launch card, or for the six who came
later their first), each in its rarity's frame as on the Cards page, with no stars. **A press
near either side edge swaps the two** (a strip a quarter of its width, a third under a finger)
**and a press in the middle opens her page**. The swap is a deal, not a flip (6 December 2026,
the owner's ask, in place of a 3D turn), moving as a Tinder card is swiped (the owner's ask of the
same day): the card in front swings out toward the edge pressed, turning 20° about a point below
it, then tucks behind as the other grows from 94% to the front (`hd-deal-out` 0.7 s, `hd-deal-in`;
`--dir` set from the edge; `.dealt` while it plays). What says it swaps (6 December 2026, the owner's ask, after a 5px strip at the top and right): the card behind leans out 4° about the same point below the cards as the swipe (`--peek`, `transform-origin: 50% 160%`), and pointed at, an edge leans it 10° that way, her slot raised over its neighbour (only where a pointer can rest, and for the keyboard's focus). Pointing at the middle lifts the card in front 4px with a shadow, since a press there opens her page. **On a touch screen a sideways swipe on the card swaps it**, toward the swipe, and a tap opens her page (6 December 2026, the owner's ask, in place of a swap chip; `touch-action: pan-y`, so an upright swipe still scrolls; past 24px and mostly sideways; the click the swipe ends in is swallowed). No strip takes a tap there: the left edge is hidden and the right one has no width, kept for a screen reader. The cards stand 16px apart, for the card behind leaning out (on a phone first, and on a desktop too from 6 December 2026). The card does not incline and has no corner curl (the owner's asks of 5 December; a birthday's card is lifted, not tilted or peeled, 6 December); and, the first time the sheet is drawn in a visit, every card's ★5 leans out 12° and back, one
after another. Cards are 72 to 108px wide. Which are turned is kept while the page is open, through a search. The talent the
game lacks keep the avatar sticker, which opens her official profile.

**The calendar** (`#/hololive/calendar` since 8 December 2026, the Talent section's, below; `#/holodori/calendar` still serves it; "Calendar" and not "Birthday Calendar" since it holds
debut anniversaries too, 10 November 2026; `views/holodori-calendar.ts`, 9 November 2026, the
owner's ask for a rework after hololive Fan Wiki's monthly calendar post, taken for its layout
only and drawn in the game's own look) is one month at a time, where it was the next twelve as
a card each and a view of the roster. A month is a grid of seven columns from Sunday, the
album's paper with a square to each day and the round face of whoever's date it is in it; a
**cake on a face's corner is a birthday and hololive's triangle a debut anniversary** ("2nd debut
anniversary"; the cake is a filled glyph of our own since 13 November 2026, three candles where
a stroked cake was: hololive publishes no icon for it, a search that day found none; the
triangle is the front page's seal, `icons/games/holodori.webp` as a mask in `$cover-deep` edged
in white, with no disc, since 15 November 2026, the owner's ask, where a star on the sun was;
the legend's key is the same. **Every anniversary mark carries its number** ("5th" on a face 56px
wide or more, the owner's ask of 15 November 2026; on a smaller one too from 18 November, when
the bare triangle was found to say nothing on the agenda's, the menu's, a shared square's and a
phone's faces), by container queries on `.dcal-face`: a face alone in its square off a phone,
about 64px, has the seal at 60% of the face and the number 20%; from 24px the mark is a pill
in `$cover-deep` edged in white, hung off the face's corner, the triangle in white before the
digits (9px or more); under 24px, a shared square on a phone, the digits alone (8px). The
ordinal's letters are kept for the large seal; the tooltip, the label and the agenda's text say
them in full. Two share a square side by side, three or four make two rows of two, and past
four a count, a disc in the ink with white on it (it was the sun's, which is today's and an
anniversary's). **Faces in one square never overlap** (15 November 2026, the owner's report of
the 9th, FLOW GLOW's debut): the gap between two is 6px, wider than their two rings, and three
or four are sized by the box's height as well as its width (`--face`; by the width alone the two
rows were taller than the box and ran over each other and the date), about 31px in an 87px
square where they were 38. The count is 0.72 of a face, always the smaller. On a phone four are
about 15px each, with thinner rings and no cake or triangle, which would cover the face. **Today is on the sun**: its square cream with a sun ring and halo, "Today"
beside its number, its weekday's heading a sun pill; what has passed this month fades. **The
month is picked from a panel of our own** (13 November 2026, the owner's ask, after the
browser's own drop-downs of 10 November): back and forward, the month and year as one button,
and Today. The button opens the year and its twelve months, the one
shown filled and this month dotted; a month shuts it, as do
Escape and a press outside, and the arrow keys move among the months (`monthPickerHtml` draws
it, `calendar-picker.ts` works it for the page and the menu both; `monthMoved` is the pure
step from a press to the month it leads to). **The calendar is this year's alone** (15 November
2026, the owner's ask; the year had a step either way and no bounds until then): the panel has
no year steps, back is off in January and forward in December, and a step that turns its own
button off hands the focus to the month's button. The year is the one the page opened in, and
Today goes to the reader's own. **The grid is 680px
at most, so that a month is on a screen with the dates beside it**: at full width, on a 1440px
window, it was taller than the screen and nobody saw the list under it. Under 1040px the list
goes under the grid. **The dates are an agenda** (`.dcal-agenda`, 13 November 2026, the owner's
ask: a bare day number beside a face told nothing): a block to a day, a tile with its weekday,
its number and how far off it is ("in 2 days", "4 days ago", within 60 days), and beside it
whoever's day it is, a face with the cake or the triangle, her short name and "Birthday" or "2nd
anniversary", so no date rests on a picture alone. The days run down one column that, beside
the grid, scrolls in a box as tall as the grid (`contain: size` on `.dcal-list`) and opens with
today at its top (17 November 2026; it ran on into a second column, and readers missed the
order); under 1040px it is the whole list under the grid. A line marks where today falls, or today's own block is on the sun. **A day with more than four, or in the
menu more than one, has a count (`+2`) that opens the rest when it is pointed at or focused**
(`.dcal-rest`, a face and a name to each, a link to her page; it opens to the right in the first
three columns and to the left in the rest, so that it never goes out over the sidebar, and
upward on a phone, where the count is at the square's foot).
It covers `getHolodoriTalent()`, so FLOW GLOW's second anniversary is on it, and
ASOBI★MAWARI-TAI!'s first (September 2027) once that year comes. The grid, the list and the menu are drawn by
`render/holodori-calendar-html.ts` (`entriesIn` is the one place a month's dates are worked
out). Its classes are `dcal-`: `cal-grid`, `cal-day` and `cal-bar` are the Arknights Events
calendar's, global in `styles.scss`, and a first pass under those names took its rules, and `hc-`
is the card page's (`.hc-page` has rules), which a second pass under it would have met.

**The calendar icon** (`#nav-calendar`, second of the topbar's section links, right beside the
game's logo, hololive Dreams' alone, with the same glyph on a phone, where the others lose
theirs) opens that page when pressed, and **pointed at, or reached by the keyboard, drops a small
calendar down** (`calendar-menu.ts`, `.dcal-menu` under `.sections`, hung from its left end): the
month picker, the month small, one face to a day and a count, then the next four dates from
today with the days to each, and a line saying that the icon opens the full calendar (it had an
"Open calendar" button; the owner asked for a guide instead). The picker steps through this year's months
and does not close it. It opens 120 ms after the pointer arrives and shuts 220 ms after it
leaves, so the move from the icon to the menu does not close it (the picker's panel is inside
the menu, so the pointer never leaves it; a press on the menu's bare ground does not close it
either); Escape (the panel first, then the menu), a
press, a change of address and Astro's page swap shut it, a finger's tap is only a press, and it
starts again from this month once a day or on leaving the page. The month is
drawn the first time it is wanted, from a chunk of its own (`import()`), so that no page carries
the cast for a menu that is never opened; the icon is in `index.html`, which both targets read.

**The game itself has two pages, Songs and Cards** (`views/holodori-songs.ts`,
`views/holodori-cards.ts`), built on 17 October 2026 after the owner asked where the game's
details were. Both are `mountRoster` pages with search, filters and orders, on the sheet's
dotted paper. **Songs**: a press turns a jacket over to its back (`holodori-flip.ts`). a jacket over the title (two lines held for every title, so a
row's singers and levels line up), the singers' faces and the four charts' levels in their colours (Easy, Normal, Hard, Expert);
the back has the length, the day it was added, the credits, how it is unlocked, the music
video and the copyright line. **A disc on the jacket's corner plays the song's chorus**
(20 October 2026, the owner's ask; 205 of 219 songs, the ones with a music video): the part
of the song's official music video the game marks as its chorus (`chorus`, from the Music
table's `chorusStartMillisecond` and `chorusEndMillisecond`), in YouTube's own embedded
player (`youtube-nocookie.com`, `holodori-clip.ts`). No audio is copied or hosted, which is
the point: the songs are COVER's and the publishers', and COVER's guidelines leave reusing
a song as it is out of what they allow. The player stays in view in the window's corner
while it plays, as YouTube's API policy wants, and can be moved (the owner's ask, 21
October): by the grip along its top, its title, or the arrow keys on the grip, kept inside
the window and remembered while the page is open; and resized (25 October), by a handle in
its upper left corner or the arrow keys on it, from 240px wide to as large as the window
holds it, keeping its lower right corner where it was. The disc is pink with a white edge (17
November 2026: white read as a button turned off) and gives a short shake every 4 s (two hops
and a swell; a wobble did not show on a round disc), **every disc at once** (6 December 2026, the
owner's ask: each disc one of 11 steps out of step, as it was, read as random twitching). A disc
drawn later (a batch of cards, a search) is put on the same clock by `holodori-clip.ts`, which
sets each shake's `startTime` to 0 as it starts. Pointing at it
or playing sets the shake's size to 0 (`--amp`) and leaves its clock running, so the disc is back
in step afterwards (before, those cancelled the animation and it restarted at its own phase,
18 November 2026); it has a faint ring that is always there and a white
arc that fills from the time the player reports over `postMessage`, with a halo
going out from it while the clip plays. **The game's chorus window is in the game's own cut
of the song, which is about 2 minutes, and the dump's `mvUrl` is most often the full music
video (3 to 5)**: found on 21 October by comparing each video's length with the song's
`playingSeconds`, 171 of 205 were more than 8 s apart, and the window landed in the wrong
part of them. Those songs' clips are therefore **recorded by hand** in
`scripts/lib/holodori-clips.mjs` (`CLIP_AT`): the first peak of the video's "most replayed"
graph where the game's chorus could be in the full version, 3 s before it, for the length of
the game's chorus. It is an estimate, which the song carries as `estimated` and the player
words "Highlight" instead of "Chorus"; the same pick on the 32 songs whose lengths line up
fell within 8 s of the game's own window 29 times in 32, over a narrow range. The same file
gives twelve songs the dump has no link for their official upload (`MV_FOR`, hololive Dreams'
channel, the game's length; Amaryllis and CORE//UNBREAKABLE added 25 October, KaienSpectacle 2
November, the six of November's updates and Yumemiru Sora He, from hololive's own channel's
lyric preview, 28 November); 8 songs
still have no disc, older ones whose only uploads are the full-length audio (the artist's
auto-generated "Topic" channel on YouTube) or a different version (an English cover, a fes.
key-visual PV, a call-practice video with voices over the song). A dump link wins over
`MV_FOR` (GREATEST had none until the dump gave it Kanade's official MV), so a line there is
dead weight once the dump has the song's link. **The clip plays at the site's volume** (25 October 2026), from a speaker and
slider under the video that set YouTube's volume over `postMessage`: in a player that small
YouTube's own slider drops below its speaker, and the owner found the pointer lost it on the
way. A new song's link comes from the dump,
and its game window is used as it is until someone checks its length. Filters: Original /
Cover, branch, singer; orders: Newest, Game order, Title, Expert. **A "Song rewards" panel
sits above the jackets** (4 November 2026, after holodori.best, which lists them on every song's
page): folded away, then four short lists: the best score rank (Red Diamonds), clears, a max combo
and a full combo (Hologold). The four `LiveMusic*Reward` tables have no song in them, so the
rewards are the same for every song and are shown once, not on each back. It stays as it was left
across a search or a pick (module state, the page being drawn again). holodori.best also lists a
combo to reach for each difficulty's max-combo reward (200, 300, 600, 800); no table the build
reads has them, so they are left out. **Holomem** (the cards): each card as a print (8 December 2026, the owner's ask), its 16:9 illustration whole in its rarity's frame with its name on an ink plate over the frame's foot (`cardPrintHtml`, the `print-frame` mixin), and under it her short name, its stars and its type; it grows a little under the pointer, a name cut short has its tooltip (`data-cut`, which `tooltip.ts` shows only while the text is cut), and the star is the game's own, glossy blue at every rarity (26 December 2026, the owner's asks; `icons/holodori/star.webp`); the gacha page keeps the tile: the card's own portrait (the game's, 1:2) in a frame
of its rarity (sky ★3, lilac ★4, a sun-to-pink foil ★5) with its type (Cute, Pure, Happy)
and the type's icon, opening the card's page. The three type icons are the game's, as
Gamerch's wiki has them (64px PNGs, `cdn.gamerch.com/contents/wiki/6026/entry/…`), baked once
by hand to lossless WebP in `icons/holodori/type-<type>.webp` (tracked), the owner's approval
of 29 October 2026; they stand on the card, the card page and the Type filter's badges. Filters: rarity, type, branch, talent; orders: Newest, Generation,
Rarity.

The build reads them from the same dump: `Music`, `MusicDifficulty` and `LangMusic_Eng`
for the songs (tutorial rows dropped), `LiveMusicHighestScoreEvaluationRankReward`,
`LiveMusicClearCountReward`, `LiveMusicDifficultyMaxComboCountReward` and
`LiveMusicFullComboReward` with `Item` and `ResourceTypeDetail` (and their language tables) for
the rewards, and for the cards `Card`, `CardLevel`,
`CardLevelLimit`, `CardPotential`, the three skill level tables, `SkillTreeConnectEffect`,
`Costume`, `LiveLeaderSkill`, `LivePassiveSkillEffect`, `LiveActiveSkillEffect`,
`CharacterVoice`, `LiveDialogueVoice` and their language
tables. A card's type is not named in `Card`; it is read from the skill-target text its
`attributeType` points at ("[attribute=cute]Cute Type[/attribute]"). 54 cards have no
outfit and so no outfit skill. **The jackets are the
official site's** (`/en/music`, the owner's approval of 16 October 2026): matched to a song
by its title, folded to letters and digits, and baked to 240px WebP (157 files, 2.6 MB).
The 58 songs the site does not list (the newer ones) have the game's own jacket from
HolodoriDB's CDN instead (`img_music_jacket_<jacketAssetId>`, approved 17 October 2026;
215 files, 3.6 MB in all); a song with neither would stand its singers' busts on their
colours in its place (the first letter, for a song the whole cast sings).
Each of the three files is kept from the last build, or written empty, when its tables
cannot be had.

**A card has a page of its own** (`#/holodori/members/<id>`, `views/holodori-card.ts`, 17
October 2026, the owner's "card pages first"), after holodori.best's card page: its
illustration in its rarity's frame (opening the art viewer on the CDN's full-size file),
still until a 5-star card's (84 of 192) **Play** is pressed (Reveal until 25 October 2026;
`holodori-reveal.ts`, 20 October 2026), which plays the animation, the signature and the
card-get line from the CDN as the game does for a card won, from one tap (a browser lets a
page play sound only after one). **Play is a round icon in the stage's top left corner with
two toggles beside it, Sound and Signature** (29 October 2026, the owner's ask, in place of
the Illustration, Animation and Signature tabs): Sound off plays it all muted, Signature off
hides the writing (its video still runs for time); both apply at once mid-play and are kept
from card to card. The icon is pause while it plays and replay once it is over; it, or a
press on the screen, pauses and goes on from the same place. **The order is read off a recording of a real 5-star pull** (a
YouTube video, 21 October 2026; frames sampled and its audio's loudness measured in the
browser, nothing downloaded): the line is said first, on a white screen with its words
(here the line in the holomem's colour, whole from the start, with no label over it: the
karaoke fill and the "Card get" label went on 25 October 2026, the owner's ask; the audio is loud for about 1.5 s
there and silent for the rest; the words are what she says, so a holomem of the hololive or
DEV_IS branch has the game's own Japanese, from the dump's Japanese edition
(`holodori-db-jpn-diff`, `LangCharacterVoice_Jpn`, a voice line's `ja`; 25 October 2026), and
an EN or ID holomem the English). **Behind the line stands her emblem, with sparkles over
the white** (29 October 2026, the owner's recording of the game): the game stands her mascot
there as line art, a pale foil of her first colour (warm at the top, a cool lilac at the foot),
at 43% of the screen's height, under words in that same colour at 5% of it. **It is the mascot's
head alone for most of them** (26 December 2026, the owner's report that Marine's was wrong: the
page drew the whole keychain, thickened until its detail ran together): Marine's bear is closed
at the chin, Sora's keeps its bow, Okayu's is an upright onigiri, and Ririka and Raden have their
crest instead (`img_chr_motif_sub_<asset>`). No file of those heads was found on HolodoriDB's CDN,
so `scripts/bake-holodori-marks.mjs`, run by hand, cuts and closes each by the places recorded in
it into `icons/holodori/mark/<asset>.webp` (`markUrl`), checked one by one against a recording of
all 54 (youtube.com/watch?v=icYPr_rwmpA). Three are not the game's drawing: Okayu's is drawn, her
motif's being tilted and tied, Suisei's cat looks aside where the game's faces front, and Towa's
face is drawn in. The cuts are made from the whole mascots in `icons/holodori/motif/` (55 files,
347 KB), the game's `img_chr_motif_main_<asset>`, which the CDN does serve: the stroke's colour,
read just inside the keychain's cream border, and every pixel near it or darker, less the
keychain's shadow, baked by hand on 31 October 2026. A new holomem needs both bakes. The page
paints the head on a canvas (`paintMark`).
Four-pointed sparkles twinkle over the white at places drawn from the card, and the words open
out from their middle as the screen comes up, as the recording shows. Then the animation
plays and the signature is written
over it from the same instant. The animation is silent, begins on a white burst (which is
why the white screen leads into it; the white screen stays until both videos can play through,
6 s at most, and goes only on the animation's first frame, since the CDN is slow at times (its
files are immutable, so a browser keeps them) and a press alone gives them only the line to
load in, so both start loading when the card's page opens (`warmReveal`; the stage adopts the
elements, ready at the press where they were not): the poster, the card's art, showed through in between, or the animation
stalled under a signature that wrote on; measured over all 93 by a throttled run) and ends on a flash, after which the card's own art
comes up under the signature, which stays. The owner's asks that led here: "can they all
be play tgt" (all three at once, the first version after the animation-then-signature
one), then "check YouTube for some reference so the timing would look impeccable".
**The signature's video is 1280x1440: its top half is the writing in colour and its bottom
half a white matte of the same strokes**, two 16:9 pictures that line up with the card (the
first version drew the whole frame, which showed the writing twice and off to one side).
Both halves are drawn onto canvases (a canvas shows a video from another host and only
cannot be read back, which nothing does; the CDN sends no CORS headers) over the screen,
the matte inverted and multiplied in and the colour screened in, which is the alpha
composite. The writing fades out in the video's last half-second, so the frame before the
fade is the one that stays (`FADE`). Under the screen three tracks (the line, the
animation, the signature) run along the whole (10 s, 9 s and 5 s; they follow the line with nothing between
since 18 November 2026, when a 0.4 s hold, drawn as a gap in the bar, was taken out), with the volume (Skip to end and Replay were dropped on 17 November
2026: the seek bar taken to its end skips, and the corner button replays). **They float over the screen's foot** (31 October
2026), hiding 1 s after the pointer stops while it plays, and a chevron folds the tracks away
(kept while the page is open); a click on a 5-star card's still illustration plays it, and the
gallery button in the stage's corner opens the art viewer. **A seek bar lies over the
tracks** (25 October 2026, the owner's ask): an unseen range input over their column, with
a playhead drawn beside it; a press, a drag or an arrow key (a second a press) plays on from
that place, finished or not, with each of the three put where it is at that moment (`jump`);
past the end is Skip. Beside the stage are the
name, the holomem (a link to her page) and a fact list; then **Stats**, a level
slider and blooms 0 to 5 over the three stats and their total, with the limit breaks the
level needs (each stat led by a tile of its letter, P, T or S, ours: no file of the game's
stat icons could be had); **Skills**, passive, active, special, connect effect (none on a 3-star) and
outfit skill, each at the level the bloom gives it, the first three with the game's icon
for what the skill does (the CDN's `img_skill_icon_<passive|active>_<effect type>`, white on
transparency, set on a tile in the skill's colour; the effect is its level-1 row's in
`LivePassiveSkillEffect` / `LiveActiveSkillEffect`, the payload's `icons`; 29 October 2026;
the connect effect and the outfit skill have no file there); **Voice lines** (card get, conversation,
live skill, bloom 1 to 5: 5-star cards only) and **Live dialogues** (her line and another
holomem's answer, 390 across the cards), each with its audio from the CDN, as bubbles
(`holodori-voice.ts`): in the speaker's colour with her face, the card's own holomem on the
left and whoever answers on the right, filling with its words as it plays (one row after
another, each as far as its words are long: a hard-stop gradient clipped to the text, since
an inline box's background runs along its rows end to end; a clip of the whole block filled
every row at once until 28 October 2026) and with a
waveform to press for a place in it (a shape for the eye, from the line's name, not read
from the audio). A dialogue has Play conversation, and one dock, pinned to the window's foot
while the voices are on screen, has previous, next, play, the line's waveform, its time, a
volume and a speed. **The volume** (a speaker that mutes and a slider, `volumeHtml()` in
`holodori-audio.ts`, the owner's "make voice adjustable") is one for the voice lines, a
reveal's three parts and a song's clip, starting at 25% (the owner's pick, 25 October 2026;
it was 50%), kept in `localStorage` and the same wherever it stands on the page.
One sound plays at a time across
the site (a reveal, a line or a chorus stops the one before), and a change of page stops it. The page keeps its stage
and voices when a bloom or the payload redraws the rest, so that nothing playing is cut.
The level and bloom are kept from one card to the next; the level opens at the card's top. Previous and
next card in the game's order are at the trail's right.

Everything under the head is the payload, `card-details/<id>.json`. **A stat is
`ceil(ceil(base × share / 1000) × (1000 + boost) / 1000)`**: the level's base from
`CardLevel`, the card's per-mille share of it, and the blooms' stat boosts added up (a
5-star's bloom 2 gives 100; a 3-star's bloom 2 gives 50 and bloom 5 100 more). Rounding
twice is holodori.best's: seven of its numbers across a 5-star and a 3-star card were
matched only that way. A skill has two levels, and the bloom whose `CardPotential` row
names it raises it to the second; the payload keeps both texts. A level past a cap needs
a limit break: `CardLevelLimit` rows carry no count, so they are sorted by cap.

**The card art is HolodoriDB's CDN's** (`cdn.holodori.dev`, which serves the game's own
files unpacked; public, no bot check). Each card's portrait (`img_card_vert`, 256x512) is
re-encoded to WebP, its illustration (`img_card_full_…_unsquished`, 1820x1024; the plain
file is the same squeezed to 2048 wide) baked at 1024 wide: 384 files, about 74 MB fetched,
22 MB baked, approved by the owner on 17 October 2026. The animations, signatures, voice
lines and the full-size illustration are asked of the CDN by the page and never downloaded
by the build. **The audio and video are backed up monthly** (the owner's ask, 18 October
2026): `node scripts/backup-holodori-media.mjs` after a build fetches every voice line (a
card's and a holomem's), live dialogue, animation, signature and full-size illustration the payloads name that
`backup/holodori-media/` (gitignored) lacks, about 620 MB (4,328 files, 9 November 2026), and uploads the folder as
`holodori-media.tar` on the `media-backup` release. With the folder empty it starts from
that tar, so a run with the CDN gone never uploads less than the release had.
holodori.best's own API sits behind a Cloudflare check and is not read.

**A card's page holds its holomem's as well** (26 December 2026, the owner's pick of two
prototypes; she had a page of her own, `#/holodori/holomem/<id>`, from 17 October). Over the
page are her face, her name and a row of all her cards, the most stars first (`cardsOf`), and
under them five tabs: Stats & Skills (all of the above), Profile, Songs, Stickers and Her Voice
Lines. `render/holodori-card-page-html.ts` draws the whole page, apart from
`holodori-card-html.ts` so that the page's script does not carry the songs and the talent;
`wireTabs` in the view works the tabs. **The open tab is in the address** (`?tab=songs`, none
for the card's own) and in the links to her other cards and to the holomems either side, so it
holds from one to the next. The songs' player and turning load when Songs is first opened, and
her voice lines' payload when their tab is; leaving a tab stops a line or a reveal, and a
song's clip plays on, its player being the window's. A link to a holomem is `holomemHref`: the
Profile tab of the first of her cards with the most stars, where Astro's `redirects` send each
of the 54 old addresses too. Previous and next at the trail's right go from holomem to holomem.

**The words** (26 December 2026, the owner's ask to standardise them, after reading the game's
own text in HolodoriDB's dump): **the pages say holomem and never "card"**, for the girl and for
each version of her that the game gives ("Holomem" in the topbar, "Every version of every
holomem", the Talent filter for who she is); "card" is the word in the code, its data and
this file. The
game calls the girls "holomem" on screen and the collectibles "Members" (メンバー), with "Card"
for the Connect feature and in its data; the owner took "Cards" and, on seeing it, holomem; and
"character" is the data's word for the girls, never the screen's.

**Profile, Songs and Stickers** are `render/holodori-holomem-html.ts`. The game site's key art is wide (about
1.64:1) with her on its right and running off its foot, so it fills a stage of her colours as
tall as the stage, at its right end, and her profile (number, groups, greeting, birthday with
the days to it, debut, fans, colours) stands on the stage's empty left; on a phone the stage
is the picture's shape, over the profile. Songs are the ones she sings (not the whole cast's,
which are counted), the Songs page's own tiles, a jacket turning over as there; Stickers her six **membership
stickers** (two sign-up stickers and four more, the Stamp table's `chr-membership-*` rows;
FUWAMOCO's, filed under 80001, are both twins'), die-cut with a white edge. The stickers
and the 54 round icons are the CDN's (`img_stamp_<asset>_lang-eng`, 512px, baked at 256;
`img_chr_icon_normal_<5 digits>`, 256px, baked at 128), approved by the owner on 17
October 2026: 6.9 MB and 0.45 MB baked. The game's 11 common stickers are no one's and are
left out. The picture is not baked: the entry's `figure` is its address on the site's
image host, which the page asks for at 720px; without it the bust stands in.

**Her Voice Lines** (4 November 2026, after holodori.best's holomem page, which
has them): 2,960 lines across the 54, in the groups the game files them under in
`CharacterVoice`'s category column, System (rank up, profile, ten comments, login bonus,
membership), Members (level up, train, blooms), Live (start, skill, SP skill, end, result) and
Others (the Harmony Garden announcement), each group in the game's order, and after her own
the lines of each outfit she has a card for, named for it. Sora's 16, 13, 18 and 1 match that
page's. They are bubbles in her colour with a dock of their own, drawn by
`holomemVoicesHtml` in `render/holodori-card-html.ts` and played by the same `voiceClick`, at the same volume. The payload,
`holomem-details/<id>.json` (about 9 KB), is fetched when the tab is first opened, on both
targets: drawn into the HTML it would add its lines to every one of her cards' pages. The category is on the row beside its
`data`, not in it, so the build reads `CharacterVoice` itself where `table()` would drop it. The
table's other rows (a minigame's cries, quest and park talk) are in no category and are left
out, as on holodori.best. The voices' audio is played from the CDN and is in the media backup.

**Gachas** (`#/holodori/gachas`, `views/holodori-gachas.ts`, 18 October 2026): every
banner, running now first (edged in the sun, with "Ends in 22h 36m"), then **Up Next**, the
recorded banners still to open, soonest first (the sun's edge dashed and the status outlined;
3 December 2026: until then they stood under "Running Now", on the front page too), then the standing and
beginner's gachas two or three to a line, then the past banners; each is its logo, name,
dates in the reader's own clock and the cards it features, opening their pages. **The
dump names a gacha by its id alone** (`Gacha`, 29 rows), so the names, dates and cards are
**recorded by hand** in `scripts/lib/holodori-gachas.mjs` from holodori.best's gacha pages,
as the Path to Nowhere release record is from S1N: one entry a banner, its two gachas (the
usual one and its "Take your pick!" twin, which share name, dates and cards) as one, times
in UTC. Read on 18 October 2026; holodori.best does not load three (the launch banner's
pair, `pickup-*-260728`, and the ★5 ticket gacha), so they are left out. **A pickup banner
newer than the record is read from the dump itself** (29 October 2026, when the record had
fallen a banner behind and the owner asked why the newest cards were in and their banner
was not): its gacha points are named for it ("Free-Style Cosplay Night Gacha Pt",
`LangGachaPoint_Eng`), its id carries the day it opens (`pickup-normal-261029`), and its ★5s
are the new ones: the next in the game's order of cards (`Card.order`, the order `cards.json`
is written in) after every earlier banner's, as many as its points buy
(`ExchangeBoothFixedItem` has a row for each featured card and does not name it; on the nine
recorded banners that count is the recorded one, and their cards run on in that order with no
gap). Until 14 November 2026 they went by the number in a card's id, which is not the order of
release: the cards of 6 November are `uniq-0113` to `-0115` and those of 14 November
`uniq-0104` to `-0108`, so Heartwarming Chill Time took all eight and Bright Autumn Trip had
none. It opens at 11:00 JST, as every recorded
pickup but the area celebration did; it ends the minute before the next banner opens, and
the newest has no end until then (the page says "Running · end not announced" and "end to
be announced"). Its usual, free and "Take your pick!" gachas are one entry, marked `auto`.
What the dump does not name (a "fixed" gacha, the ★5 ticket) is left out with a warning, as
is any gacha neither has, and a featured card the Card table lacks. An entry in the record
is still the word on a banner, and is how one the dump reads wrong is put right. The logos are asked of the
CDN by the page (`img_gacha_logo_<id>_lang-eng`, 205x128), not baked; the ★4 ticket gacha
has none.

**What is announced comes first** (20 October 2026, the owner's ask to know a banner
before it opens). The game previews each new ★5 about a day ahead on its English X account
(the dump learns of the gacha only once it is open, within the hour), and X cannot be read
by a build. **hololive Dreams Lab** (`dreams.wf-calc.net/wiki/game-updates?lang=en`), a fan
site whose robots.txt allows a crawl, collects those posts by date on a server-rendered
page, each an `<h3>` with a paragraph under it that names the holomems after one "★5" ("new
★5 Usada Pekora, IRyS, Momosuzu Nene and Pavolia Reine") and
the opening as "gacha … from Monday, October 19 at 11:00 AM (JST)" (or "… start on Thursday,
October 29, at 11:00 JST", 24-hour) and the official posts linked. `buildUpcoming` reads the
paragraph and not the headline, which went from "★5 [Card] Holomem previewed" to "New ★5
Vestia Zeta and Nerissa Ravencroft previews" on 27 October 2026, when it began to miss the
new banner: one post may reveal several cards, each with a link of its own, matched to the
holomem by her name, or the start of it ("Iofi"), in the link's label. **The paragraph named
the card too, as "★5 [Card] Holomem", until the Lab rewrote every post without it** (found 14
November 2026; the build had read no preview since the ones of 5 November): the bracket is
still read where one is given, and a preview without one shows as "★5 Holomem". It writes
`holodori/upcoming.json` (holomem, the card where given, opening time in UTC, the post),
keeping those that open no more than 14 days before the build, and warns if it reads no
preview anywhere on the page, which holds every one since October.
The page shows them under **Announced**, a card to each opening time, until the record has
a banner opening within the hour of it. A preview names no banner, so the card reads "New
★5 Holomem"; not every ★5 is previewed there (Kaela was not, for Blissful Seaside Days).
**That is why the deploy runs daily**: a preview is up for about a day before its gacha.

**Announcements** (28 October 2026, the owner's ask, on the front page and nowhere else):
the 8 newest of the game's notices, between the gachas running and the birthdays, each a day,
a headline linking its official post, and a "Lab" or "Steam" tag, under "Japan time". Two
sources, read by `scripts/lib/holodori-news.mjs` into `holodori/announcements.json` (the 40
newest, newest day first): the same Game updates page as above, whose `<h3>` is the headline
and whose "Source:" line is searched for an official link, and Steam's news for the game
(app 4282500, no key; its own posts only, linked at their page on the store). **A day is
Japan's**, the Lab's own for its headings and Steam's time put on it, and is not converted
to the reader's clock. **The links are an allowlist**, the game's two X accounts (the English
one before the Japanese), `hololive-dreams.com`, `qualiarts.jp` and `cover-corp.com`: a Lab
item whose line links none of them is left out, with a count in a warning (9 of 195 today:
seven from the launch week with no link at all, a press release on einpresswire.com and a
page on konami.com), since the owner's rule is a link to the official post.
Only the headline, day and link are kept: **the headlines are the Lab's wording, a third
party's**, and the footer credits it, so no summary is kept. A Steam patch and the Lab's item
about the same version both show. Either source failing, or a Lab page that yields nothing
(its markup has changed), throws, and `writeOrKeep` keeps the last whole file, so the section
goes stale rather than half-fresh; with no file it is written empty and the section and its
credit are left out. **Steam's 3 newest posts are kept in any case** (the Lab gives a few items
a day, and the 40 reach back to 17 October today, so the last patch, of 2 October, would be
out of them), and **the newest of them is always shown**: it takes the 8th place when the
Lab's days fill the rest (`shownAnnouncements` in `holodori-home-html.ts`).

The world is scoped under `body[data-view='holodori']` and each of its other pages' views: the shell's surface variables
restated in white and the game's ink, a plain sky ground (its "Dream Park" lettering, tiled
over it, was taken off on 31 October 2026, the owner's ask), and Poppins (600 to 900, self-hosted, OFL) throughout. Like the rest of the
site it animates whatever `prefers-reduced-motion` says. Its handlers are assigned to its
own page element, since `card.ts`'s finder takes `document`'s.

**The Holojang guide** (`#/holodori/mahjong`, `render/holojong-html.ts`, `views/holodori-mahjong.ts`;
19 November 2026; part of the Holojang section since 1 December) is a beginner's guide to hololive Mahjong -Holojang-
(ホロライブ麻雀 -ホロじゃん-, COVER and Aiming), in English and Chinese, in this world. **"Holojang" is
the owner's name for it** (28 November 2026): the game has no English title, its own pages are
Japanese only, and its domain spells it `holo-jong`; the file and route names keep `holojong` and
`mahjong`. It was out on 25 November (iOS, Android, Windows; the browser version delayed with no new
date), and the guide was brought up to the released game on 28 November: how to get it on each
platform, the modes and the beginner assist. **Its facts are the official site's** (`holo-jong.com`,
its notices under `/information/`, whose text the page's script fills in, so a plain fetch of the
page has none of it) and COVER's press release; the modes and the beginner assist are Game*Spark's
hands-on of 27 November, since no official page lists them. No datamine or wiki of the game was
found. The official pages still list no rule set, so the rules are standard riichi as Mahjong
Soul plays them, and the page says so. Nothing in it reads data or the clock.

**Fate/Grand Order** (`#/fgo`, 470 Servants, 52 of them JP only).
`scripts/build-fgo-index.mjs` reads Atlas Academy's two "basic" exports, NA's and JP's with
English names (about half a megabyte each; the full exports are tens of megabytes, which is
not for a build to download), and joins them as the Arknights index joins Global and CN: a
Servant only JP has is kept and flagged `jpOnly`. A row is playable when its `type` is
`normal` or `heroine` (Mash alone); the rest are the enemy-only entries the game still
numbers. An entry is id, collection number, name (the true name, with the first as `alias`
for the eight who are summoned under another), rarity, class, attribute, alignment, and
`art`, the figure the game stands in a party slot (`NarrowFigure/<id>/<id>@0.png`,
148x375), baked as the 148x296 of it a card shows. The order is the collection number's.

**The roster is a summoning circle with the game's own frames** (`draw` in `views/fgo.ts`,
`_fgo.scss`), the owner's pick of 22 October 2026: of the directions on the canvas, the
circle of one with the Saint Graph cards of another. On the left, sticky while the list
scrolls, the circle: every Servant at its centre (a button, the one that shows every class),
the seven knight classes on its inner ring and the eight Extra classes round the outside
(Shielder, Ruler, Avenger, Alter Ego, Moon Cancer, Foreigner, Pretender, Beast; the game's
three Beast classes are the one Beast here), each with how many the search and the filters
leave, and dimmed at none. It is drawn in percent of its width and set in container units,
so it is the same drawing at any size. On the right, the class picked, or every class in
the circle's order under a heading each. **A Servant is a Saint Graph** (2 December 2026,
the owner's pick of three directions after an impeccable critique: the old card was a 3px
gradient border with "SABER" over every card of the Saber section and the name floating
under it): one object in the metal of its rarity as the game's own (bronze for one and two
stars, silver for three, gold for four and five), 5px thick with its corners cut at 45° (a
`clip-path`, `fg-chamfer` in `_fgo.scss`), round a dark well holding the figure, its stars
on a metal rule with a diamond, and a plate inside the frame with `No. 002` (and "JP"), the
name, and a bracketed variant ("Alter") or the name they are first summoned under on a line
of its own; a row's cards are as tall as its tallest. **The game's class badge**, in the
card's metal, sits over the top left corner: Atlas Academy's `ClassIcons/class<1|2|3>_<id>.png`
(bronze, silver, gold), 80px diamonds baked once by hand to lossless WebP in
`icons/fgo/<class>-<metal>.webp` (45 files, 284 KB, tracked; the owner approved the download
on 2 December 2026; Beast's is class 33, for all three Beasts). A five-star's well is lit
along its inner edge and from above.
The search looks in the name, that first name and the number; the filters are rarity,
attribute, alignment and server; the order switch is Number, Rarity or Name, on the line of
the list's first heading on a desktop. The circle is no taller than the window has room
for under the topbar (720px cut its foot off), its buttons and type grow on a circle a
phone's width, its dashed ring turns once in two minutes where the system allows motion,
and a pick on a phone, where the list is under the circle, scrolls the list's head into
view. The class
picked is kept across visits until another game is shown, and **a new search or filter pick
drops it** (3 December 2026, after a critique of the page: with Ruler picked, a search for
"altria" showed one Altria of eleven). **A search that leaves nobody keeps the circle**, every
class at 0, and says so in the list's place with a "Clear search and filters" button, which
presses the topbar's own clear buttons; `card.ts` hands such a search to the page only for a
roster that sets `drawsEmpty`, which FGO alone does. On a phone no class name is under 10px
and every class button answers a press 44px tall, and the circle is 96% of its column so that
the outer ring keeps off the screen's edge. The The
world is Chaldea's navy and gold, Cinzel for what is engraved and EB Garamond for the rest
(self-hosted, approved with Endfield's). The art sits 18% of its overhang down, which puts
the two cut corners at the figure's top out of sight; the bake cuts at the same 18% (`LIFT`
in the script), and the two have to agree. Not built: the class icons on the circle's
buttons (the files are in `icons/fgo/`), a dossier. Atlas Academy's data is ODC-BY 1.0
and asks for credit, which the README and the footer (below) give.

Not built for any of the three: glyphs; a release order for hololive Dreams or FGO (Path
to Nowhere has its own, from a record kept by hand). Not built for hololive Dreams: units, a gacha's rates and the cards it has besides its featured ones, stories, the launch banner. Not built for FGO: a dossier.

### The Talent section (`views/talent.ts`, `render/talent-html.ts`)

Built 8 December 2026, the owner's picks of `PLAN-talent-section.md` (research, mocks and the
decisions). Under the Hololive tile, beside hololive Dreams and Holojang: every **active**
hololive talent (70: the game's 54, the 13 of `holodori-outside.mjs`, and holoAN's 3 announcers)
and the calendar of their days; since 21 December 2026 also mekPark's 6 trainees, the 2 affiliates
and the 12 who left. Its section links are the calendar icon (`#nav-calendar`, which
was hololive Dreams') and Talent; the sister pill is hidden on its pages. hololive Dreams kept
its own 54 as **Member** (`#/holodori/holomems`) until 13 December 2026, when the owner had it
retired for this section: the address lands on the line-up (the router, and Astro's `redirects`),
the Profile tab of a holomem's cards links to her own Talent page, and hololive Dreams' pages lead with the crown,
Songs, Holomem and Gacha Banner (`operatorsLink` hidden there in `showShell`). Its view
(`views/holodori.ts`, the sheet of her two cards, the next-birthday loop and the spotlight) and
its styles were deleted; git has them.

- **The line-up** (`#/hololive/talent`, `talentLineupHtml`): a stage to each group, in the
  official site's order, flowing on beside the last where there is room; every talent standing
  whole in her debut outfit on a sun-yellow floor, her short name on a sticker in her colour
  (two lines where it is wider than her slot), and a sun tag when her birthday is within 30
  days. No outfit counts, on either page (9 December 2026, the owner's ask), and no total under the
  title or count on a group's tab (21 December 2026, the owner's ask). Each talent's slot is as wide as
  her figure (`--r`, its width over its height; never narrower than her name), with a gap between two:
  it was a fixed 128px, narrower than most figures, so neighbours ran into each other. Search (name, Japanese name, short name) and Status,
  Branch and Generation filters, `card.ts`'s `draw`. A stage wider than a phone scrolls sideways.
  **Under the active talent, four parts** (21 December 2026, the owner's "get the past graduated
  members too, then showcase holoAN and UNIT B"), each a title, a line on who they are and its
  stages on a floor of its own: **holoAN** (the announcers; a broadcast studio, its tab
  "Announcers"), **mekPark** (COVER's trainee project, UNIT B with "Pre-Debut" on its tab and
  ACHRORA; a practice room, wood floor and mirror panels), **Affiliates** (Amelia and Chloe, who
  graduated and stay on as affiliates, a tag "since Sep 2024") and **Graduated** (a stage to the
  year she left, newest first, a tag with the day, "Left" before it for the two let go), the last
  two at dusk. `getTalents()` is still the active 70, which the Hololive page and hololive Dreams
  count; `getAllTalents()` is everyone, which the line-up and the wardrobe pages read.
- **The wardrobe** (`#/hololive/talent/<slug>`, `talentPageHtml`, drawn at build time):
  her face, group and branch, name and Japanese name, birthday, debut and fans,
  her official catchphrase, then every outfit side by side at one height with the picked one
  large in front (no wider than 90% of the rack); a press on an outfit, the two arrows or the
  arrow keys step through them (`talent-wardrobe.ts`, which carries no data so the page ships
  only it), with its name and "3 of 6" under it. The outfits are a radio group (one Tab stop,
  the arrow keys move the focus with the pick), and the picked one is scrolled to the row's
  middle once it has grown, so that on a phone it is never off the screen. An outfit with no
  name is called by its place ("Outfit 3"), not its file's number. Previous and Next are the
  card page's pills (`hm-step`), with her group over the name. Links out to her official profile, YouTube and X, and her hololive Dreams
  page where the game has her. A talent the roster lacks (holoAN) has no birthday or debut,
  and her first outfit stands in for a face.

`scripts/build-talent-index.mjs` reads the official site
(`hololive.hololivepro.com/en/talents/`): the list page for everyone it names (a name with a
bracket is not active: "[Alum]" is kept as graduated and "[Affiliate]" as an affiliate, with the
dates `scripts/lib/talent-past.mjs` records by hand from hololive.wiki's infoboxes; "[Retirement]",
two of the staff, is left out), then each talent's page, four at a
time, for her outfits (`<Name>_pr-img_NN.webp`, 2000x2000 on transparency, in the switcher's
order, not the numbers' order), catchphrase, YouTube and X. The address of each file is read
from the page every build, since a replaced file moves to a new upload month. Each outfit is
baked once with `bakeImages`, trimmed to the figure and 1024px tall, WebP q82 (471 files, 39 MB;
the owner approved the download, ~98 MB). A talent is joined to `characters.json` and
`holodori-outside.mjs` by her name, folded to letters and digits, which gives her birthday,
debut, group, colours and face; holoAN and everyone who left take their group from the page's
breadcrumb (`GROUPS`, the site's group slugs as the game writes them; Council and Project: HOPE are
Promise). That breadcrumb's link has its `class` before its `href` since about December 2026, which
the first pattern did not allow for, and holoAN came out with no group, an unnamed stage at the
line-up's foot, until 21 December 2026. **`talent-past.mjs` also adds who the official site does not
list**: Mano Aloe, Uruha Rushia and Yozora Mel (the last two let go, `how: 'terminated'`), each with
her debut outfit from the wiki's "Full Illustration 01" (its "Portrait 01" is a bust); Mel's every
file is on a white ground, which the build cuts away from the edges and from seed points between her
legs (`keyWhite`); and **mekPark's six trainees**, UNIT B and ACHRORA, with mekpark.com's picture of
each (`talent_img_unit_<a|b>_<n>.webp`, n in the order the page names them; checked against the
Japanese fan wiki's table of them), their birthdays and colours. The owner approved both downloads
on 21 December 2026. A new graduate is a line in `LEFT` (the build warns of one it lacks).
**The official site names no outfit**: the names are hololive.wiki's "Full Illustration" captions,
matched to the official files by eye on a contact sheet (its numbers are not the official
ones) and recorded in `scripts/lib/talent-outfit-names.mjs`; 01 is "Main", and an outfit with no
line is called by its place in the wardrobe ("Outfit 3"). The wiki has real names mostly for EN and
New Year outfits. **Two outfits are the wiki's own files** (`WIKI_OUTFITS` in the same file; 9
December 2026, the owner's approval): Sora's and Okayu's official pages show only their current
outfit, and the wiki keeps their old ones. Checked against every official page that day (a HEAD
probe of every upload month from 2019 for the numbers missing from Sora's, Okayu's and Baelz's
pages found nothing). Only a picture on transparency is taken: Sora's idol outfit (04-1) and
Okayu's sailor outfit (04). Left out: the wiki's two on a white ground (Sora's 05, Okayu's New
Year 02) and Okayu's 01, an older drawing of the outfit the site has. They stand after the
official ones (`wiki: true` on the outfit), and the wardrobe's credit line names the wiki for them.
None of it is load-bearing: with the site unreachable the last `talents.json` is kept, or an
empty one written.

The calendar moved here from hololive Dreams (`#/hololive/calendar`); its old address is a second
Astro page of the same view (`site/src/pages/holodori/calendar.astro`), so links to it still land.
The Hololive page's Talent card stands talents picked at random, each in one of her outfits (`hololive-hub.ts`).

Not built: the official background art (`bg_`), the swatch thumbnails, the wiki's outfits on a
white ground (but Mel's one), the holoAN's birthdays (none is published), the graduates' colours,
and the two staff the official site lists as "[Retirement]" (Harusaki Nodoka, Friend A).

## The Astro site (`site/`)

The web target is being moved onto Astro in phases (`PLAN-astro-hybrid.md`; the extension is
not part of it and stays webpack). Phase 1 (24 October 2026) is in: one page, `/holodori/`, and
the SPA is untouched but for `shell.ts`, split out of `index.ts`. `npm run build:site` writes
`dist/astro`; `npm run dev:site` serves it at `http://localhost:4321/dossier/`.

- **`Shell.astro` reads `src/web/index.html`**, split at `<main id="view">`, and does not copy
  it, so the sidebar and topbar are one source for both targets until Phase 8. Run the build
  from `site/` (`npm run build -w site` does): the layout reads `../src/web/index.html`.
- **A page is a client mount** for now: `onPage(view, mount…)` in the page's own script (see
  "Navigation" below), so it is the SPA's view and matches it to the pixel. Rendering at build
  time is Phases 2 and 3.
- **`<base href="/dossier/">`** is in every page (D6 in the plan, deviated from for now):
  the views and the baked JSON write addresses beside `index.html` (`icons/…`), which one folder
  down would miss, and it sends a `#/…` link to the SPA at the root. `site/src/ported-routes.json`
  maps the hash routes Astro serves to their paths; the shell's links to those are rewritten, and
  `shots capture --astro` shoots them.
- **The stylesheet is emitted at the site's root** (`site/astro.config.mjs`), because a custom
  property with a relative `url()` (`--logo: url(icons/games/…)`) is read against the stylesheet,
  not the page. From `_astro/` it would 404.
- `site/integrations/assets.mjs` copies the files webpack's CopyPlugin copies (it reads that
  list from `webpack.web.js`) into the build, and serves them under `astro dev`.
- `site/integrations/preload.mjs` writes a `<link rel="modulepreload">` into each page's head
  after the build for every chunk its scripts import (1 November 2026): the imports run 3 to 4
  levels deep, and without them a phone fetched each level one round trip after the last.
  Only on the pages a view fills in the browser (and the calendar), after the stylesheet: on a
  page drawn at build time the chunks took bandwidth from the stylesheet and delayed its paint.

**What the Astro site serves** (Phase 3, 24 October 2026; `npm run build:site` writes 449 pages):
hololive Dreams' front page, gachas, a page per card (222), the three Events
tabs, a page per Endfield operator (34) and per Path to Nowhere Sinner (160). The first group are
drawn at build time from the renderers (`<Fragment set:html>`) and a script of a few hundred bytes
starts the shell, calls `freshen()` and wires what a click needs (`backsInPage` for a jacket's
back, the chorus player). `DOSSIER_NOW` (an ISO time) pins the build's clock, which is how a page
is compared with the SPA's screenshots. A page that needs an id reads it from `#view`'s
`data-id` (the layout's `data` prop). Three kinds are not plain static pages: the **Events**
list and Headhunting pages count down every second and draw themselves again, by the SPA's own
view, once a card has changed section since the build (`data-built`); the **calendar** and the
**Path to Nowhere dossier** are the SPA's views mounted over a shell; the **card page** carries
its payload in a `<script type="application/json" id="card-data">` and the SPA's handlers adopt
it (`mountHolodoriCard(view, id, payload)`). `site/src/ported-routes.json` lists the routes
(a key ending in `/` stands for every route under it, but for `#/`), and `shots capture --astro`
shoots them.

**The rosters** (Phase 4, 25 October 2026; 456 pages): the Arknights grid at the root, then
`endfield/`, `ptn/`, `holodori/songs/`, `holodori/members/` and `fgo/`, each
the shell and its view's `mount*` called unchanged; their search, filters, look and order reset
on each load until Phase 6. **The root is where every `#/…` link lands** through `<base>`, so its
page sends the route on to its page (`site/src/lib/ported.ts`, `location.replace`), on load and
on a change of hash (a grid card is a `#/op/…` link on that same page); an address no page has
is the grid. A module two pages share goes into a chunk of its own, whole as far as any page uses
it, so adding a page can make another heavier: measure the others too (`PLAN-astro-hybrid.md`,
Phase 4).

**The Arknights dossier** (Phase 5, 25 October 2026; 919 pages, every route the SPA has):
`site/src/pages/op/[id].astro`, a shell per operator (463) whose script calls `mountDetail` with
`#view`'s `data-id`; the payload is fetched as in the SPA.

**Navigation** (Phase 6, 25 October 2026) is Astro's `<ClientRouter />` (in `Shell.astro`, with
no fade): a link swaps the page without a reload, so module state (filters, a card's level and
bloom) lives for the visit. The sidebar, scrim, topbar and SVG filters persist across the swap
(`data-astro-transition-persist`, put on them in `Shell.astro`), as the SPA keeps its shell.
**A page's script runs once**, the first time its page is shown, so every page mounts through
`onPage(view, mount)` in `site/src/lib/page.ts`, which runs `mount` on each `astro:page-load`
whose body has that `data-view`; a new page uses it too. `page.ts` also starts the shell once,
gives every `#/…` link a view draws its page's path as soon as it is in the page (a
`MutationObserver`; `Shell.astro` does the same at build time for the pages drawn then, with
`portedLinks`), so that hover prefetch fetches the right page (1 November 2026; until then a link
was changed only when pressed, and prefetch fetched the grid), and carries the tooltip and the
drawer's body class into the next page. What the SPA undoes on `hashchange` (sound, the clip
player, the art viewer, the tooltip) also listens to `astro:before-swap`; a timer of a page's
own stops once its `#view` is not connected.

**Deployed at `/dossier/`** (Phase 7, 3 November 2026, the owner's choice after a trial at
`/dossier/next/` from 25 October): `deploy-pages.yml` runs `build:index`, then `tsc` (the repo
and `site/`), the site's build and `node scripts/site-check.mjs dist/astro /dossier` (a page per
route, every address in the HTML a file of the build, each page's first-load JS inside its
view's budget), and publishes `dist/astro`. A failed check fails the deploy, and the last one
stays live. `/dossier/next/` is no longer published. The SPA (`build:web`, `dist/web`) is still
built locally, for `npm run design` and as the baseline of `shots`, until Phase 8 removes it.
An old SPA address (`/dossier/#/op/…`) lands on its page through the root's redirect.
`DOSSIER_BASE` still moves the build; in Git Bash, set `MSYS_NO_PATHCONV=1` before passing a
base like `/dossier/next`, or it is rewritten into a Windows path.

**The pure render layer** (`src/web/render/`, Phase 2, 24 October 2026) is what lets a page be
drawn at build time. A renderer is a module `<name>-html.ts` that returns the page's markup
and does nothing else: no `document`, `window`, `localStorage` or `navigator`, not even at
import, and it imports only modules that are as clean (`format.ts`, the `*-index.ts` data
stores, other renderers), never a view, `card.ts`, `tooltip.ts` or the audio, clip, flip,
voice or reveal modules. A view (`views/<name>.ts`) calls it and keeps everything else: module
state, events, timers, fetches. Three rules:
- **The clock is an argument.** A renderer takes `now` (ms) and does not read the clock itself.
- **What the reader's clock decides is marked.** A countdown, a date in the reader's time zone
  or a birthday's "in N days" is wrapped in an element with a `data-*` attribute carrying what
  it is worked out from (`data-when`, `data-gacha-from`, `data-bday`, `data-ev-start`…), and
  `freshen()` in `fresh.ts` sets it again in the browser. What it cannot do is move a thing
  between sections (a banner that has ended stays under "Running now" until the next build),
  so a page is as stale as the last deploy, a day at most. The formatters `fresh.ts` imports
  live in modules with no data of their own (`clock-text.ts`, `holodori-dates.ts`,
  `events-clock.ts`), or the data would ship on every page.
- **A page that needs something of the song or card for a click carries it.** A chorus disc
  has `data-title`, `-mv`, `-chorus` and `-estimated`, and a jacket's back is a
  `<template data-back-of>` (`songBackTemplatesHtml`), so the page does not hold `songs.json`.

`npm run render-check` runs every module in `render/` in plain Node, where there is no window
or document, twice from a fixed clock; one that touches a global, draws two ways or has no
entry in the script's `CHECKS` fails. A new renderer adds its entry there.

## Where the pictures and media live

Decided 9 November 2026, after the owner asked whether the backups' assets should just go in
the repo, "so we can use them", and for names that say what each is. They have asked before,
so the answer is written down.

**Six backups** (GitHub releases of this repo, one tar each):

| Name | Is | Made | Read by |
|---|---|---|---|
| `dossier-img-backup` (`dossier-img.tar`, ~112 MB) | Dossier's own images: what the build fetches, re-encodes to WebP and serves from this site | Every deploy, by the workflow | The deploy, when its cache is gone |
| `source-art-backup` (`source-art.tar`, ~1 GB) | Art the pages load from *other* hosts at runtime: Arknights, Path to Nowhere, hololive Dreams' key art | Monthly, `scripts/backup-art.mjs` | Nothing |
| `media-backup` (`holodori-media.tar`, ~620 MB) | Audio and video the pages load from another host: hololive Dreams' voice lines, animations, signatures, full card art (the one game with any) | Monthly, `scripts/backup-holodori-media.mjs` | Nothing |
| `arknights-video-backup` (`arknights-video.tar`, ~605 MiB) | Video the Arknights pages play from arknights.wiki.gg: battle sprites, animated illustrations | Monthly, `scripts/backup-wiki-videos.mjs` | Nothing |
| `ptn-video-backup` (`ptn-video.tar`, ~1,449 MiB) | Video the Path to Nowhere pages play from pathtonowhere.wiki.gg: the animated outfits' reactions, MP4 and WebM | Monthly, the same script | Nothing |
| `ptn-gif-backup` (`ptn-gif.tar`, ~394 MiB) | The same wiki's animated wallpapers (GIF), which no page plays | Once, 24 November 2026; no script updates it | Nothing |

**The four monthly ones run on GitHub** (`backup-sources.yml`, 05:00 UTC on the 1st, a job to a
script; `gh workflow run backup-sources.yml` runs it at any time) from the last deploy's cached
data, which says what the pages use. A run fails if a release's tar will not download (it would
otherwise replace the backup with only what the sources still have), if a tar reaches 2 GiB, or
if a file fails with anything but a 404, and the old tar is deleted only once the new one is up.

The wiki videos are three releases, not one, since a release file may be no larger than 2 GiB
and the three sets came to about 2.4 GiB on 24 November 2026. The reactions grow with every
animated outfit, so `ptn-video-backup` is the one to split again when it nears 2 GiB.

All six are **pre-releases**, so the repository's "Latest release" is never a backup's tar (the
scripts and the workflow create them so, and a backup's run rewrites the release's notes with
the date, the file count and the size). The tags are the names above; `gh release edit --tag`
renames one without moving its file.

First by-hand runs under the new names, 9 November 2026: the art took 118 new files (5,579 in
all, 992 MB) and **22 of them 404 on the Arknight-Images mirror** (12 outfit avatars with odd
names, such as `char_298_susuro_1sus`, and 10 `uniequip_002_*` module icons), which the mirror
has never had, so the pages already hide them on error; the media took 2,408 (4,328 in all,
624 MB), none failing.

The last five are **insurance, not a fallback**: no page falls back to them, so if a source died
its images would break until someone re-hosted the files and changed the addresses. Endfield and
Fate/Grand Order have nothing in them: the build bakes their art into dossier-img.

**Why the assets are not in the repo, and could not be served from this site:**
- They are about 1.7 GB (112 MB, 992 MB and 624 MB on 9 November 2026). GitHub recommends a repository stay near 1 GB (this one is ~6 MB), and
  git keeps every version of every binary for good, so re-baked images would swell the history.
- Serving them is the point, and a GitHub Pages site may be no larger than **1 GB** in all (the
  site is ~150 to 200 MB by estimate, with 91 MB gzipped as the deploy artifact on 7 November
  2026), so 1.6 GB more does not fit. Pages' other limits are not near: 100 GB/month soft
  bandwidth, a 10 minute deploy timeout (ours takes ~3 minutes); builds from a workflow are
  exempt from the 10 an hour soft limit.
- Git LFS does not help: it has its own storage and bandwidth quota (10 GiB each on a free
  account), and Pages cannot serve LFS files from the repo anyway.

**What was measured on 9 November 2026** (for when serving them comes up again): hololive Dreams'
media is ~437 MB by sampling the CDN for the cards' files alone: animations 228 MB (88 files,
2.6 MB each), the cards' voice lines 132 MB (87 KB each), full-size art 57 MB, signatures 20 MB.
The backup run the same day found 4,328 files and **624 MB**, since the sample did not count
the holomems' own voice lines (the local data then had none). The art (1,955 pieces in the local
payloads, ~0.5 MB each) re-encoded through wsrv.nl, 8 Arknights and 8 Path to Nowhere images:

| Width / quality | Share of today's size |
|---|---|
| 2048 / 82 (today) | 100% |
| 1536 / 75 | 59 to 60% (~580 MB) |
| 1024 / 75 | 35 to 37% (~350 MB) |
| 1024 / 65 | 33 to 35%, barely better |

So art at 1024 plus the media (~970 MB) would fill the one Pages site, and anything softer on the
art viewer's 2048 costs quality. **Serving them from more Pages sites** (a repo per set, 1 GB
each, deployed from the release tars so that no file is in git; Pages answers with
`access-control-allow-origin: *` and range requests) would fit, and is set aside as a grey
area. The hosts looked at are compared in `PLAN-asset-hosting.md`: Cloudflare R2 (10 GB free,
free egress), Cloudflare Pages, Backblaze B2, and the release assets themselves (no stated size
or bandwidth limit, 2 GiB a file, 1,000 files a release, so the media's ~4,300 files would need
several releases).

**Decision (9 November 2026, the owner): the backups continue, and hosting the assets
ourselves is now a plan, not a no.** The first answer that day was to set it aside (object
storage sounded expensive, and a token beside a public repo sounded dangerous); after the
research the owner asked to plan the move to object storage. **`PLAN-asset-hosting.md`** has
it: yes, it works from github.io (the site already loads from four other hosts and sets no
content-security policy); the hosts compared (Cloudflare R2 with a custom domain, R2's
`r2.dev` address, Cloudflare Pages, Backblaze B2, release assets); why the public repo is no
obstacle (the upload is run by hand like the backups, so the token never leaves the owner's
machine); and the phases. Nothing is built until the owner picks a host. Stacked GitHub Pages
sites stay set aside: a grey area against GitHub's limits. The numbers above are for that day.

## Testing

No test suite. Verification is `npx tsc --noEmit` plus both webpack builds, then manual
checks: load `dist/ext/` in Firefox/Chrome and open the toolbar popup, and open
`dist/web/index.html` for the SPA. Both grids should render with no data requests. After a
style change, run `npm run design` and check `design/components/*.html`.

**`scripts/shots.mjs`** (24 October 2026, Phase 0 of `PLAN-astro-hybrid.md`) is the nearest
thing to a test. `capture` serves a built `dist/web` over http, opens 21 pages (one per view
and a dossier or two per game) at 1400, 800 and 390 px in the Chrome or Edge on the machine
(`puppeteer-core`; `CHROME_PATH` names one), and writes PNGs: about 100 s for the 63. It holds
everything still so that two shots of one build match (the clock at 23 October 2026 noon,
`Math.random` seeded, animations at their last frame, lazy images loaded, every other host
refused), one page at a time (three tabs at once starved the background ones into timeouts).
It is also the smoke run, and exits 1 on an exception, a console error or a file of the
site's own that 404s. With `--astro` it shoots the Astro build (`dist/astro`) at the routes in
`site/src/ported-routes.json`, under the same names, so a page there can be compared with the
SPA's. `compare` takes two sets and passes a page that differs by up to 0.01%
of its pixels. Sets live in `.shots/` (git-ignored): shoot `master` as the baseline, change
something, shoot again, compare. It is not a test of behaviour: nothing is clicked.

Visual changes are reviewed by the author personally — say what you changed and where to
look, don't just assert it works.

## Branches and commits

The owner's convention (17 December 2026), from their own git rules with the ticket and their name
left off for this personal repository:

- **Branches**: `<prefix>/<short-description>-<ddmmyy>`, all lowercase. The prefix is `feature`,
  `fix` or `enhancement`; the description is at most three dash-separated words; the date is the
  day the branch is made, day first (`fix/hololive-nav-171226`). Branch from `origin/master`.
- **Commits**: Conventional Commits with a scope, `type(scope): imperative summary`: the type is
  `feat`, `fix`, `refactor`, `perf`, `docs` or `chore`; the scope is the area, lowercase
  (`hololive`, `shell`, `landing`, `readme`); the summary imperative, lowercase, no full stop,
  about 72 characters at most. Split a change into commits by story, each one building on its own,
  and never fold an unrelated reflow into one.
- A commit or a pull request is made only when the owner asks (`pr`).

## Browser Compatibility

- **Firefox** 109+ (MV3), **Chrome** 88+, **Edge** (MV3 compatible)
