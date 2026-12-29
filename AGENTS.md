# Project notes for AI agents

(This file is also exposed as `CLAUDE.md` via a symlink so Claude Code loads it.)

## Reference docs

Deeper format/architecture references live in [`doc/`](./doc/). Consult them before designing changes in the same area:

- [Architecture & code-layout reference](./doc/architecture.md) — the feature-folder convention, the Redux store wiring (`rootReducer.ts` / `processors.ts`), the **processor middleware** that owns all side effects, state persistence + rehydration, URL-hash sync, the global vs. per-feature i18n split, path aliases, and the layer/tool registries. **Read this before adding a feature, a side effect, persisted state, or a new menu/tool/modal — it saves re-reading the tree.**
- [Translation style](./doc/translations.md) — how each language addresses the user: formal everywhere it distinguishes (vykanie, `Sie`, `vous`, `Lei`, önözés, vikanje), neutral Polish, neutral wording preferred, and the exceptions for button labels and search keywords. **Read this before writing or translating any UI string.**
- [Drawing feature export/import format mapping](./doc/drawing-export-mapping.md) — GPX/GeoJSON write+read for drawing points/lines/polygons, the `fm:*` lossless-shadow design, and the curated Garmin/OsmAnd icon dictionaries. **Read this before changing anything in `src/features/export/` or in the drawing-conversion processors.**
- [Track data: import, elevation, colorize, export](./doc/elevation-and-colorizers.md) — the shared elevation-acquisition layer (`src/shared/elevation.ts`: `fetchElevations`/`enrichElevations`/`densifyAlong`), the shared colorizers (`src/shared/colorizers/`, `isAvailable`-gated per feature), the render-only densified geometry that's never exported, the per-consumer elevation policy (route auto-fill vs. track prompt vs. tracking keep-recorded), and KML/KMZ/TCX import + lossless GeoJSON↔GPX transfer. **Read this before touching elevation, colorize, the elevation chart, or track-file import/export across routePlanner/dataViewer/tracking/mapFeaturesExport.**
- [What a history entry shows](./doc/entry-content.md) — how `src/app/url/entryContent.ts` puts an entry's features back from link params, a snapshot, a `track-uid=`/`import-url=` download or a saved map: reads tagged with the entry that asked and joined when already in flight, the entry's own content over the map's, remote tracks imported and then dropped from the URL, and `entryLoading()` holding back every writer. **Read this before touching restore on reload or Back/Forward, `mapsRestoreProcessor`, or `trackStore.ts`.**
- [GPS recorder integration](./doc/gps-recorder.md) — how the PWA drives the standalone Android recorder APK over its `127.0.0.1` HTTP API: the Android-only availability gate, the loopback/Local-Network-Access connection rules, the wire contract (`protocol.ts` is the single place to change it), the start-via-`intent://` flow, how the three failure causes are told apart, and the `/track?since=` + SSE catch-up. **Read this before touching `src/features/gpsRecorder/` or anything that talks to the recorder.**
- [Panorama viewer](./doc/panorama.md) — the 360° terrain view: why the terrain service is addressed directly (it takes the bearer token, but bounds only what one request may cost — the client is what holds an account to its tier), why a render is only ever started by an explicit act and must abort the one in flight, the split between the store and `renderHolder`, the off-thread decode and the canvas the picture is panned on, the label layout, and how a second label source plugs in via the distance buffer. **Read this before touching `src/features/panorama/`.**
- [Viewshed overlay](./doc/viewshed.md) — the `v` layer over the terrain service's `POST /viewshed`: why it is a layer with a toolbar rather than a tool, the radius/scale pair the service validates together, what its alpha means, the render key that decides when Update appears, and the shared render queue. **Read this before touching `src/features/viewshed/`.**
- [Weather radar layer](./doc/weather-radar.md) — the animated `R` overlay over the two-feed `cache.bigware.sk` API: why every request must set its own `referrerPolicy` (the upstream authenticates by `Referer`, and the app is served `no-referrer`), the wire contract and per-feed zoom bands, the premium bands on the timeline and why locked frames stay on the track, the transient/persisted slice split, the polling processor's deliberate exceptions, and the per-frame tile-layer pool with its cross-fade and pan-drop rules. **Read this before touching `src/features/weatherRadar/` or the radar layer's tile source.**
- [Tile attribution](./doc/tile-attribution.md) — what the outdoor map credits, decided by the tiles rather than by the countries in view: the dataset codes and the two ways they arrive (`Server-Timing: attr` for a tile on screen, since an `<img>` yields no response; `X-Attribution` for anything holding one, such as the offline downloader), the two gates — `Timing-Allow-Origin` and `Access-Control-Expose-Headers` — and how either one missing looks exactly like a tile reporting nothing, the union over the tiles the map has drawn, `/licenses` as the authority for what a code means, what is credited when no codes arrive, and the rules that keep an offline map's stored union honest. **Read this before touching `src/shared/tileAttribution.ts`, `tileLicenses.ts`, `Attribution.tsx`, `exportCredits.ts`, or the code capture in `cacheTilesProcessor.ts`.**
- [WebMCP agent tools](./doc/webmcp.md) — the tools `src/features/webMcp/` registers on `document.modelContext` so a browser AI agent can drive the running app through the store: the API shape and its traps (it is `document`, not `navigator`; secure context; the `tools` permissions policy), the lazy registration from `index.tsx`, `defineTool`'s zod → JSON Schema wrapping, and `waitForState` for the two tools that must await a processor's answer. **Read this before adding or changing an agent tool.**
- [SEO bot-prerender architecture](./doc/seo-prerender.md) — how crawlers get static HTML snapshots while humans get the SPA: the `sitemap-generator/` (homepages, layer/tool hub pages, per-feature POI pages), the nginx `/__prerender` routing, and the `rspack` `index-<lang>` variants. **Read this before changing `sitemap-generator/`, the sitemap/robots wiring, or the bot routing in the nginx vhost.**
- [Self-hosted Photon geocoder](./doc/photon-geocoder.md) — the search backend on fm5 that replaces `nominatim.openstreetmap.org`: why the prebuilt `photon-db-*` tarballs are unusable (four languages only) and we import the JSONL dump ourselves, the `-languages` set and why widening it costs a re-import, the install layout, the systemd unit and nginx vhost (rate limit, 24 h cache, `gzip_types`), and the import/re-import runbook. **Read this before touching the geocoder host, re-importing a dump, or pointing search at Photon.**
- [MapLibre migration plan](./doc/maplibre-plan.md) — the MapLibre GL map (branch `maplibre`): GeoJSON selectors, the map controller seam, the traps (zoom off by one, one canvas, `beforeId`, vector styles as whole styles), how each map preference and each layer (colorized tracks, gallery, shading, premium, the tile protocol, attribution) is drawn, and the steps left before it ships. **Read this before touching anything that draws on the map, and tick its steps as they land.**
- [Map library](./doc/map-library.md) — every non-custom map is a library entry the user installs: the decisions (installed controls only what the UI offers, ids stable forever, library maps are not custom maps), the split registry (`src/shared/mapLibrary/mapIndex.tsx` + one body file per map in `defs/`, bundled vs lazily loaded bodies, the `mapLibrary` slice and which selector to read), open questions, next steps (library modal, coverage union, harvesting) and the catalog research (ELI, JOSM, QMS, licences). **Read this before touching layer definitions, how they load, install state, or the library.**
- [Build & deploy gotchas](./doc/build-and-deploy.md) — the `DEPLOYMENT` env var (not `--mode`) selects the prod build, native CSS nesting must be downleveled via LightningCSS, JS built-ins are core-js-polyfilled per use, the nginx cache-header rules (entry HTML `no-store`, only hashed assets `immutable`), and the HTTP/3 packet-size cap on fm5 and fm6. **Read this before changing `rspack.config.ts`, the CSS pipeline, the nginx vhosts, or a server's network config.**
- [React Compiler](./doc/react-compiler.md) — the app is compiled with the React Compiler (`jsc.transform.reactCompiler` in `rspack.config.ts`): why ESLint exists here only for its diagnostics and parses with Babel rather than typescript-eslint, why the bail-out is per function (so manual memoization must stay wherever the compiler skips), the three ways it has actually broken this app (a render-time read of map/DOM/module state gets frozen, state that only forces a re-render stops working, a binding shadowing an intrinsic tag renames the tag), and `scripts/react-compiler-check.mjs`, which catches what reading the source cannot. **Read this before removing a `useMemo`/`useCallback`, adding `'use no memo'`, or debugging a component that renders stale values.**
- [Events UX plan](./doc/events-plan.md) — where the events feature (branch `events`, both repos) is heading and the steps to get there: an event is viewed in an event mode of its own, never loaded into the user's map; the read-only map rendering it rests on; participants, follows, discussion. **Read this before working on `src/features/events/`, and tick its steps as they land.**
- [Premium, credits and volunteer premium plan](./doc/premium-plan.md) — where premium and credits are heading (both repos): subscription for ongoing use vs. credits for bounded needs, the 30-day pass for credits, export vs. device cache under one rule, and premium earned by photos and OSM edits (granted via `premiumExpiration` or by moving the Polar renewal date), and direct QR bank payment beside Polar with the accountant's rules. **Read this before touching premium, credits, purchases, payments or the Polar webhook, and tick its steps as they land.**
- [UI conventions](./doc/ui-conventions.md) — what each react-bootstrap button `variant` means by role (`dark` = dismiss/close, `primary` = main CTA, `secondary` = default neutral action, `danger` = destructive, `outline-primary` = toggle, `warning` = upsell). **Read this before picking a `variant` for a new `<Button>`.**
- [User manual](./doc/manual.md) — the in-app manual's chapters (`src/manual/`, English fallback, `#show=manual/<chapter>`), how to write them (UI labels verbatim, formal address, no emoji), the `:FaIcon:` syntax and the rule to show the UI's own glyph, the screenshot script (`scripts/manual-screenshots.mjs`: 2× capture, 8 px map margin, manifest sizes, the 820 px full screen), and moving a document into the manual. **Read this before writing or changing a manual chapter or its screenshots.**
- [Manual backlog](./doc/manual-backlog.md) — user-visible changes the manual doesn't describe yet; Martin syncs the manual from it in batches. **Add an entry for every user-visible change (UI, labels, behavior, new or removed function) instead of editing `src/manual/` yourself**, unless asked to update the manual.
- [Feature-announcement log](./doc/announcement-log.md) — what has shipped and is worth posting about (with the commits that carry it), and what has already gone out on Facebook / Mastodon. **Update the backlog when a user-visible feature lands, and move a topic to Posted once it goes out.** Market-intro posts live in the roadmap's Outreach log instead.
- [Product reality & market position](./doc/product-and-market.md) — what Freemap actually is, written from the code rather than from marketing copy: exact coverage (46 countries; the 33 national high-res terrain datasets — per territory, so Germany counts as its 16 states — and the big markets without), the feature inventory, the business model (€15/yr, self-served ads shown to non-premium users, no user tracking), honest strengths and weaknesses (no mobile app, no community tour content), the competitor table with prices, and the positioning that follows. **Read this before writing any promotional copy or choosing a market**, and verify load-bearing claims against the code it cites.
- [Italy outreach working file](./doc/promotion-italy.md) — the live state of the Italian push: venue research (which communities already know Freemap and must never be "introduced" again vs. which are cold), the finished Italian post drafts, forum-account status and blockers, and a "start here" handoff list. **Read this before doing anything on Italy**; log posted outcomes to the roadmap's Outreach log.
- [Austria outreach working file](./doc/promotion-austria.md) — the German-language push: why Austria goes first (engagement and reusable copy — the terrain hook now covers all of Germany too), the gipfeltreffen.at warm channel and its three-year-old unanswered objection, the German post draft, and venue/registration state. **Read this before working on AT/DE/CH.**
- [Germany outreach working file](./doc/promotion-germany.md) — the German venues checked (outdoorseiten.net is the target, wanderforum.de is dead), what a failed DGM product intro on ODS teaches about leading with terrain precision, and the ODS post draft. **Read this, after the Austria file, before working on Germany.**
- [Foreign-growth promotion roadmap](./doc/promotion-roadmap.md) — data-driven plan (from Matomo country/language/referrer cuts) for growing usage and premium conversions outside Slovakia: which markets to target (Italy, Poland, Hungary, Austria, …), which UI languages to add next (Slovenian, then French), and the phased outreach steps. **Read this before working on foreign promotion, deciding the next UI localization, or interpreting the audience analytics.**

## Keeping `llms.txt` in sync

[`src/static/llms.txt`](./src/static/llms.txt) is a hand-maintained, user-facing description of the app for AI assistants. It is **not** generated, so it drifts unless updated deliberately. When a change touches user-visible behavior, update the matching part in the same change set:

- **Map layers** (`src/shared/mapLibrary/`: `mapIndex.tsx` and `defs/`) — the "Layer registry" tables in `llms-layers.md` (ids, zoom levels, premium-from-zoom, credits, shortcuts, countries, base/overlay). This is the most drift-prone area.
- **Agent tools** (`src/features/webMcp/tools/`) — the table in `llms-agent-tools.md`; it is also what the `get-app-guide` tool serves back.
- **Menu / tools / modals** (whichever `llms-*.md` covers the function) — added, removed, or renamed main-menu items, tools, toolbars, keyboard shortcuts, URL hash params (`#show=…`, `#tool=…`, `layers=…`), or login/export providers. Cross-check labels against `src/translations/en.messages.tsx`.

If a change makes it wrong but you can't fully fix it, say so explicitly rather than leaving it silently stale.

### How it is split

`llms.txt` itself holds only the summary, the deep-link reference and a listing that links the rest; the sections live in sibling `src/static/llms-*.md` files, served from the site root. The split exists because the whole text is ~165 KB — more than agents' fetch tools will read in one response — so no part may grow past roughly 30 KB.

- **The parts are fragments, not standalone documents** — each starts at `##` and continues the index's heading levels, so concatenating the index and the parts reproduces one document. Don't add an `# H1`.
- **A new part needs a row in the index listing** (`- [Title](/llms-<topic>.md): …`): `get-app-guide` finds the parts by matching those rows, and nginx serves `/llms-*.md` from a vhost block that fixes the content type (`etc/nginx/sites-available/www.freemap.{sk,eu}`).
- **Keep cross-references by section name**, and link the file where the target is in another part — "see below" is wrong across a file boundary.

## Keeping the app description in sync

Freemap is described as a map for everyone — everyday use, the outdoors, and GIS-like power tools — not as an outdoor map only. When a feature lands that is worth naming in a description (a new tool, layer type, data source or a big step in an existing one), update every description in the same change set, or say which ones you left:

- `doc/product-and-market.md` — the §3 inventory, and the §3a texts (short, paragraph, long), which are the source the others copy from
- `src/static/llms.txt` — the summary and Key facts
- `src/translations/<lang>-shared.ts` — the meta description, every UI language, at most 160 characters
- `rspack.config.ts` — `appDescription` (web manifest), every UI language
- `README.md` intro and the first sentence of `src/manual/getting-started.{en,sk}.md`
- `sitemap-generator/hubs.ts` — the feature's hub page, if it has or deserves one
- Outside the repo: the GitHub repo description (`gh repo edit --description`), the OSM wiki page [Freemap Slovakia](https://wiki.openstreetmap.org/wiki/Freemap_Slovakia), and the Mastodon and Facebook bios — prepare those three and let me confirm before saving

Write counts that only grow as floors ("over 700,000 photos"), so the text stays true.

## Tile and photo users

Who uses or asked to use our tiles, photos or API — what was agreed (free use, offline limits, credit, exemptions with end dates), how each identifies itself, and the Gmail thread — is kept in a private Google Sheet in Martin's Drive, "Freemap – používatelia dlaždíc a fotiek" (spreadsheet id `15N3oAS7NvRojlqsWNl8Ajac-VuIeFzOc3nidrk9cdm4`). It is private because it holds contacts. Check it before blocking or throttling a client, and add a row when a new user writes or turns up in the logs.

## Workflow

- **Do not commit until I explicitly approve.** Leave the working tree dirty at the end of a task and wait for "commit"/"looks good"/similar. This overrides any "commit when done" instinct.
- **When I tell you to commit, add yourself as co-author** via a `Co-Authored-By: Claude <noreply@anthropic.com>` trailer in the commit message.
- **Pushing to `main` publishes the site.** `.github/workflows/deploy.yml` builds, uploads sourcemaps to Sentry and rsyncs to fm6 on every push. So "deploy"/"publish" is `git push`, nothing more — don't run `pnpm deploy` as well, which would race a second deploy against the workflow. That script is the manual fallback for when the workflow can't run.
- **Run `npx biome check --write <changed files>` after every change set**, before reporting completion. The project uses Biome with import-order enforcement, so manually arranging imports is wasted effort. Pair with `npx tsc --noEmit -p .` for type safety.
- **After applying review fixes, always end by recommending whether to re-review, to `/simplify`, or to do neither** — and say why, rather than leaving me to ask. The fixes are themselves unreviewed code, so the question is real every time; answer it with a judgement, not a shrug. Lean towards another pass when a fix changed behaviour rather than adding a guard, when it touched a tuned or security-adjacent path, or when the last round already found real problems in that same area. Lean towards stopping when the fixes were small, local, and covered by types and tests. `/simplify` is a separate question about shape, not correctness: recommend it only when the change set left duplication or indirection worth removing, and say plainly when deliberate duplication is the project's own convention.
- **Don't add accessibility-only labels.** No `aria-label`, no screen-reader-only text: this is a map application, and its content can't be conveyed to a visually impaired user anyway, so such a label is dead weight nobody will ever read or maintain. If a control needs saying what it does, say it where it can be seen — the visible label, or a `LongPressTooltip`.
- **Keep comments brief. Default to one or two lines, hard cap three.** Say what isn't obvious from the code; don't restate the code, enumerate every related value, or explain the reasoning at essay length. A comment is a hint to whoever comes next — a new developer or a new agent session — not a record of how the decision was reached. Only exceed three lines where a future session would otherwise break the code: a non-obvious constraint, an ordering that matters, an API quirk being worked around — and then state the trap, not the story around it.
  - **Write the fact, not the argument for it.** One clause of justification is plenty. Don't restate the same point in a second sentence, don't reach for an illustrative aside ("out on a hill with the phone…", "sky, forest, an alert…"), and don't explain why the alternative would be worse unless someone is likely to try it.
  - Cut design rationale and UX reasoning. If it explains _why this is nice_ rather than _what will bite you_, it belongs in the commit message or in `doc/`, not in the source.
  - This applies to every comment form: `//`, JSDoc, JSX `{/* … */}` and CSS block comments.
  - **When a change touches an over-long comment, shorten it** rather than leaving it.
- **Comments describe current behavior, not history.** Write comments, JSDoc, and test names in the present tense about what the code does now. Don't narrate how it used to work or what a refactor changed (no "previously…", "no longer…", "used to live under…", "dropped from…"). Change history belongs in the commit/diff, not in the source. (A backlog/changelog entry like `TODO.md` may use past tense — it's an explicit record of work done.)

## Translations

For locale changes in `src/translations/`, edit the `*.template.tsx` files (e.g. `sk.template.tsx`, `de.template.tsx`), **not** the generated `*.messages.tsx` files.

- `en.messages.tsx` is the master — add new English strings there.
- **Also add the key's type to `src/translations/messagesInterface.ts`** — this is a hand-maintained (NOT generated) `Messages` type that `en.messages.tsx` and every generated `<lang>.messages.tsx` are typed against. Omitting it makes `tsc` fail on `en.messages.tsx` ("may only specify known properties") and on each generated locale ("missing properties").
- `<lang>.template.tsx` files use `DeepPartialWithRequiredObjects<Messages>`; missing keys fall back to English.
- **Address the user formally** in every language that distinguishes it (vykanie, `Sie`, `vous`, `Lei`, …), preferring neutral wording; the per-language rules are in [`doc/translations.md`](./doc/translations.md).
- The `<lang>.messages.tsx` files are generated by `pnpm sync-language-files` (runs as part of `pnpm start` and `pnpm build`) and will be overwritten. They are gitignored, so regeneration is invisible in `git status` but still required for `tsc` to pass.

### Finder keywords (`search.commands.keywords`)

The search box also finds the app's own functions and maps — the registry is [`src/shared/commandDefinitions.tsx`](./src/shared/commandDefinitions.tsx), the matcher `src/shared/fuzzyMatch.ts`. **A new tool, main-menu modal or map layer needs a row there and a keywords entry**, or it can be reached only through its menu.

`search.commands.keywords` maps a command id (`tool-<tool>`, `modal-<modal-id>`, `layer-<layer-type>`, `document-<key>`, `clear-map-features`) to a comma-separated list of **extra words the row is found by**. Notes for whoever translates them:

- **They are not translations of the English list** — they are what a speaker of that language would type to find the thing: the local everyday word, the English/technical term that language borrows (`tracking`, `embed`, `toposcope`), file formats, abbreviations.
- **The row's visible name is matched already**, and it lives elsewhere in the same locale file: `tools.*` for tools, `mainMenu.*` / `mapLayers.*` / `elevationChart.settings` for modals, `mapLayers.letters.*` for layers, the markdown front matter for documents. Look the label up before writing keywords — they should add what the label doesn't say, not repeat it. Retranslating a label means revisiting its keywords.
- **A query matches from a word start, or whole inside a word**, so an inflected label needs its base form as a keyword (`trasa` beside `Vyhľadávač trás`), and each synonym must be its own comma-separated item.
- A stale id is dead weight rather than an error — `tsc` won't catch it. Drop the entry when its command goes.

### Adding a new language

`translation-manager/scaffold-language.mjs <lang>` scaffolds every `<lang>.template.*` (all feature folders + the global `src/translations/` + the osm mapping) from the English masters: string leaves are dropped so `sync` emits them as `TODO translate` blocks with sibling-language hints, while non-string leaves (functions/JSX) are copied verbatim as English placeholders to translate by hand. Then wire the code up:

Source-language note: Slovak (native quality) and Czech are the best sibling hints, so Slavic targets (e.g. `sl`) translate fast and review easily. Distant targets have no close sibling in the set — French's nearest is Italian (Romance but not close, and only partly human-translated) — so they're a heavier from-scratch pass and warrant closer review.

- **`src/shared/langUtils.ts`** — add the code to the `languages` tuple (drives the `Language` type, so most `Record<Language, …>` sites become `tsc` errors until updated — those are the safe ones).
- **`src/features/mainMenu/components/LanguageSubmenu.tsx`** — add the endonym to `languageNames`, and a `flagCountries` entry ONLY if the flag's country code differs from the language code (e.g. `sl` → `si`; `fr` → 🇫🇷 matches, so no entry).
- **`translation-manager/templates.json`** — add the code to `langs` so `sync` generates its files.
- **`src/translations/<lang>-shared.ts`** — hand-written SEO title/description (NOT sync-managed). The title writes the portal name as the `{site}` placeholder — the serving domain expands it, so never spell out Freemap Slovakia / Freemap Europe here.
- **`rspack.config.ts`** — an `entryDocs` row: the bootstrap error/no-JS/loading copy plus the web manifest's `appDescription` and shortcut labels. Without it the language gets no `index-<site>-<lang>.html` and no `manifest-<site>-<lang>.webmanifest`, and silently falls back to the domain's default — `sl` and `fr` sat like that unnoticed. This config is not covered by `tsconfig.json`, so `tsc` will NOT catch it; a build-time guard against `translation-manager/templates.json` does. (nginx needs nothing — `etc/nginx/conf.d/ui-language.conf` matches any two-letter tag and lets missing files fall back.)
- **`pnpm gen-osm-tag-labels`** — writes `src/osm/tagLabels/<lang>.json` for every `templates.json` language (needs iD to have that locale). Without it the readable-tags import fails and that language's tags stay raw.
- **`src/osm/osmTagToNameMapping-<lang>.template.ts`** — the `colorNames` export is NOT sync-managed; translate it by hand.
- **Hardcoded language allowlists** — plain `string[]` gates that `tsc` will NOT catch, so grep for them. Known one: `getOsmMapping` in `src/osm/osmNameResolver.ts` (`['sk','cs','it','hu','de','pl',…]`) — omitting the new code silently leaves all OSM POI names in English even though the mapping file exists. Also `src/routers/gallery/postPictureCommentHandler.ts` in the **freemap-v3-api** repo has a `Lang` union + `acceptsLanguages([...])` list; the other API email handlers key off `Object.keys(translations)` and need only a new `translations` entry. And the API's `HOME_NAMES` in `src/places.ts` — what a home location turned into a place is named; a missing language gets "Home".

## Matomo events

**A new user-visible function needs a `trackMatomo(['trackEvent', <Category>, <action>, <name?>])` call** where the user acts (choosing a mode, showing something, starting an export) — not for what is only displayed. Reuse the feature's existing category (`grep -rn trackMatomo src`). Automatic outlink tracking counts only http(s) links, so an `intent:`/`geo:` link or a dispatched action needs its own event. Track a toggle on enabling, not on every state the UI restores.

## Settings slices

Persisted **user preferences** (default styles, colorize modes, legend toggles, filter prefs) belong in a dedicated `*Settings` slice — e.g. `drawingSettings`, `objectsSettings`, `searchSettings`, `trackViewerSettings` — **not** in the feature's transient slice.

A transient feature slice resets on `clearMapFeatures` (and its own `*Delete`/`*Clear` actions). A persisted pref kept there gets clobbered by that reset, and `statePersistingMiddleware` then writes the default back to localStorage — silently losing the user's choice. Preserving it with a per-handler `{ ...initialState, pref: state.pref }` spread is the fragile pattern this avoids (easy to forget when a new reset path is added); a dedicated settings slice is never reset, so it needs no preservation.

To add one: create `model/settingsReducer.ts` in the feature folder, register it in `rootReducer.ts`, and add a `PERSIST` entry in `persistence.ts`. Shared style helpers live in `src/features/drawing/`: `makeDrawingStyle` (default `DrawingStyle` factory) and `useDrawingStyleEditor` (the color/width/dash/cap/join/marker editor hook). Some prefs still live in transient slices and should migrate — see `TODO.md`.

## Modern JS

Write current JS: prefer the newest built-in that fits — `toSorted`/`toSpliced`/`with`/`toReversed` over copy-then-mutate, `at(-1)`, `findLast`, `Object.hasOwn`, `replaceAll`, `structuredClone`, `Object.groupBy`, Set methods (`union`, `intersection`, …), `Promise.withResolvers`, iterator helpers. Don't hand-roll a fallback for older browsers: the build injects a core-js polyfill for each one used in `src/` (see [Build & deploy gotchas](./doc/build-and-deploy.md)).

## Zod conventions

**Schema composition:** prefer the shape-spread form over `.extend()`:

```ts
const DogWithBreed = z.object({
  ...Dog.shape,
  breed: z.string(),
});
```

Reads as an explicit composition, swaps cleanly between `z.object` / `z.strictObject` / `z.looseObject`, and matches the zod docs. Combines with `.omit()`: `z.object({ ...Base.omit({ x: true }).shape, x: NewX })`.

**Backward-compat migrations:** wrap the strict schema with `z.preprocess` and name the wrapped variant `<X>CompatSchema`. Keep the strict `<X>Schema` as the source of truth.

```ts
export const UserSettingsCompatSchema = z.preprocess((s) => {
  /* migration */ return s;
}, UserSettingsSchema);
```

This keeps callers free of inline `typeof === 'object' && ... && Array.isArray` narrowing, and co-locates the migration with the schema it migrates into. Apply whenever a caller does manual narrow-then-mutate-then-safeParse against a strict schema (e.g. legacy `customLayers` upgrade).

**GeoJSON schemas:** use the `zod-geojson` package — don't hand-roll them. Key exports: `GeoJSONFeatureCollectionSchema`, `GeoJSONFeatureSchema`, `GeoJSONGeometrySchema`, individual geometry schemas (`GeoJSONPointSchema`, `GeoJSONLineStringSchema`, …), `GeoJSONPositionSchema`, `GeoJSONBBoxSchema`, `GeoJSONSchema` (root union), plus 2D/3D variants of each. Inferred types are exported alongside (`GeoJSONFeatureCollection`, etc.).
