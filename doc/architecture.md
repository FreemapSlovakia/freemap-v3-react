# Architecture & code-layout reference

A map of how this app is wired, so a change in one feature doesn't require
re-reading the whole tree. Read this before adding a feature, a side-effect, a
piece of persisted state, or a new menu/tool/modal.

## Big picture

React 19 SPA. **All application state lives in a single Redux store**; the store
is the source of truth and is reflected into the URL hash. Side effects do
**not** live in components or thunks — they live in _processors_ (a custom
middleware, see below). The whole thing is bundled by **rspack** and split into
many lazy chunks.

```
src/
  app/            app shell, store wiring, routing-via-hash, top-level components
    store/        store.ts, rootReducer.ts, persistence.ts, processors.ts, actions.ts, selectors.ts, middleware/
    url/          state <-> URL-hash synchronization
    components/   Main.tsx (the shell), Layers, Tools, Results, modals host
    hooks/
  features/<name>/   one self-contained feature per folder (see "Feature anatomy")
  shared/         cross-feature utilities, components, hooks, and the three registries
                  (mapLibrary/ = layers, toolDefinitions.tsx = tools,
                   commandDefinitions.tsx = what the search box can do)
  translations/   global i18n master (en.messages.tsx) + per-language files + Messages type
  processors/     a handful of cross-cutting processors not owned by one feature
  osm/, sw/, processors/, pica-gpu/, documents/, manual/, images/, static/
```

### Backend services

Each is behind an rspack `EnvironmentPlugin` variable, so a build can be pointed
elsewhere:

- **`FM_OSM_API_URL`** (default `https://osm.freemap.sk`) — Freemap's own
  osm2pgsql-backed OSM query API (`freemap-osm-api` repo), reached through
  `src/shared/osmApi.ts`: the objects layer (`/v1/features`), map details
  (`/v1/features/at`) and the geometry of an element a link or a pin names by id
  (`/v1/features/by-id`). Holds Europe only, and only tagged objects — as do
  Photon and GraphHopper, so the app is Europe-wide throughout.
- **`OSM_API_URL`** — the public OSM API, used only for changeset listings and
  metadata (`src/features/changesets/model/`) and for OSM notes
  (`src/features/osmNotes/`). Element geometry comes from the
  own API above; a changeset's changes come from OSMCha's public augmented
  diffs (`adiffs.osmcha.org`, hardcoded in `inspectProcessor.ts`).
- **`PHOTON_URL`** — geocoding; see [photon-geocoder.md](./photon-geocoder.md).
- **`FM_MAPSERVER_URL`** — the outdoor map renderer: tiles and the legend.
- **`API_URL`** — the app's own backend (`freemap-v3-api`): accounts, gallery,
  tracking, exports.

### Path aliases

Defined in **both** `tsconfig.json` and `rspack.config.ts` (keep them in sync):

| alias         | resolves to      |
| ------------- | ---------------- |
| `@/*`         | `src/*`          |
| `@app/*`      | `src/app/*`      |
| `@shared/*`   | `src/shared/*`   |
| `@features/*` | `src/features/*` |
| `@osm/*`      | `src/osm/*`      |

Imports use the `.js` extension (NodeNext module resolution) even for `.ts`/`.tsx`
sources. `noPropertyAccessFromIndexSignature`, `noUnusedLocals/Parameters`, and
full `strict` are on. `noUncheckedIndexedAccess` is intentionally still off
(`// TODO one day` in `tsconfig.json`).

## Feature anatomy

A feature folder is the unit of organization. Typical shape:

```
features/<name>/
  components/        React components (menus, results, modals, toolbar buttons)
  model/
    actions.ts       createAction(...) creators (+ Zod schemas for persisted bits)
    reducer.ts       createReducer(...) + initialState + the slice's State type
    processors/      side effects keyed off this feature's (or others') actions
  translations/      OPTIONAL per-feature lazy i18n (see "Internationalization")
  hooks/             OPTIONAL feature-local hooks
```

Wiring a feature into the app is **explicit**, via three central registries:

1. **`src/app/store/rootReducer.ts`** — add the reducer to the `reducers` map.
   The slice key there is its key in `RootState`. If the slice should survive a
   reload, also add a `Persisted<X>Schema` + a `PERSIST` entry in
   `src/app/store/persistence.ts` (see "State persistence").
2. **`src/app/store/processors.ts`** — push every processor into the ordered
   `processors` array. **Order matters** (see processor middleware).
3. **`src/shared/mapLibrary/`** (layers) / **`src/shared/toolDefinitions.tsx`**
   (tools) and **`src/app/components/Main.tsx`** (lazy modal/menu factories), as
   applicable.

`RootState` is `ReturnType<typeof rootReducer>` — derived, not hand-written.

## The processor middleware (the central pattern)

`src/app/store/middleware/processorMiddleware.ts`. This is the project's answer
to redux-thunk/-saga/-observable. A **`Processor`** declaratively binds a
side effect (or a synchronous action rewrite) to actions and/or state changes:

```ts
export const fooProcessor: Processor = {
  actionCreator: someAction,           // a creator, an array of creators, or omitted (= any action)
  actionPredicate: (a) => boolean,     // extra gate on the action
  statePredicate: (s) => boolean,      // gate on current state
  stateChangePredicate: (s) => value,  // fires when the derived value changes vs prevState
  predicatesOperation: 'AND' | 'OR',   // how the gates combine (default AND)
  transform: ({ action, getState, dispatch, prevState }) => action | falsy,  // see below
  handle: async ({ action, getState, dispatch, prevState }) => { ... },      // the side effect
  errorKey: 'some.message.path',       // toast message key used if `handle` throws/rejects
  id: 'stable-id',                     // used as the toast id (dedupe) and for cancellation
};
```

Two phases per dispatched action:

- **`transform` runs _before_ the reducer.** It may return a replacement action
  (mutate/redirect) or a falsy value to **swallow** the action entirely. Used for
  e.g. `setActiveModalTransformer`, `searchHighlightTrafo`.
- **`handle` runs _after_ the reducer**, with both `prevState` and live
  `getState()`. Async handlers are awaited collectively; if any is still pending
  after a tick, a **progress spinner** is shown (`startProgress`/`stopProgress`)
  and a global processor-error toast + Sentry report covers unexpected rejections.
  When `errorKey` is set, a handler rejection becomes a localized `danger` toast
  instead. `AbortError` is treated as a silent cancellation.

Conventions:

- **Lazy handlers:** heavy `handle` bodies are split out — the registered
  processor is a thin stub that `await import('./xProcessorHandler.js')` and calls
  its default export (see `routePlanner/model/processors/findRouteProcessor.ts`).
  Keep the action-matching metadata in the stub so the chunk only loads when the
  action actually fires.
- **Cancellation:** processors register against `cancelRegister` / use an
  `AbortController`; the global `cancelProcessor` and toast-cancel wiring drive it.
- A processor can react to **another feature's** actions (e.g. route planner
  recomputes on `mapsLoaded`). That's normal and preferred over cross-imports of
  logic.

### Other middleware (order, from `store.ts`)

`errorHandlingMiddleware` → `statePersistingMiddleware` →
**processorMiddleware**. RTK's `serializableCheck` is
customized to allow `Date`, `File`, and `Error` in actions/state.

## State persistence

Persistence is **table-driven** from a single source of truth: the `PERSIST`
array in `src/app/store/persistence.ts`. One entry per slice drives **both**
directions, keeping save and rehydrate in sync:

- `selectPersistedState(state)` (called by `statePersistingMiddleware`) writes a
  curated subset of state to `localStorage` (key `store`, via
  `local-storage-fallback`) by running each entry's `persist(slice)` selector.
- `getInitialState()` (re-exported from `rootReducer.ts`, used by `store.ts`)
  rehydrates by running each entry through `schema.safeParse` → optional
  `fallbackKey` → `rehydrate(initial, data)` merge.

Each `PERSIST` entry is `{ key, schema, initial, rehydrate?, persist?, fallbackKey? }`:

- **`schema`** — the slice's `Persisted<X>Schema` (Zod); `safeParse`d
  independently, so a bad blob for one slice never nukes the rest.
- **`initial`** — the slice's `initialState`, the merge base. Default `rehydrate`
  is `{ ...initial, ...data }`; override for custom merges (e.g. `auth`'s user
  guard, `drawingSettings`' nested `style` deep-merge).
- **`persist`** — what to write on save. Omit it to make the slice
  rehydrate-only (read but not saved).
- **`fallbackKey`** — also reads state stored under another slice (e.g. `main`),
  via the non-empty `parseWithFallback` rule.
- Legacy blob shapes are handled in the schema itself via the `<X>CompatSchema`
  (`z.preprocess`) pattern from the root agent file — e.g.
  `PersistedMapCompatSchema` maps `{ mapType, overlays } → { layers }`.

Adding persisted state = add to the slice + add **one `PERSIST` entry** (schema +
`initial` + `persist`).

## URL ⇄ state synchronization

`src/app/url/` (`urlProcessor.ts`, `urlUpdating.ts`, `locationChangeHandler.ts`,
`urlMapUtils.ts`). The map position/zoom, active layers, the open tools, and several
modal flags are encoded in the URL hash (`#map=…`, `layers=…`, `#tools=…`,
`#show=…`, etc.; the comma-separated `tools=` lists every open tool, and the older
single-tool `tool=` is read the same way). `urlProcessor` is the **last** processor in the array so it observes the
final state. `hashchange` is handled by `locationChangeHandler`. When you add
state that should be shareable/bookmarkable, wire it through here **and** update
the hash-param docs in `src/static/llms.txt`.

**Whether a param costs a history entry is already solved — don't build a second
mechanism for it.** `urlProcessor`'s `COALESCED_KEYS` names the params a change may be
confined to without pushing one: such a write replaces the current entry (and is
rate-limited) instead, so a run of them costs one Back press rather than many. Panning is
the original case; the colorize params joined it for the opposite reason — a URL that omits
them does not turn colorizing off, so an entry standing for one would be an entry Back
cannot honour. Adding a key to that set is the whole change; a parallel signature or a
per-action flag is reinventing it. Note it coalesces rather than suppresses: the first
change after other content still pushes, later ones replace it within
`VIEW_COALESCE_GAP_MS`.

Two neighbouring mechanisms are **not** this one, and each answers a different question:
`urlUpdating.ts`'s `setUrlUpdatingEnabled(false)` suspends URL writing altogether while the
store is mutated programmatically (a drag, a popstate restore); and a param's reader in
`locationChangeHandler` decides what its _absence_ means — clear the state, or leave it
alone. The colorize params leave it alone, because they are persisted preferences that a
plain visit would otherwise wipe.

**A map move the app makes by itself is no history step.** Moving to what an entry opened
(a panel bringing its place into view, an inspected changeset) is a fit with `rideEntry`
(`ridingEntry`), or it costs a Back press, and after Back wipes Forward. It is a step all the
same for a thing no URL names, which has no entry of its own. Once the view is the user's
(`isViewKept`: after Back, Forward or a reload, or moved by a gesture, a key or a button —
`noteMapMoved` — while the thing was loading) such a move isn't made at all.

`sessionStash.ts` is the counterweight to the platform losing that URL. An
installed PWA relaunched after Android reclaims its process is restarted from
its launch intent, which carries only the manifest's `start_url` — a browser tab
is spared, since the browser restores tabs itself. So the hash plus its
`history.state` (`sq`, and `tr`, the key of the Drawing and data snapshot the entry
shows) is written to `localStorage` as the page goes away,
and put back at bootstrap when a **mobile** app window arrives at a bare URL.
`index.tsx` must call `restoreStashedUrl()` before `handleLocationChange`.
Desktop is excluded on purpose: it restores its own windows, and a
`file_handlers` launch there (desktop-only) also arrives at a bare `start_url`,
so restoring would reopen the last session around the file being opened.

The full list of supported URL params (read/write vs. read-only, formats, and
the shared `\x1e`-field **style codec** used by the drawing geometry params and
the per-feature default-style params `track-style` / `objects-style` /
`search-style`) lives in [`url-params.md`](./url-params.md). Keep it in sync when
changing any param.

## Internationalization

Two layers — global and per-feature:

- **Global** (`src/translations/`): `en.messages.tsx` is the master; `messagesInterface.ts`
  is the **hand-maintained** `Messages` type that all locales are checked against;
  `*.template.tsx` hold per-language overrides; plain `*.messages.tsx` are **generated** by
  `pnpm sync-language-files` (gitignored, but required for `tsc`). The loaded
  bundle lives in a small subscribable module store (`features/l10n/messagesStore.ts`);
  components read it via `useMessages()` (backed by `useSyncExternalStore`), and
  non-React callers use `getMessages()`. See the root agent file for the full
  add-a-string checklist, and [`translations.md`](./translations.md) for how each
  language addresses the user.
- **Per-feature lazy** (e.g. `features/routePlanner/translations/`): a feature can
  own its own message bundle, code-split per language, to keep it out of the global
  blob. Pattern: `<Feature>Messages.ts` (the type) + `use<Feature>Messages.ts`
  (`useLocalMessages(factory)` for components) + `load<Feature>Messages.ts`
  (a cached promise for use **outside** React — processors, exporters). The dynamic
  `import(\`./${language}.tsx\`)`excludes`.template.`files.
Gotcha: toast`messageKey`s referenced from processors must resolve against the
**global** `Messages`, so those namespaces stay global even when the rest of the
  feature's strings are lazy.

## The three registries to keep honest

- `src/shared/mapLibrary/` — the layer registry, split so a map's definition
  loads only when wanted. `mapIndex.tsx` holds what every map needs up front (id,
  base/overlay, technology, icon, shortcut, countries, menu defaults) and a
  `load()` into `defs/<name>.ts`, which holds the rest (URL, zooms, premium,
  credits). File names are readable rather than ids, since ids differ only by
  case (`WKA`/`wka`). The types and shared credits stay in
  `src/shared/mapDefinitions.tsx`. The most drift-prone area; mirrored in
  `src/static/llms.txt` and (for POI icons) shared by filename with the
  `freemap-outdoor-map` renderer.

  Bodies live in the `mapLibrary` slice: `mapLibraryLoadProcessor` loads those of
  installed maps, maps on the map, offline maps' sources and the shading source.
  Read them through `integratedLayerDefsSelector` / `integratedLayerDefMapSelector`,
  which list only loaded maps; code that must know every map (ids, kinds, links,
  shortcuts) reads `mapIndex`. A map the user uninstalled (`layersSettings[id].installed`)
  is offered nowhere but still renders from a link.
- `src/shared/toolDefinitions.tsx` — the tool list (id, icon, message key, keyboard
  shortcut, whether it's a drawing tool) and `MAP_CLICK_TOOLS`, which decides
  which slot a tool opens into (see "Open tools"). `Tool` itself is a Zod enum in
  `src/app/store/actions.ts`.
- `src/shared/commandDefinitions.tsx` — what the search box offers to _do_ beside
  the places it finds: tools, main-menu modals, help documents and map layers,
  each with the action a pick dispatches. Labels are taken from the global
  `Messages` (a lazy per-feature bundle can't name a row synchronously), and
  synonyms come from `search.commands.keywords`, keyed by command id. Matching is
  `src/shared/fuzzyMatch.ts`; the rows are assembled and ranked in
  `features/search/hooks/useCommandMatches.ts` and never enter the store.

## Open tools

`main.mapTool` + `main.panelTools` (`src/app/store/reducer.ts`), driven by
`openTool(tool)` / `closeTool(tool)`. Which of the two slots a tool opens into is
`MAP_CLICK_TOOLS`' answer:

- **Map-click tools** (route planner, the three drawing tools, map details) take
  clicks on the map, so at most one is open — opening another replaces it, and a
  click stops selecting features while one is. Because there can only be one,
  which toolbar owns the click is derived (`activeModeSelector`) rather than
  stored, and its toolbar carries the green `fm-toolbar-map-click` outline (the
  selection toolbar's is blue). Escape closes it; taking the slot from another
  tool drops the selection unless the tool opened is the one the selected feature
  belongs to.
- **Toolbar-only tools** (objects, drawing and data, changesets, live tracking, GPS
  recorder) accumulate: any number of them are open at once, in the order opened,
  alongside a map-click tool. Opening or closing one says nothing about the
  selection, and Escape leaves them alone — they close by their own button.
- **The drawing tools have no toolbar of their own.** They are modes of
  `import-file`'s (`DataViewerMenu`): opening one opens `import-file` too, and
  closing `import-file` closes the drawing tool. Everything they draw goes into the
  one `trackViewer.trackGeojson` collection, and a selected feature or vertex is
  `{ type: 'feature' | 'vertex', id }` with `id` its index there — owned by any
  drawing tool, so switching modes keeps it.
  A toolbar with something worth leaving on the screen can also offer a collapse
  button (`ToolMenu`'s `collapsible`, local state): only the GPS recorder does,
  because its strip keeps saying that the phone is recording. A toolbar with
  nothing to leave behind is closed instead.

### Toolbar strip order

Every toolbar under the logo — the layer menus (connected map, photos, weather
radar, viewshed), the GPS recorder, each open tool's menu, the selection toolbar
and the colorize legends — is one entry in the `toolbars` list in `Main.tsx`,
ordered by `useOpenOrder` (`src/shared/hooks/useOpenOrder.ts`): an entry keeps
the place it took when it first appeared, and a new one joins the end, so
opening one doesn't reshuffle the rest. Two rules for adding an entry:

- `open` is the toolbar's own reason to be up and must say nothing about a mode
  that clears the chrome — that is `hidden`, which keeps the entry's place
  instead of dropping it to the end when the mode ends.
- A toolbar that hides itself needs `open` to ask the same question, at least
  coarsely, or it books its slot from the first render. The colorize legends do:
  each is gated on there being a colored line, not just on a colorize mode being
  set. Deliberately no further: the rest of what each legend asks (its dismissal
  flag, the premium gate) stays its own, so a legend dismissed and brought back
  reappears where it was rather than at the end.

A reducer that clears its slice when its tool goes must key on `closeTool` with
its own tool as the payload — another tool opening beside it means nothing (see
`changesets/model/reducer.ts`, `elevationChart/model/reducer.ts`).

## Lazy loading / code splitting

Modals and tool menus are loaded on demand via `import()` factory functions
declared at the top of `Main.tsx` (each with an explicit
`/* webpackChunkName */`). The lazy-modal infrastructure is described in the
`project_async_modals` memory: to find a modal's real source file, resolve its
factory in `Main.tsx` rather than grepping for a static import.

## Build & tooling (pointers)

- **rspack** (`rspack.config.ts`) builds; prod build is selected by the
  `DEPLOYMENT` env var, **not** `--mode` — see `doc/build-and-deploy.md`.
- `pnpm start` / `pnpm build` first run `build:proto` (protobuf → TS for the
  gallery) and `sync-language-files`, then type-check with **`tsc`** (the native
  TS preview, not `tsc`) and bundle.
- **Biome** is the linter/formatter and enforces import order — never hand-sort
  imports; run `npx biome check --write <files>` after edits.
- SEO prerender / sitemap and the per-language `index-<lang>` HTML variants are in
  `doc/seo-prerender.md`.
  </content>
  </invoke>
