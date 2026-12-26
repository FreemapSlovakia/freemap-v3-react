# TODO / improvement backlog

Technical debt and internal cleanups. Anything user-facing — features, UX,
product decisions — is tracked as a GitHub issue instead; the sections below say
which label to look under. See [`doc/architecture.md`](./doc/architecture.md) for
the surrounding context.

## Committed work

- [~] **Add automated tests.** Vitest + jsdom now configured (`vitest.config.ts`,
  `pnpm test`). Starter characterization tests pin the persistence layer:
  `getInitialState()` legacy migrations + `parseWithFallback` + per-slice
  isolation + merge-over-initialState, the `Persisted*Schema` parsers, and
  the save side / round-trip (`statePersistingMiddleware`). Pure reducer tests
  now cover the `map`, `routePlanner`, `toasts`, `l10n`, `trackViewer`,
  `objects`, `search`, `gallery`, `tracking`, and drawing points/lines slices —
  the branchy slices with non-trivial logic. The `src/app/store/selectors.ts`
  selectors (picking-mode/cursor/gallery-visibility composition) are also
  covered. Still TODO: widening coverage to processors (side-effect
  middleware).
- [~] **Enable `noUncheckedIndexedAccess`.** Flag still off in `tsconfig.json`,
  but the array/coordinate-heavy hotspots are now cleaned up against it (error
  count 348 → ~180).

## Fitting toolbars (`FitScope`)

- The header's toolbars fit their own width, which leaves out a docked panel,
  but some rules still follow the viewport: the search box's
  `max-width: calc(100dvw - 160px)` and the logo's `max-width: 767px` swap
  (`SearchMenu.module.css`), the logo row hidden below `lg` while picking
  (`d-none d-lg-block` in `Main.tsx`), and the narrow map layers panel
  (`MapLayersPanel.module.css`, `max-width: 575.98px`). With a wide docked panel
  the top row can overflow. A container query on `.header` would fix these.
- `FmModalFooter` collapses its labels by priority with a mechanism of its own
  (`FooterCollapse`, `FmCollapsibleLabel`). Moving it onto `useFitScope` would
  leave one mechanism and one meaning of a priority.
- Each scope measures in its own layout effect, two forced reflows each, so a
  window resize costs about two per toolbar. One shared observer reading all
  rows before writing any would batch them.

## Lint: Biome rules kept off

`biome.json` uses `"preset": "recommended"` with `--error-on-warnings`
(`lint`, `lint:fix`, lint-staged).

Permanently off by decision (convention / tsconfig clash, **not** backlog):
`style/noNonNullAssertion`, `suspicious/noArrayIndexKey`,
`complexity/noImportantStyles`, `security/noDangerouslySetInnerHtml`,
`complexity/useLiteralKeys` (fights `noPropertyAccessFromIndexSignature`),
`a11y/useValidAnchor` (flags any `<a>` with an `onClick`, which is the SPA-link
pattern: a real `href` plus `preventDefault` to route in-page — a `<button>`
would lose new-tab, copy-link and the status-bar preview),
`a11y/noSvgWithoutTitle` and `a11y/noStaticElementInteractions` (they ask for
accessibility-only labels, which this app doesn't add — see `CLAUDE.md`).

## Cleanups

- [ ] **`useModalEscape` holds one handler.** The last one mounted wins, and
      its unmount leaves none, so a second `FmDismissButton` in one modal (a body
      panel beside the footer's) would take Escape over, then let it close the
      modal. An `unguarded` dismiss also skips `askBeforeClosing` on Escape; only
      ModalProvider's question uses it, outside a guarded `Modal`.
- [ ] **Load a link's POI by its id.** A `panel=object/…` POI the objects layer
      hasn't loaded waits in `objects.awaitedSelection`, beside the one
      selection, and every selecting must let go of it. Selecting it at once
      instead (as a changeset element or an OSM element is) leaves an orphan
      whenever no fetch follows or the fetch fails: only an area fetch can bring
      it. With the POI fetched by id, the way `osmLoad` fetches an element, it
      could be selected at once and `awaitedSelection` dropped.
- [x] **Remove redundant `useMemo` now the React Compiler memoizes.** Done as
      far as it is a provable no-op: 13 removed, every file byte-identical under
      `node scripts/react-compiler-check.mjs unchanged`. Of the ~170 left, don't
      retry the 50-odd single-expression ones in compiled files: in 17 files the
      removal let the compiler merge the work into a wider memo block (e.g.
      `ManualModal`'s chapters recomputed on every chapter switch), a real change
      in when values are recomputed and replaced. The rest are block bodies,
      identity-bearing (dependency arrays, hook returns, comments saying a
      consumer compares it) or in functions the compiler skips.
- [ ] **Optional: inline single-use one-line handlers.** After the `useCallback`
      removal, ~85 handlers across those files are a single expression used
      exactly once, so the named const buys nothing. Purely cosmetic: named and
      inline forms are memoized identically. Unlike the `useCallback` removal
      this is _not_ provably a no-op — inlining shifts where the arrow is
      created, so the cache layout changes (equivalently, but not
      byte-identically). Prefer doing it opportunistically while editing a file
      rather than as a sweep; the 26 handlers used more than once stay named.

- [ ] **`MyMapsMenu` hand-builds the split button** `SplitButton` now
      abstracts (`Dropdown as={ButtonGroup}` + `Button` + `Dropdown.Toggle
split` + `FmDropdownMenu`). It needs a `breakpoint` label on the primary
      button first, which `SplitButton` doesn't expose yet.
- [ ] **`SplitButton`'s menu can't do what `SelectDropdown`'s can** — no `kbd`,
      `extra` (premium badge), `active` or `divider`, because it writes its own
      item loop instead of sharing `SelectDropdown`'s. Factor the item builder
      out of `SelectDropdown` when a split button first needs one of those.
- [ ] **`location.fixRequest` holds one consumer**, so asking for a fix from the
      second panel supersedes the first — its spinner stops and nothing is
      placed, silently. Both panels open _and_ both awaiting is a corner; make
      it a set if it ever bites.
- [ ] **A panorama label with no dominance ranks below every summit.** The
      dominance _filter_ passes it (`?? Infinity` — a cut it cannot judge should
      not remove it), while `labelRank` scores it as a 1 m bump (`?? 1`), so the
      thinning drops it first. Harmless today, since `labelsFromPeaks` is the
      only source and every peak carries a figure. Whoever adds the second one
      (map selection, drawn points, POIs — see `labels/types.ts`) has to decide
      what its labels are worth against summits; no constant here can guess it.
      Now two-sided: a source supplying `prominence` without a `dominance`
      lands on that same `?? 1` and the prominence term then lifts it _above_
      real summits — 1 + 0.3 × 800 for a big one — so the fallback is wrong in
      both directions and the next source has to set both or neither.
- [ ] **Mount a mark's tooltip `Overlay` only once it has been shown.** With no
      `breakpoint`, `LongPressTooltip` sets `labelHidden` and mounts its
      `Overlay` for the life of every mark. Hidden it draws no DOM, no popper
      and no listeners, but it still costs ~26 of the ~38 hooks a mark carries,
      and a layer menu or the layer-settings table holds dozens at once. Gate it
      on `show || wasShown` instead of `labelHidden`. Measure before and after —
      it is milliseconds on mount-once UI, so this is only worth doing if it
      stays a small change.
- [ ] **Derive `Messages` from `en.tsx`.** `src/translations/messagesInterface.ts`
      is hand-maintained against the master and can drift. Explore deriving the
      type from `typeof en` (or a codegen step) so `en.tsx` is the single source.
- [ ] **Minor processor-middleware cleanups.** Internal `any` casts;
      `Math.random()` for fallback toast IDs; duplicated transform/handle predicate
      logic. Low priority.
- [ ] **Decimate the drawn GPS-recorder track by zoom.** The line re-maps
      every point into a fresh array per fix and MapLibre re-tiles the whole
      line, which is the remaining per-fix cost over the whole track now that the
      statistics are folded incrementally. Only worth doing if a long recording
      actually feels slow — measure first.
- [ ] **One primitive for state kept outside Redux.** About a dozen modules
      hand-roll the same store — a module-level value, a listener `Set`, a
      `useSyncExternalStore` hook — each with its own subscribe/notify code.
      Write `createStore<T>(initial, { equal?, onObserved? })` in `src/shared/`
      returning `{ get, set, subscribe, use(selector?) }`; `onObserved` runs on
      the first subscriber and returns a teardown for the last. Not zustand: what
      varies here is lazy start/stop and equality, which zustand doesn't cover
      either. Migrate in phases:
  1. Single values: `makeSlot` in `panorama/viewStore.ts` (becomes the
     primitive), `pictureCacheBust`, `messagesStore`, `renderHolder` (keeps
     closing the old bitmap in its own setter), `useDocumentTitle`. Move
     the hovered changeset (`changesets.hovered`, `changesetsHover`) and the
     hovered search result (`search.hoverResult`) out of Redux onto it:
     pointer state dispatched per row crossed runs every reducer, processor
     predicate and selector for nothing persisted or in the URL. Clearing it
     on `changesetsInspect` then moves from the reducer to the code that
     inspects.
  2. `mapLayersPanelStore`: its per-field hooks become `use(selector)`;
     conditional persistence stays its own.
  3. Caches: `rememberedJson`, `tileCoverage`, `drawingIcons`, then
     `tileAttribution` (tuned, see
     [`doc/tile-attribution.md`](./doc/tile-attribution.md)). Their loading,
     rAF/microtask batching and `listeners.size` checks move onto
     `onObserved`; only the plumbing goes.
  4. Optional: `breakpoints` (fits `onObserved`, works as is).

  Out of scope: `useBsTheme`/`useOnline` (stateless DOM adapters), `compass`
  (an event stream). Document the
  primitive in `doc/architecture.md` as the one way to keep state outside
  Redux.
- [ ] **Adopt React 19 hooks codebase-wide** (own session — it's a cross-cutting
      decision, not a local cleanup). The app uses zero Suspense today; all async
      loading goes through `useLazy` (`src/app/hooks/useLazy.ts`) + effects
      (modal lazy-loading, `useLocalMessages`). Start at `useLazy` → `use` +
      `<Suspense>`; then `LazyToastMessage` in `Toasts.tsx` falls out for free.
      Gotcha: `use` needs a _stable_ promise, but the `load*Messages` loaders
      cache the resolved _value_, not the promise — so passing `loader(x)` inline
      is the suspend-forever anti-pattern; add a per-key promise cache. Also
      evaluate `useActionState`/`useFormStatus` for form submits, `useOptimistic`
      for manual pending state, and **React Compiler** eligibility (decide first —
      it would let many hand-written `useMemo`/`useCallback` be dropped, changing
      how much manual hook churn is worthwhile).
- [ ] **Temporal API, once Safari ships it.** core-js doesn't polyfill it, so
      until then it costs a separate polyfill (~20 kB gz). Candidates: date-only
      events as `Temporal.PlainDate` instead of UTC midnights
      (`src/features/events/components/relativeTime.ts`, `useEventDatesFormat`),
      and in the API the harvester's hand-rolled `zonedToIso` once fm5's Node has it.

## Decisions worth not relitigating

- **Element lookup answers for tagged features in Europe, and that is the whole
  intent.** `/v1/features/by-id` on our own API replaced Overpass. So an
  untagged way, a plain geometry node, or anything outside the extract is
  reported as not found, and a relation is drawn as its line geometry rather
  than as a collection including its member nodes. Deliberate: this is an
  outdoor map, not an OSM element inspector, and every producer of an element id
  in the app — the objects layer, map details, Photon search — has exactly the
  same coverage, so nothing internal can ask for what is missing.

  **Do NOT add the public OSM API back as a fallback.** Its usage policy is
  explicit — "the editing API is provided in order to edit the map data, not for
  read-only purposes or projects" — and points read-only use at Overpass or
  planet files, with blocking "without notice" for clients affecting service.
  Reading elements from it for display was a mistake this change corrected.
  If coverage ever does need widening, widen the import instead: storing
  untagged nodes and ways in `freemap-osm-api` is an afternoon's work in the Lua
  and costs only disk.

- [ ] **The changesets tool still reads the OSM editing API.**
      `src/features/changesets/model/processor.ts:110` lists changesets from
      `/api/0.6/changesets`, which the policy above covers too. Much milder than
      element lookup was — it fires only on opening the tool or changing its
      parameters, never per pan — but it is the last read-only use left. Moving
      it means either a third-party service (OSMCha) or importing the changeset
      replication stream ourselves; neither is worth it until the feature grows.

- **Don't rename the `overpass-*` / `nominatim-*` source ids.** They name the
  kind of lookup, not the backend — the data comes from freemap-osm-api and
  Photon, and Overpass is gone from the code entirely (`4f7deff3`). Renaming is
  tempting and wrong: the ids are part of the saved-map document format, and
  `mapDocumentSchema.ts` silently drops a search result whose `source` it does
  not recognise. A compat mapping covers old documents, but not the other
  direction — a map saved by a new client loses those results when an older
  cached bundle opens it. They are also persisted in `excludeSources`, where one
  unknown entry resets the whole slice. Treat them as wire-format identifiers.

- **Compiler warnings from `lint:react` are mostly not defects.** An audit of the
  `memo-dependencies` and `no-deriving-state-in-effects` findings found six of
  eight to be false positives — the "missing dependency" is a ref
  (`useModelChangeHandlers`, `GalleryViewerModal`), a loop-carried local
  (`useChartColorize`), or a `const` declared later and used in a
  callback that runs after it (`usePictureDropHandler`) — and the remaining two
  deliberately seed user-overridable state from a derived value. Read a finding
  before acting on it; the bail-out it causes is usually the correct outcome.

- **Toast auto-dismiss policy — do NOT centralize on `style`.** The
  convention is "errors (`danger`) persist + dedupe by `id`; transient
  notices auto-hide via `timeout`", enforced per call site. It's tempting to
  move this into `toastsAdd`'s `prepare` (`src/features/toasts/model/actions.ts`)
  as a style-keyed default (danger → no timeout, else 5000), but an audit of
  all ~100 `toastsAdd` calls shows `style` does **not** map to timeout policy:
  `info` is used for _persistent panels_ (measurement results in
  `measurementProcessor`, feature/POI detail in `searchHighlightProcessor` /
  `ChangesetsResult` / `ObjectsResult`, `trackInfoToast`), and some
  `warning`/`info` intentionally stick (`awaitingBankPayment`, `moreResults`,
  `tooManyPoints`). Today an undefined `timeout` means "persist", so a
  non-danger default would silently auto-dismiss ~10 of those. Keep the
  per-site timeouts — they encode real intent, not boilerplate. The only
  style where the mapping holds is `success` (always transient); if any
  centralization is wanted, limit it to defaulting `success`-with-no-`actions`
  to 5000 (would also tidy a few success toasts that currently persist by
  omission: `copyOk`, `disconnectSuccess`, download success).
- **No pause in the GPS recorder.** For the track it is the same event as a
  stop, and what it adds — a Resume action in the notification, a restart
  Android cannot refuse — belongs to the recorder, not to us.

## Modal/overlay state unification

`state.main.activeModal` is a `Selection`-like discriminated union
`{ type; …args } | null` serialized through the packed `show=type/arg` codec
(`encodeActiveModal`/`decodeShow` in `src/app/store/actions.ts`); the gallery
viewer (own + Wikimedia Commons photos) routes through the same `show=` param.
(Legacy `show=wmc/<pageId>` now decodes to the gallery viewer.)

Optional deeper cleanup (not required; `show=` is already the single param):

- [ ] **Fold `gallery-viewer` state into `activeModal`.** Replace
      `gallery.activeImageId` with
      `activeModal.type === 'gallery-viewer'` as the source of
      truth. Needs moving the `next`/`prev` resolution out of the
      `galleryRequestImage` reducer into a processor, and updating
      `showGalleryViewerSelector`, `GalleryViewerModal`, and the gallery
      delete/stars/comment processors. Higher churn, no user-visible change — only
      do it if the dual state becomes a problem.

- [ ] **One gate for modals and tools in a map mode.** `mapModeSelector` is
      checked per entry point (context menu, info menu, layers button, `.` key),
      but the map-manage/switch menus' modal items, the modal and tool key chords
      (`?`, F1, legend, `G…`, clear-map-features — which in an armed join/split
      wipes the very track aimed at) still open while a mode is on. Refuse
      `setActiveModal`/`openTool` in a processor while a mode is on, or end the
      mode on them, rather than adding a check to each new entry point.

## Premium / monetization

Tracked as GitHub issues (label `area: premium`). The framing constraints still hold and gate what's
acceptable there: payment provider (Polar) acceptable-use rules and content
licensing mean safe premium = our own compute/infra or power-user limits; avoid
third-party data (license risk — see Strava) and community content (CC-BY-SA
can't be made exclusive + optics). Keep the free/open core intact.

- [ ] **Show what premium improves** in the premium modal: before/after pictures
      of one view in free and in premium quality, compared by a slider — 3D
      terrain, aerial imagery, parametric and detailed shading, the panorama,
      the viewshed, the 3D model for printing, the elevation profile.

## Embedded map (`src/app/store/embedPolicy.ts`, issues labelled `area: embed-api`)

- [ ] Wizard: content outside the hash. A drawing too big for the URL lives in
      a snapshot and a saved map (`id=`) in its record, so the embed lacks the
      first and loads all of the second, while the content buttons and the
      legend/profile offer go by the store and the hash.
- [ ] An embed of a saved map (`id=`) loses the presets `embed-maps=` offers:
      the map's document replaces `linkPresets` once it loads, so
      `switchPresetsSelector` finds none of them. Re-adopt them after the
      document loads, or merge there instead of replacing.
- [ ] `q=@lat,lon` in an embed leaves the lookup's result list open over the
      map and selects none, so the place's panel (a summit's prominence etc.)
      shows only after a click; the embed examples' "Place lookup" shows it.
- [ ] **Fit to content on load** (#538), postponed: its own option, or implied
      by a route or track with no `map=`.
- [ ] **Tools for visitors** (#465), chosen in the wizard: directions to a fixed finish, picking a location
      for the host page's form, planning or drawing and handing the result
      back, GPX download, following devices. The visitor's work stays in the
      embed; the remaining `window.fmEmbedded` guards move into the policy then.
- [x] **JavaScript API** (#824): the agent tools plus `pick-location` over
      `postMessage` (`src/features/embedApi/`), events, `freemap-embed.js`,
      and an API palette on `/embed-examples/`.
- [ ] JS API follow-ups: commands for loading a GPX or GeoJSON, switching the
      colorizing, and a `cancel-pick-location`; controls on the examples page
      that set the embed's URL options; drop the legacy `setEmbedFeatures` message
      (`index.tsx`) once nothing sends it. A reply to a parent of origin
      `null` (file: or sandboxed) goes to `'*'`, so a `pick-location` answer
      arriving after that frame navigated away reaches the new document.
- [ ] Check every function inside an iframe.
- [ ] Manual `embed` and `links`: translate into Slovak (moving the embedding
      section out of `devices.sk.md`).

## Drawing (`src/features/drawing/`, see [`doc/drawing-export-mapping.md`](./doc/drawing-export-mapping.md))

Bugs and feature requests are issues under `area: drawing`.

## Track viewer: generic geodata vs. recorded tracks

The track viewer began as a GPX recording viewer and grew into a general geodata
viewer (GPX/KML/KMZ/TCX/GeoJSON, later maybe GPKG). Affordances written for a
single recorded GPS log misfire on arbitrary imported geometry. The through-line
of the fixes is **provenance, not heuristics**: tag each feature at parse time
with what it actually was in the source and key behavior off that — never
re-derive "is this a track?" from density/timestamps. Remaining user-facing
gaps are issues under `area: data-viewer`.

- **Shapefile ring pairing** (`shapefile.ts`): shpjs pairs a ring wound as a
  hole with an outer ring by bounding box alone, and drops one that no outer's
  box holds. A misoriented shapefile can so get a hole outside its polygon or
  lose a ring; GDAL repairs both by containment. Unseen in real data so far.
- **Colors by property past the link's budget** (`propertyColorize.ts`): a
  coloring of many values puts only its key in the URL, so a reload or a shared
  link gives those values palette colors again; a saved map keeps them. Carry
  them in the snapshot, as large data is, if anyone colors hundreds of values.
- **Drawing layers**: the data is one collection, so files imported together
  can be told apart only by a property (the Several files prompt). Layers
  of its own — named, styled, toggled and listed apart, as uMap's — would make
  that, and coloring a whole file, direct.
- **Preferred coloring key** (`defaultCategoryKey`): the remembered
  `importSourceKey` (`file` at first) is offered first for any data that has it
  with several values, not only for the import that added it.
- **Shapefile layer names** (`shapefile.ts`): a layer is named as its .shp,
  folders dropped, so `2023/zone.shp` and `2024/zone.shp` in one zip both name
  their features `zone` on an import of several. Keep the folder where two
  would share a name, if it ever comes up.
- **Shapefile datum** (`shapefile.ts`): an S-JTSK .prj gets Slovakia's 1 m
  shift; Czech data lands within ~6 m. Pick the shift by the data's extent if
  Czech users import shapefiles.

The rename to `dataViewer` is done — the directory, filenames, components,
processors, actions and their type strings, reducers/state/schema types, toast
ids and the `tools.dataViewer` message key.

**What deliberately still says `trackViewer`, because the literal is serialized
somewhere and renaming it would strand existing data:**

- the redux slice keys `trackViewer` / `trackViewerSettings` — they double
  as the localStorage keys (`PersistEntry.key` is `keyof RootState`);
- the my-maps map-document fields `trackViewer: { trackGeojson, trackUID,
gpxUrl }`, which are in every saved map on the server;
- the idb database name `fm-trackViewer` in `trackStore.ts`;
- the Matomo event label `TrackViewer` (`elevationChart/model/processor.ts`),
  splitting it would split the historical stats;
- the URL tokens: `tool=import-file`, the legacy `track-viewer` /
  `#show=upload-track` / `gpx-url=` / `load=` aliases,
  `elevation-chart=track-viewer`, `track-uid=`, `import-url=`,
  `track-colorize-by=`, `track-style=`.

- [ ] **Rename the slices.** Needs a `storageKey` override on `PersistEntry` (so
      the saved blob keeps the old name) plus an explicit map-document mapping.
- [ ] **Generalize the track-flavoured helpers inside the feature** —
      `trackStore`, `trackSelection`, `trackEndpoints`, `trackInfoToast`,
      `useStartFinishPoints`, `trackWaypoints`, `TrackPoint`,
      `renderTrackGeojson`, `activeTrackIndex` still read as track-only. A
      semantic rename, not the mechanical one that's done.
- [ ] **One field for the armed map-click mode.** `splitting` / `splitPoint` /
      `joinWith` model one thing — which mode the next map click is in — as
      three fields, so the "at most one armed" invariant is re-asserted by hand
      in `clearModes` and in each set-case, and every consumer ORs them
      together (`keyboardHandler`'s Escape and Delete, `DataViewerResult`'s
      `join.handleClick(…) || split.handleClick(…) || select(…)`). A
      discriminated `mode: { type: 'split'; … } | { type: 'join'; … } | null`
      makes it structural, and a `useTrackModes` hook then gives the map one
      `{ armed, handleClick, handleMove, handleOut, halos }` instead of a
      per-mode fan-out. Do it when a third mode lands, or sooner. One detail
      to fold in: `joinWith.featureIndex` duplicates `main.selection.id` (pass
      `selectedIndex` in, as `useTrackSplit` already does — but note the
      selection is cleared by paths that don't dispatch `selectFeature`).

## Drawing + data viewer merge: one collection, storage by size

Drawing and the data viewer become one collection of map features with one
editor; where it is stored follows from its size, not from the tool that made it.

- [x] **History for local data.** Per-entry content-hashed snapshots in
      IndexedDB (`trackStore.ts`), `history.state.tr` naming one; Back/Forward
      step through edits.
- [x] **One model.** `trackViewer.trackGeojson` holds every point, line and
      polygon; `drawingLines`/`drawingPoints` are gone. Features are addressed
      by index (`feature`/`vertex` selections), vertex editing works per part
      with channels kept, one toolbar (`import-file`) holds the draw modes,
      and only "convert to drawing" remains as "add to the map".
- [x] **Storage by size.** `urlWire`: the URL when every feature round-trips
      and the params fit 8000 characters, else a snapshot. My Maps documents
      keep `points`/`lines` for what those can say.
- [x] **Richer URL codec.** `V` names per-vertex columns (`ele`, `time`
      delta-encoded, numeric channels), `,,` breaks segments, `Y`/`G` carry
      `fm:kind`/`_gpxType`, a point takes `/ele`.
- [ ] **One index remap for the collection.** Feature indices are shifted in
      `replaceFeature`, by hand in join, in the main reducer for hole edits,
      in `deleteProcessor` and `dataViewerSplitSelectionProcessor`, and cleaned
      up after by the stale-selection processor. Make `replaceFeature` the only
      length-changing primitive and apply its `old → new | null` map to every
      index holder, the selection included.
- [ ] **Per-feature caches on the hot path.** Each edit re-hashes the whole
      collection (`snapshotKey`, the
      saved-map fingerprint), re-validates it (`storeSnapshot`) and
      re-serializes it (`urlWire`). Key, hash, validate and encode per feature.
- [ ] **One answer to "where do the features live"** (link, remote file,
      snapshot) instead of `featuresInLink`, `homedElsewhere`, `localTrack`
      and `getMapContentParts` each asking. Restoring an entry is already one
      place (`entryContent.ts`); deciding where to write it is not.
- [ ] **One feature folder, one name.** The tool is "Drawing and data", but its
      code is split over `src/features/drawing/` (the point/line tools, styles
      and `drawingSettings`, the property editor, labels, JOSM export, and the
      `DrawingPoint`/`Line` document types in `model/actions/`, which hold no
      actions any more) and `src/features/dataViewer/`, under the slice name
      `trackViewer`. Step 1: move `drawing/` into `dataViewer/` and merge the
      two translation bundles — mechanical, about 70 importers, all caught by
      `tsc`. Step 2, optional: rename `dataViewer` / `trackViewer` to one name.
      `trackViewerSettings` and `drawingSettings` are localStorage keys
      (`persistence.ts`), so renaming them needs a migration; map documents keep
      `trackViewer` / `points` / `lines` on the wire.
- [ ] **Edit a multi-polygon's vertices in place** — a step towards a full
      GeoJSON editor; today Break apart is the way. `editableParts` would list
      its rings flat and `withPart` write them back to their polygon. The work
      is that "part > 0 is a hole" is assumed by hole selection, Detach hole,
      Cut a hole, Make a hole and the delete rule: they need one helper saying
      what a part is (outer or hole, of which polygon). Deleting an outer
      ring's last usable vertex should drop that member, holes and all. Then
      `MultiPoint` the same way (each point a part), and grouping features into
      a multi geometry if anyone asks.
- [ ] **Chart identity: what it draws, not the whole collection.** The
      track-viewer target's identity is the active line's geometry paired with
      every point, so a property-only edit of the line (removing its `times`
      channel) leaves a stale chart, while any point edit refetches a 2D
      line's profile. Key it on the line's geometry and the channels it draws.
- [ ] **A line's label beside it by its angle:** above a steep line, beside a
      flat one, from the bearing at the label's anchor.
- [ ] **Chart identity across reloads.** `elevation-chart=track-viewer` reopens
      on the first line, not the one charted; naming the line by index in the
      param would fix it.
- [ ] **A link with both `track-uid=` and drawing params** loads the track
      and ignores the params; drawing beside such a track makes the whole
      collection local.

## GPS recorder (`src/features/gpsRecorder/`, see [`doc/gps-recorder.md`](./doc/gps-recorder.md))

Works end to end on a real Android device, for everyone, marked experimental:
record/stop, derived segments, a live readout, save-to-track-viewer, the
recorder as the app's position source, localized failure and setup toasts, and a
settings modal. The recorder's `API.md` is the contract's source of truth. The
client is written against **one** recorder version — `MIN_RECORDER_VERSION_CODE`,
currently 11 — with no feature detection and no fallbacks, because the APK has
never been released beyond its developers. Raise that constant when the recorder
changes and delete whatever the new contract makes unnecessary.

Open items are issues under `area: gps-recorder`.

## Gallery tags by id: drop the name compatibility

Tags travel as ids (`tagIds`, `tagId`); names are still accepted for the mobile
app. Once it sends ids (expected within weeks of 2026-11-24), remove in
freemap-v3-api: matching existing tags by `tags` (names) in the POST/PUT bodies
(`setPictureTags`), the `tag` filter param and its label matching in
`tagFilterJoin`, and `tags` (names) in the picture responses beside `tagList`.
Keep names for creating new tags. Old links and stored filters don't need the
API's names: `galleryTagNameFilterProcessor` turns a `gallery-tag` name into its
id. Saved maps it leaves alone (they would look changed), so first rewrite the
`galleryFilter.tag` names in the stored map documents to `tagId`s.
`TagRefCompatSchema` serves stored recent tags and can stay longer.

## Photo layer: gallery + Wikimedia Commons merge

Shipped on both sides. The gallery layer (`I`) renders own + Wikimedia Commons
photos in one canvas layer, tinted by source (and a `source` colorize mode); the
`M` layer and the whole `src/features/wikimediaCommons/` feature are gone.
Commons photos ride the shared id space as negative ids (`-pageId`) via
`pictureIdToPath`, open in the gallery viewer (image + author/license/description
fetched straight from Commons via `wikimediaMeta.ts`), and support
rating/comments and deletion by a moderator, but not edit. Legacy `#show=wmc/<pageId>` and
`#wmc=<pageId>` links remap to the merged viewer.

Server side: `wikimediaPicture`/`wikimediaRating`/`wikimediaComment` schema in
`initDatabase()`; a streaming dump importer (`src/wikimedia/importWikimedia.ts` +
`sqlDumpParser.ts`, `pnpm import:wikimedia`) that ingests `geo_tags`, the ~17 GB
`image` dump (EXIF `capturedAt`, `uploadedAt`, `authorId`) and the ~75 GB SDC
`latest-mediainfo.json.gz` (`P571` inception, `P275` license). All three list
handlers include wikimedia unless a filter it can't satisfy is set.

**Wire contract:**

- protobuf `Picture.source` (field 18): `0` = gallery (omitted), `1` = wikimedia;
  `id` carries the Commons `pageId` for wikimedia rows.
- `GET /gallery/pictures?by=bbox&sources=gallery,wikimedia` (default both); a
  gallery-only filter (tag/author/license, `pano=true`, `premium=true`) drops the
  wikimedia arm.
- `by=radius` returns `[{ id, source }]`, merged and sorted by distance;
  `sources` honored the same way.
- Detail `GET /gallery/pictures/w<pageId>` returns `{ id:<pageId>, source:
'wikimedia', title:null, lat, lon, tags:[], comments, rating, myStars }`;
  gallery detail also carries `source:'gallery'`. Client fetches title, image
  URL, author, license and description from the Commons API by pageId.
- Rating/comment `POST /gallery/pictures/w<pageId>/{rating,comments}` supported
  (no premium gating); `PUT`/`/image`/upload are gallery-only. `DELETE` takes a
  `galleryModerator` and is remembered in `wikimediaDeleted`, which the importer
  leaves out.

**Importer perf notes** (learned running it live): the load is disk-bound, not
network — insert via one connection with big transactions (commit every ~200k
rows, `unique_checks` off) and keep the staging table a **heap** (no PK) so the
tag-id-ordered rows don't thrash a random-order `pageId` clustered index; bump
`innodb_buffer_pool_size` (was 128 MiB default) for the join/index tail. There
are **>16.7M** camera pageIds, so an in-memory `Set` of ids overflows V8's Set
cap — another reason the page-dump join was dropped. The `image` dump
externalizes rich EXIF out of reach, which is why `capturedAt`/`azimuth` from it
are sparse (~36% / ~8%) and SDC `P571` backfills the date; azimuth has no SDC
source and stays best-effort EXIF.

Remaining work is issues under `area: gallery`, plus a backend-repo item:

- [ ] **Mid-download resume in the importer.** `got` won't resume a stream once
      bytes have started, so `loadPass` retries a transient drop by restarting the
      whole pass — up to 75 GB re-downloaded because a connection blinked.
- [ ] **360° photos wider than the device's texture limit don't show.** Pannellum
  gets the full-size image (`panoUrl` in `GalleryViewerModal`), and refuses one
  wider than the GPU's maximum, 8192 px on some phones (picture 667462 is
  8256 px). Request a capped width from the API instead. A failed load also
  leaves pannellum's resize listener throwing on rotation (FREEMAP-WEB-KC).

## Map layers and presets (`src/features/map/`, see [`doc/map-library.md`](./doc/map-library.md))

Bugs and feature requests are issues under `area: maps-layers`.

- [ ] **Viewshed as a derived overlay, not a map to pick** (see
      [`doc/viewshed.md`](./doc/viewshed.md)). It stays a layer (stacking,
      opacity, `layers=`), but it is nothing until it has a viewpoint and each
      change costs a render: keep it out of the map switch, the library and map
      lists unless it has one, and make "Viewshed from here" the way to start
      it rather than turning the layer on into a picking mode. The embed
      already offers it only while on the map.
- [ ] **Lines past the 180° meridian.** A drawn line's vertices keep longitudes
      past 180, so it is drawn the short way; its links and exports carry them.
      Split it there on export, as GeoJSON asks.
- [ ] **MapLibre: photo thumbnails stacked by depth.** They cover every marker
      and permanent label, nearer ones too, as layers don't sort among each
      other. Split them in two layers, over and under the markers: on each pick,
      a thumbnail overlapping a marker or label whose point is lower on the
      screen goes under, the rest over. The same rule in 2D and 3D.
- [ ] **MapLibre: permanent labels hiding other markers.** A label collides only
      with labels, so it may cover a marker (hover and click still reach it). An
      `avoidMarkers` option on `PointsOverlay`: an invisible copy of each marker on
      a layer above the labels claims its space first. For wiki, notes, changesets
      and events; for objects it would drop most labels in a busy town, so there
      only with the planned label density preference.
- [ ] **MapLibre: NaN inertia after a steeply tilted zoom (FREEMAP-WEB-K3).**
      A gesture's inertia eases `around` the unprojected last pointer position
      (`handler_inertia.ts`); at a pitch near 81° that point may be past the
      horizon, `easeTo` throws `Invalid LngLat object: (NaN, NaN)` and the app
      shows the error toast. MapLibre's bug, seen once; if it recurs, report it
      upstream or drop a non-finite `around` in a wrapped `easeTo`.

- [ ] **Stored setups at their defaults.** `withoutDefaults` cleans a map's own
      setup on change, sign-in and reload, but a stored preset's copies, and
      catalog/offline maps' setups on reload (no defs yet), keep a default
      opacity or own kind until next changed, and links carry it (`o100`).

- [ ] **Decide a map's kind once, per drawing.** It is worked out in about eight
      places: `withKind` in `allLayerEntries`, `libraryIndexSelector` and
      `resolvedCustomLayersSelector` hand out defs already switched by the map's
      own setup, so a preset's copy has to switch back (`withMemberKind` in
      `Layers`, `capturePreset`, `useTargetDef`); the reducer's `itemKindsOf`
      and the panel's `Stack.kindOf` each build their own item → kind lookup,
      and the reducer's `kindsOf`/`nativeKindsOf` rebuild what
      `layerKindsSelector`/`nativeKindsSelector` hold, since it sees only
      `MapState`. Instead: def selectors stay native, `layerInstancesSelector`
      sets every instance's kind (a map on its own from its setup, a preset's
      copy from the copy's), and `withKind` runs where `Layers` draws. Lists of
      maps not on the map — the switcher, `overlayStackSelector`, the library —
      have no instance, so they read `layerKindsSelector` instead of
      `def.layer`. One exported item-kind function over `MapState`-level
      inputs, for the reducer and the stack alike. Clarity only, no known bug:
      the `defaultOpacity` a switch-back leaves on a base copy is ignored by
      `resolveLayerOpacity`. Medium to large — many readers expect `def.layer`
      switched.
- [ ] **Harvest bugs (freemap-v3-api `scripts/harvest-eli.mjs`).** Older than
      the move to the API, found in its review:
  - A map dropped after its grace period gets a new probe record without
    `failingSince`; the next run, reading main's `ids.json` where it still
    has its id, starts a new grace, the catalog matches main again and the
    workflow closes the PR that dropped it. A dead map is then never
    removed unless that PR is merged within its week.
  - `answered()` takes a 404 as alive for a WMS too, though a GetMap gives
    no 404 for an empty spot: a moved WMS stays without a countdown.
  - National sources' WMS layer names go into the query unencoded
    (`LAYERS=${layers.join(',')}`), then are decoded by `URLSearchParams`:
    a `+`, `&`, `#` or space in a name is mangled.
  - The probes fetch whatever host ELI or a national source names, from
    fm5, with plain `fetch`: a name resolving to a private address (or
    redirecting there) makes fm5 request its own services, and the result
    lands in the PR report. Give the probe the proxy's public-address
    lookup (`publicLookup` in the API's `wmsProxyHandler.ts`).
  - The workflow's "Restore the probe record" always takes fm5's cached
    `probe.json` over the committed one, even when a hand-run harvest
    committed a newer one: a recovered map's old `failingSince` comes back
    and a new failure drops it at once. Restore the newer, or merge by entry.
  - The PR body is the report verbatim, with ELI's names and attribution:
    an `@name` or `#123` in them notifies or cross-links on GitHub. Wrap
    names in backticks in the report.
  - `toWms` turns every `{placeholder}` into `x` before parsing but drops
    only the standard WMS parameters, so one in another parameter
    (`TIME={time}`, `DPI={dpi}`) stays in the base URL as `x`; `toLeaflet`
    refuses unknown placeholders, `toWms` doesn't.
- [ ] **A `layerLabel(def, m)` helper** for `layerName(def, m) ?? def.type`,
      hand-written at five sites — when one of them is next touched. The shortcut
      and menu/toolbar defaults stay inline: `effectiveShortcut` holds the part
      with logic, and the rest differ on purpose (`undefined` is "the default",
      `null` "none", and a new offline map starts with none).
- [ ] **A `maxZoom` below `MIN_MAX_ZOOM` stays in the account on the server.**
      `MaxZoomCompatSchema` raises it on every load, but nothing writes the raised
      value back: the preferences modal sends `maxZoom` only when the field
      changes. Harmless for this client; validate or migrate it in the API if
      another consumer ever reads the settings.
- [ ] **Offline maps of vector maps.** `cacheTilesProcessor` caches XYZ tiles
      only. Extend it rather than adopt
      [map-gl-offline](https://github.com/muimsd/map-gl-offline): that library
      owns one style in its own IndexedDB, which clashes with our merged style,
      `fmglyphs://` and the Cache API offline maps. Needed: tiles per source
      (TileJSON resolved, MapLibre's zoom, up to the source's `maxzoom`), style,
      sprites @1x/@2x, glyph ranges of every font in `text-font` expressions;
      `glyphProtocol`, the style and sprite loads read the map's cache. Answer a
      missing glyph range empty, not 404, or MapLibre drops the tile's labels.
      Decide which vector maps may be downloaded (third-party terms).

## Search / Photon geocoder (see [`doc/photon-geocoder.md`](./doc/photon-geocoder.md))

- [ ] **Report the duplicate hits upstream.** Photon answers with one OSM element
      more than once, and with a settlement twice over. Both come from Nominatim's
      model rather than from our index — komoot's own instance shows the same — so
      the fix belongs upstream, not in a filter of ours over the dump: - **A relation with two classifying tags is indexed twice.** Every Slovak
      cadastral community is `boundary=cadastral` **+**
      `place=cadastral_community`, and Nominatim keeps a row for each
      (`R2386490` → `place/cadastral_community` and `boundary/cadastral`,
      confirmed via `details.php?…&class=`). A `place` tag on
      `boundary=administrative` is absorbed instead, which is why towns come
      back once. - **A place node and its boundary relation both answer.** `N530544488` is
      the `label` member of `R1690324` (Košice); Nominatim links the two and
      returns only the relation, but the JSONL dump carries no
      `linked_place_id`, so Photon indexes both. Not the same as the closed
      [#95](https://github.com/komoot/photon/issues/95) (three Kraków
      relations differing only in `admin_level`, closed as a mapping issue):
      here the link exists upstream and is merely lost in export. - **A city's address names one of the districts it contains.** Photon
      addresses `R1690324` as _District of Košice IV_; Nominatim's own
      `lookup` answers _Košice, Košický kraj, Slovensko_ for the same object.
      So the address is taken from the feature's point somewhere in Photon's
      pipeline, and Košice contains four okresy — any single one is wrong. - **Every piece of a station answers separately.** `q=kosice&limit=30`
      returns 8 × `railway=stop`, 6 × `railway=platform` and 6 ×
      `railway=platform_edge`, all named Košice at postcode 040 22 —
      indistinguishable rows for one station. **`dedupe` does not cover this
      and is not meant to**: it works (`q=hlavna` collapses 25 rows to 14) but
      only for `osm_key=highway`, deliberately narrowed after
      [#367](https://github.com/komoot/photon/issues/367), where a greedier
      rule swallowed bus stops. Widening it is the open
      [#588](https://github.com/komoot/photon/issues/588), not a bug.
      `searchProcessorHandler` dedupes exact repeats by element id, which is the
      client's share of this; the rest wants reporting at
      `github.com/komoot/photon`. Every case above reproduces on
      `photon.komoot.io`, which runs the same 1.3.0 and the same 2026-08-08
      import, so none of it is our index.

## Drawing properties (`props` on points and lines)

- [ ] **Reconsider the carried-tag allowlist** (`CARRIED_TAGS` in
      `drawingPointActions.ts`). Ten keys is a guess at what's useful without
      making a bulk conversion produce an unsendable link; revisit once there's
      a sense of what people actually reference in labels.

## Panorama (`src/features/panorama/`, see [`doc/panorama.md`](./doc/panorama.md))

Shipped as an MVP: pick a viewpoint, 360° render, pan/zoom, peak labels, the
distance probe, a premium quality tier. What it does not do yet is issues under
`area: panorama`; the cleanups it left behind stay here:

- [ ] **The dev server's own freeze makes the panorama hard to work on.** A
      render landing blocks the main thread for ~5 s under `pnpm start` — the
      JS heap goes 367 MB → 1534 MB across one React commit — while the same
      render in a production build costs 10 ms of React work at a 36 MB heap.
      Unminified React and Redux DevTools retaining a state snapshot per action
      are between them the whole of it. Worth knowing before chasing a panorama
      performance report: **measure a built bundle**, or the numbers are the
      tooling's, not the app's. `devTools: true` in `store.ts` is unconditional,
      so a user with the extension installed pays the same on the live site;
      gating it on the dev build would take that away, at the cost of not being
      able to inspect a production session.
- [ ] **`fadeToSky` could live on the stop.** The wire takes `'sky'` as any
      stop's colour; the client models it as a gradient-level boolean meaning
      "and the last one", which `previewStops`, `storedStops` and
      `gradientRequest` each re-derive. A `{ pos, color, sky? }` stop keeps the
      UX exactly as it is — the retained colour is what unticking restores — and
      makes a mid-ramp sky representable. It does not remove the picker
      round-trip: `SKY_COLOR` still goes out and comes back as a real colour.

## 3D terrain model (`src/features/terrainModel/`)

Planned work is in issues under `area: terrain-model`; what stays here was
weighed and set aside:

- [ ] **Simplification without the 2M point cap.** Delatin holds its mesh in
      plain JS arrays, so `SIMPLIFY_MAX_SAMPLES` halves a premium grid as soon as
      simplification is on (4.3 m becomes 6 m). Simplify in blocks instead,
      bounding memory per block and keeping the full grid. The seams are the
      trap: neighbouring blocks agree on their shared edge's points only by how
      Delatin breaks ties, so a triangle side on a seam must be split at the
      points the neighbour kept, or the STL is not watertight. Only premium
      models with simplification on gain from it.

## Map export to image/document (`src/features/mapToDocumentExport/`)

- [ ] **Export stays disabled if the export prices never load.** A remembered
      raster background keeps `backgroundPending` true while `useExportPrices()`
      is null, with no message; a failed `/downloadableMaps` should count as
      settled (the background as gone).

## Terrain shading (`terrain.tiles.freemap.sk`)

- [ ] **Bound the unread elevation of browser shading.** `shadingStore.ts`
      never evicts a tile the map hasn't read yet (`unread`), and only tiles in
      view are read, so one that loads and leaves the view between two frames
      stays (0.27–0.6 MB) until the layer goes. Long fast panning can so pass
      `DRAWN_BYTES`. Evict the oldest unread ones past a cap.
- [ ] **Keep shading exports off the interactive workers.** An offline export
      of `h` (freemap-v3-api `downloadMap`) renders every tile on the same
      per-CPU pool as on-screen shading, 8 at a time, so a large export slows
      the map for everyone. Give export requests a lower priority or their own
      small pool in terrain-tiles, or lower the API's concurrency for `h`.
- [ ] **Key the global model `_` in `/licenses`**, as the outdoor renderer
      does. The API's credit line recognises terrain-tiles' fallback only by
      its id (`GLOBAL_KEYS` in freemap-v3-api `tileAttribution.ts`), so a
      renamed model would sort among the national ones.
- [ ] **Derive `opaque` on the API instead of trusting the client.** The
      shading export picks JPEG vs PNG and base map vs overlay from the
      client's flag (`isOpaqueShading`); a wrong flag exports black where the
      shading should show through. Needs parsing the spec, or terrain-tiles
      saying whether a shading is opaque.

- [ ] **Delete the tilesets the shading layers no longer read**, once this all is
      deployed: `dem-sk.mbtiles` and `dem-cz.mbtiles` (the old `y`/`z` sources,
      ~1.2 TB), `dmr5-shading.mbtiles` (`5`) and `cz-shading.mbtiles` (`8`) in
      `/fm/storage1/tilesets` on fm6, plus the `parametric-shading`,
      `dmr5-shading` and `cz-hires-shading` vhosts and their
      `/fm/storage-offsite/tilesets` copies. `sk-dmr-hires.mbtiles` (`7`)
      stays until the lidar-rendered Slovak source replaces it.
- [ ] **Rebuild `at.tif` at z17 if fm6 runs short of space.** It is 1 m data
      at z18 (~600 GB); z17 is about a quarter of that and only slightly less
      sharp. `pl.tif` is z17 for space alone and could go to z18 once there is
      room (~2.5 TB).
- [ ] **Finer Austrian Länder as their own sources.** `at` is the nationwide
      1 m ALS DTM; Tirol (statewide 0.5 m GeoTIFF mosaic, tiris) and
      Oberösterreich (0.5 m) publish finer ones, Vorarlberg a laserscan model
      of unconfirmed resolution. Each would go in at z18 ranked above `at`, as
      `ch` is, with its credit added to elevation-sources.
- [ ] **Italian regional DTMs as their own sources, ranked above `it`.** `it` is
      the IRPI-CNR HR-DTM at z15, de-blocked and de-rippled. Its Alps are
      pixel-doubled TINITALY 10 m, because the full-coverage regional sets
      were never used (inputs: Table 1 of EarthArXiv preprint 12152). By gain
      for effort: 1. Trentino: 0.5 m lidar, CC BY 4.0, a plain directory listing
      (`siatservices.provincia.tn.it/stemdata/2014_lidar_dtm_asc/`, ~194 GB ASCII). 2. South Tyrol: 2.5 m province-wide, CC0, WCS (`geoservices9.civis.bz.it`). 3. Piedmont: ICE 2009–11 5 m lidar, CC BY 4.0, WCS on `geomap.reteunitaria.piemonte.it`. 4. Friuli-VG: RAFVG 2017–20 0.5 m, CC BY 4.0, Eagle.fvg downloads. 5. Emilia-Romagna: RER 0.5 m, WCS, ~64% of the region so far. 6. Aosta (lidar, per-tile app) and Veneto (5 m lidar, per municipality).

      Also watch the MASE PNRR 0.25 m national reflight: it would cover
                                  Lombardy, the Apennines, Sardinia and the South, which have no usable
                                  regional lidar. Unverified: Aosta's resolution, Veneto's CRS, which
                                  parts of E-R are covered, and some licences.

- [ ] **Slovakia from lidar points at z18**, replacing `sk.tif` and then `7`:
      `laz2geotiff xyz` (ground only, relative gap rule), the two-pass membrane
      `fill` with `--reach`, clipped by an official ÚGKK border (not OSM), the
      way Czechia was built.
- [ ] **The other 13 German states**, one source each (`de_<state>`, keyed by
      their elevation-sources directory) at z17, ~650 GB. Their 1 m DGM1 is
      already in `/fm/storage2/dtm` on fm6; Bavaria, Baden-Württemberg and
      Hessen went first by Matomo visits.
- [ ] **Hungary**: the most engaged audience without terrain (Matomo), but no
      open national DTM is known. Look for one.
- [ ] **France from IGN LiDAR HD**, mountains first. RGE ALTI (on fm6) is
      only ~5 m in the mountains; the 0.5 m LiDAR HD MNT is published for all
      of the Alps, Pyrenees, Corsica and the Vosges (Etalab 2.0). No bulk
      download: the WFS index `IGNF_LIDAR-HD_METADONNEE:metadata` on
      `data.geopf.fr` gives each 1 km tile's `url_mnt` (2000×2000 Float32
      GeoTIFF, EPSG:2154), ~40 req/s. Alps + Pyrenees ≈ 76k tiles, ~1.2 TB raw;
      recompress as they arrive. Corsica is IGN78, lakes and military zones
      are nodata. Sample z17 vs z18 first. The rest of France can come from
      RGE ALTI at z15 below it, re-interpolated with a cubic spline where its
      5 m lattice shows (bilinear facets otherwise shade as squares).

## Route planner: stops and schedule (`src/features/routePlanner/`, `src/features/weatherForecast/`)

Stops on inner waypoints (a pause, or nights and the time to go on), the
departure, and `schedule.ts`'s timing are in:

- [x] **Departure on the start marker's toolbar** (and the Start menu's
      Departure time), with arrival/leave times on the other waypoints.
- [x] **Shaping points** (`model/shaping.ts`): an inner waypoint of a route in
      order that only steers it — a ring with no number, stop or times, its legs
      joined into one stretch (tooltips, map items, _This segment_), left out of
      the exports' waypoints, dropped by Optimize order, `~s` in `points=`.
      Dragging the route line adds one; the point's toolbar toggles it. One
      the route turns back at is yellow (`turnBacks`), with a tooltip saying so.
- [x] **Itinerary in a docked panel** (`RoutePanel`): one toolbar button
      and one panel with an **Itinerary | Weather** switch under a shared
      departure field. The panel is route state (`panelOpen`), not a selection,
      so a row selects its waypoint or leg and the panel stays open beside it.
      Rows are the real waypoints (`model/itinerary.ts`) and the legs between
      them; **Turn-by-turn** lists each leg's maneuvers (`model/maneuvers.ts`).
- [ ] Itinerary later: a waypoint row's weather icon and temperature at its
      arrival (premium), from `useForecast`; whether the finish's label shrinks to
      two lines (distance · duration, arrival) now that the panel holds the rest.
- [x] **Departure is on or off** — the 🕒 label toggles it (on: the next
      quarter hour); off, no clock times and no weather along the route. No "Now".
- [ ] **Arrive by** on the finish, working the departure out backwards
      (overnights make it non-trivial; public transport needs it).
- [ ] Later on the same schedule: GPX export with times; public transport.
- [ ] **Clocks across zones**: the point forecast shows the place's zone, but
      the departure, the route's weather rows and an event's times show the
      browser's. A visitor from another zone sees an event card's highlighted
      hours an hour off its stated start. Switching means the departure picker
      and the events' dates too, not just the rows.
- [ ] **15-minute charts**: Open-Meteo's `minutely_15` gives the first ~2 days
      in quarter hours for central Europe (ICON-D2). The API asks only `hourly`;
      the charts would take the finer steps where they exist and show them
      zoomed in, as hourly bars replace 3-hour ones now.
