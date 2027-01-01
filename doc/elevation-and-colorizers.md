# Track data: import, elevation, colorize, export

How imported/recorded/planned tracks acquire elevation, get colorized, and round-trip
through file formats. One shared elevation-acquisition layer and one shared colorizer
layer feed every consumer — **routePlanner**, **dataViewer**, **tracking**, and
**export** — so changes belong in the shared modules below, not per-feature.

Guiding principle: **gaps are the honest default; enrichment is opt-in.** Elevation is
filled automatically only where intent is unambiguous (a planned route, where the
router's DEM ≈ ours); imported tracks of unknown provenance are prompted before their
recorded elevation is touched. A missing value renders as a gap (split polyline, grey
`NO_DATA_COLOR`), never as a guessed `0`.

## Shared elevation acquisition — `src/shared/elevation.ts`

All elevation reads go through the batched `/geotools/elevation` endpoint via three
functions (each has authoritative JSDoc — read it before changing behavior):

- **`fetchElevations(latLons, getState, cancelActions?)`** — one POST for a batch of
  `[lat, lon]` pairs; returns one `number | null` per pair (`null` = API has no data),
  in input order. Empty input → no request.
- **`enrichElevations(features, 'missing' | 'all', …)`** — returns _copies_ of
  `LineString` features with `z` filled. `'missing'` fills only coords lacking a `z`
  ordinate; `'all'` overwrites every `z`. Never mutates input; `'missing'` with nothing
  to fill returns the input array as-is (no request). This is the LineString-feature
  path used by routePlanner/dataViewer.
- **`densifyAlong(feature, …)`** — inserts intermediate points (≈2 px, between 1 m and
  100 m spacing, via `@turf/along`) into segments long enough to draw as a coarse
  straight line, then
  DEM-samples _only_ the inserted points (existing vertices keep their elevation). A
  dense line is a reference-equal no-op. **Drops `coordTimes`/`coordinateProperties`**
  (can't be interpolated) — so its output is render-only, never exported. The 1 m floor
  (`FINEST_DEM_METERS`, the grid of the finest model the API serves) matters on short
  routes, where 2 px/sample would otherwise ask for sub-metre spacing: that buys no
  detail, only the model's own quantization drawn as steps and hundreds of points for a
  couple of hundred metres.

GraphHopper returns per-point elevation inline using `0` as its no-data sentinel,
normalized to 2D per-coordinate on the way in.

### Render-only densified geometry (never exported)

Densification exists purely so charts/colorize don't draw straight DEM-ignorant
segments. The densified line is cached as a _derived_ slice field, distinct from the
real geometry, and is never serialized:

- **dataViewer**: `renderTrackGeojson` (vs. `trackGeojson`), from
  `src/features/dataViewer/model/renderLines.ts`. **Any line but a recording** (drawn, a
  converted route, a plain import) is drawn from the terrain model throughout, at its
  vertices **and** densified between them, whatever it stores and whatever was chosen:
  its values are a router's or a file's, which would step against the samples at every
  vertex. A **recording** (`isRecording`: a line with per-point data such as times) keeps
  its measurements: the elevation choice fills its gaps (_fill missing_, _override all_) —
  filling adds no points, so its channels stay — and only after an override is it
  densified, which drops them.

  The copy is kept **per line**, against the line's geometry (which a restyle leaves
  alone, so renaming or recolouring costs nothing), under what it was built for (a
  recording's depends on the choice, or on its own _override all_ this session,
  `markOverridden`), so an edit costs only the line whose shape it changed: every other
  line keeps its copy, republished at once with its current properties. Lines are fetched only while something
  shows their elevation (`shownLines`: every line under an elevation colorize, the active
  one for the chart or the info panel), all lines of a build in **one** request
  (`densifyGeometry` inserts the points, `enrichElevations` fills them). The copy's
  credits are stamped on each line drawn from the terrain — every model that answered
  its build, so a batch over several countries credits each line with all of them —
  never on a recording left as it is. `dataViewerRenderProcessor` republishes on any change and fetches what the shown
  lines lack once edits settle; the chart's resolver fetches the active line itself and
  falls back to the stored line when that fails.
- **routePlanner**: `renderGeojson` via `ensureRouteRenderGeojson`. A planned route has
  no recorded measurement, so for **premium** the router's own (different-DEM,
  shape-point-density) elevation is ignored for rendering: `enrichElevations('all')`
  overrides every vertex from our DEM, then `densifyAlong` adds DEM points. Everyone else
  keeps GraphHopper's elevation, fills only what lacks it, and isn't densified — so the
  free tier never loads the elevation service. `alternatives` keep GraphHopper's
  elevation so export and the drawn route/distances are untouched. Because the two
  variants differ, `authSetUser` drops the cache and re-runs
  `routePlannerColorizeProcessor` — signing in or buying premium in the same session
  otherwise keeps the line built for the previous status.

  It is cached in **two steps**. `sampledGeojson` is what the requests above buy;
  `renderGeojson` is that line with structure levelling and `smoothElevation` applied,
  which are pure. So `elevationSetSettings` drops only the second and re-derives without
  a request, and `authSetUser` drops only a line this session sampled — one carrying
  `saved: true` came with a map document and stands for whoever opens that map. That is
  what a saved map stores (see `savedRoute.ts`), so a route opened offline has a full
  profile and still follows the live smoothing preferences.

  `useRouteProfile`/`useRouteHeights` (`hooks/useRouteProfile.ts`) ask for it only while
  something shows the figures: the readout at a place on the route's line
  (`RouteLineReadout.tsx`, while the chart isn't on the route), a hovered point's tooltip,
  the open itinerary. Until it arrives they read the router's elevation, levelled and
  smoothed alike (`routeProfile.ts`).

Consumers read `renderTrackGeojson ?? trackGeojson` (`Overlays.tsx`,
`DataViewerDetails.tsx`). The chart path awaits `buildLines` for its line first.

### Bridges and tunnels — `src/features/routePlanner/model/structureElevation.ts`

A DTM has bridges removed and mountains intact, so the profile of a routed line dives to
the stream bed under every bridge and climbs over every tunnel. The fix uses the router's
tagging rather than spike detection, so genuine narrow terrain detail is never at risk:
the GraphHopper request asks for `details: ['road_environment']`, and `fromGraphhopper`
clips its `bridge`/`tunnel` intervals onto each `Step` as `structures` (indices into the
step's own coordinates).

`ensureRouteRenderGeojson` then:

1. `flattenLevelledSpans` merges legs/steps into one coordinate list (dropping the vertex
   consecutive steps share) and converts the structure ranges into **spans in metres along
   the line** — a structure split across a step boundary is rejoined here;
2. `levelSpans` runs **after** `densifyAlong` and lays a straight line across each span.

The line covers the span's **own end samples**, not just what lies between them: a short
bridge on a long route often has no sample strictly inside it (the densification step
scales with route length, up to 100 m), so the whole notch _is_ those two ends. Its
anchors come from one sample further out again, each the **median** of the samples within
10 m — but never fewer than three, since on a long route they can be 35 m apart
(`anchorElevation`). A single sample sitting metres off the road at a portal or an
abutment would otherwise tilt the entire span.

Rather than replacing the terrain outright, the line is **clamped** against it: a deck is
never below the ground it spans (`Math.max`), a bore never above it (`Math.min`) — which
is why `LevelledSpan` carries the `kind`. That is what makes reaching past the mapped
ends safe: beyond the real structure the terrain is already on the right side of the line,
so nothing changes there.

Metres, not indices, because densification renumbers every point but leaves distances
along the line alone — and it must run last, since the inserted points are DEM-sampled too
and would otherwise put the notch straight back inside a long bridge. It applies on the
free tier as well (GraphHopper's own DEM has the same holes) at no request cost. Only
`renderGeojson` is affected; exports keep the router's raw elevation.

**A third kind, `unrouted`, is not a structure.** Where routing fails, the result carries a
straight `mode: 'error'` leg between the waypoints so the map has something to draw, and
the DTM happily reports every ridge that line crosses — as a profile, as ascent, and as
colorize. `flattenLevelledSpans` emits those legs as spans too, and they are the one kind
levelled **without** the clamp: clamping a straight line up onto a 2500 m ridge would
restore the exact fiction being removed. The same spans are what `routeColorizeFeatures`
cuts the colorize line at, leaving one feature per routed run so the red dotted line — the
only thing still saying routing gave up there — is not painted over. A partly-failed route
therefore colorizes as several features, which per-feature-normalized modes scale
independently and the legend declines to label; that is the honest reading of two runs
with a hole between them.

**OSRM routes** (`car-osrm`/`bike-osrm`/`foot-osrm`) keep the artifacts: the OSRM route
response carries no bridge or tunnel data at all (only name/ref/mode/intersections), and
this correction is deliberately limited to what a router states outright.

### Spikes and culvert ditches — `src/shared/elevationSmoothing.ts`

`smoothElevation` runs two passes over what no router can flag, despiking first so the
fill's depth test reads clean values:

**`despike`** — a running median over `elevationSettings.despikeWindow` metres. Where a
way is digitised a few metres off the road it describes, the terrain model answers with
the bank or rock face beside it, and those excursions go _up_ as often as down — the
fill-only pass below can't see them. A median drops an excursion narrower than half the
window outright and leaves a slope exactly alone, where averaging (what the colorizers do
to their own values) would only spread a 13 m spike into a 13 m bump; a road profile has
no genuine one-sample summit to lose. The window shrinks symmetrically near the ends, or
the first and last points slide off a plain slope. A `smoothValues` average over _half_
that window follows: a median outputs one of its own input samples, so it can only jump
between them and leaves the profile in flat steps — the shorter average rounds those off
without letting the spikes back in.

**`closeNarrowDips`** — the ditches a terrain model adjusted for hydrology digs through
the road at every culvert, filled by **grayscale morphological closing** (a running maximum then a running minimum, `closeNarrowDips`), which is the
identity on everything wider than its window — slopes, ridges and broad valleys come back
bit-for-bit — so unlike an averaging filter it can't erode genuine terrain detail. It also
only fills _downwards_, so a narrow summit is never clipped. Only a run whose deepest
point clears 1 m is taken, and a run's ends sit at zero residual, so the result stays
continuous. The closing detects the dip; the fill itself is a straight line between the
points either side of it, since that's the road surface. (Substituting the closing's own
values instead fills only to the _lower_ of the two rims, which reads as a flat shelf
ending in a step wherever the rims differ.) The closing still bounds the fill from below,
so no point is ever pulled down.

Both compose with the colorizers' own smoothing rather than fighting it: `smoothSeries`
(`colorize.ts`) low-passes the _values_ along the path, and it reads the same render
geometry — so the order is impulse removal first, generalization second, which is the
right way round. The **elevation** colorizer therefore has no fixed baseline span of its
own (`featureSmoothingSpan(0, …)`); it smooths only by zoom, to stop detail finer than a
few pixels reading as color noise. A second fixed window there would paint less terrain
on the line than the chart beside it draws. **Steepness** keeps its
`DEM_RESOLUTION_METERS` baseline — that one is the distance slope is measured over, not
smoothing.

Its window is `elevationSettings.ditchFillWindow` (metres, `0` = off; see below). It can
stay small — 25 m by default — precisely because the wide structures are already handled
exactly by the router's data; that is what keeps the heuristic's false-positive risk low
in difficult terrain.

Neither pass rescues a way digitised into a riverbank next to a 1 m terrain model: those
excursions are tens of metres wide _and_ tens of metres tall, and a window that big
flattens real terrain. The honest fix there is to move the way in OSM.

`smoothElevationSeries` is the single entry point for both passes, so every consumer of
terrain-model elevation applies them in the same order: `ensureRouteRenderGeojson` (after
`levelSpans`), dataViewer's `renderLines.ts` (on the lines it draws from the terrain
model, and on recordings only after a server elevation override), and the elevation chart's own
`processorHandler.ts`, which samples a drawn line or a measurement straight from the API.
Never on recorded altitude — these correct a terrain model, not a barometer — and never on
anything exported.
`runningExtreme` pads the series with its end values over a window's worth of distance —
a truncated window at either end would otherwise raise the first and last points of a
plain slope.

### Elevation settings — `src/features/elevationChart/model/settingsReducer.ts`

One persisted `elevationSettings` slice governs every elevation read and the profiles
derived from it, rather than a pref per consumer:

- **`despikeWindow`** — the median window above, in metres; `0` disables it.
- **`ditchFillWindow`** — the closing window above, in metres; `0` disables it.
- **`gradeWindow`** — the stretch, in metres, the steepness readout on the elevation
  chart's active point is averaged over (`gradeAt` in
  `src/features/elevationChart/grade.ts`); `0` measures across the segment the active
  point stands on. It corrects nothing — it is read off the already-drawn profile
  points. The window is centered on the active point's own distance and its ends are
  interpolated between the samples they fall between, so it is exactly the length asked
  for and slides with the pointer. Snapping the ends to samples instead — or centering
  on the sample nearest the point — makes the readout a coarse step function on a
  profile whose samples are far apart (a hand-drawn GPX, with a point only where the
  slope changes), and one that never reaches the grade the slope actually has.
  The out-of-band value `GRADE_WINDOW_WHOLE_LINE` (`-1`) asks for an unbounded window,
  so the readout spans the whole stretch the point lies on (ends and elevation gaps
  still stop it) and reads the same wherever on it the pointer is. Consumers pass the
  stored value through `gradeWindowMeters`, which turns that sentinel into
  `Infinity` — the only thing `gradeAt` itself knows about. `MapPreferencesModal` puts
  it on the slider's top notch, one step past the 200 m maximum, converting in both
  directions around the control.

Which terrain model answers is not among them: every read presents the account, so premium
decides it (see _Crediting the terrain model_ below), for profiles and exports alike.

The first two invalidate the derived caches (`routePlanner.renderGeojson` —
but not the `sampledGeojson` under it, so a route re-derives without a request —
and `trackViewer.renderTrackGeojson` clear on `elevationSetSettings`). `routePlannerColorizeProcessor`
and `dataViewerRenderProcessor` rebuild them (the latter re-smoothing its per-line copies
without a request), which has to happen whether or not the
chart is open — an active elevation/steepness colorize reads the same cache. An open chart
additionally redraws through `elevationChartProcessor` (see _What the chart shows_ below).

`gradeWindow` shares the same `elevationSetSettings` action but must do none of that, so
every one of those five consumers gates on `affectsElevationSmoothing(payload)` rather than
on the bare action. `MapPreferencesModal` accordingly dispatches only the keys the user
actually changed.

That predicate lives in `settingsReducer.ts`, next to the settings it reads, and not beside
the action it tests: `RootAction` is a union built from every export of the `model/actions`
modules, so a plain function exported from one widens that union with its return type and
breaks type narrowing across the store.

The UI is an _Elevation profile_ group in `MapPreferencesModal`, reachable from a gear in
the elevation chart's own toolbar.

### Crediting the terrain model — `src/shared/elevationSources.ts`

**The API resolves its own credits.** A read asks for them (`?sources=1`) and gets back both
the models that answered, as tokens, and the attribution entries to display — so a dataset
added server-side is credited without a release here, and nothing in the app has to hold a
copy of what the API serves. What stays here is what the API can't answer for: whether the
reading is worth a decimal (`hasSubMeterPrecision`, off the tokens), and GraphHopper's own
elevation, which never went through the API at all.

**The tokens go no further than the point readout.** `objectDetailsProcessor` and
`measurementProcessor` take them off the collector and put them in the toast's payload
(`ElevationReading.sources`), where `ElevationValue` calls `hasSubMeterPrecision` on them.
Nothing carries them to the chart, onto geometry, or into the store — the credit travels
alone.

The one place that names coverage before any read has happened — the country list behind the
premium offer and the elevation prompt — comes from the API itself: `useDtmCountries` reads
`GET /geotools/elevation/sources` (the source names a read would report, remembered in
`localStorage`) and keeps the national models' — two- or three-letter area codes (`sk`, `en`,
`wls`), not a model id such as `sonny`, whose patchwork falls back to SRTM unannounced. It names no model — a read credits whatever the
API reports for the points it answered. Until the list arrives, the phrase shows no tooltip.
`Intl.DisplayNames` names countries alone, so a code for part of one is named through
`dtmAreaNames`.

Which model answers depends on the read, not only on the place: a **premium** read gets the
national models and GEDTM30 past their borders, while a **non-premium** one is answered from
**SRTM everywhere**. So a non-premium profile has exactly one source to
credit, known without waiting on coverage, and the upsell gem always applies to it.

`hasSubMeterPrecision` gives the point readout a decimal when every token is such an area
code, since those are the LiDAR-derived national models. Any other model is reported under its
own id (`gedtm30`, `srtm`, `sonny`), which fails that test — so a model the API gains and
we've never heard of withholds the decimal rather than claiming it off a 30 m grid.

GraphHopper serves its own elevation from **Sonny's LiDAR DTM**, which no read of ours
reported, so the `sonny` provenance appends `SONNY_ATTR` to the credits the API gave.

That model also weights the graph, so it shapes **every** GraphHopper route — including a
premium one, whose profile is re-read from the national models and so never names it. Its
open licence is met the other way round: `useRoutingAttributions` in `Attribution.tsx` adds
`SONNY_ATTR` to the map's attribution list whenever a GraphHopper route or isochrone stands,
which is also what `useResolvedAttributionText` bakes into an exported map — there only when
the route is among the exportables, since that credit belongs to the drawn route.

The same hook adds `OSM_DATA_ATTR` for any standing result (a route is OSM-derived whatever
layer is drawn under it, and an aerial base credits nothing else) and `OSRM_ROUTING_ATTR`
where OSRM answered. All three dedupe against the layers' own copies in `categorize`. Only
the last is `type: 'routing'` — the credits above it are for _data the route is derived
from_, whereas `routing` names the service that answered, and the GraphHopper behind it is
ours to run rather than anyone's to credit.

A multimodal route is asked of both routers leg by leg, so one GraphHopper leg earns the
credit whatever the default transport is. `legTransports` is the single reading of that rule
— the find-route handler segments its requests by it — because two copies of it would drift
into crediting the wrong router.

**Nothing is derived from the viewport.** With no tokens the credit is empty and the line is
simply absent: `state.map.countries` is only a proxy for where the samples were (it
over-credits a zoomed-out view), and deriving from it means keeping a copy of the API's own
model choice — which countries it holds, what premium changes — here to rot. "We don't know"
is an honest state; a plausible guess isn't. The one cost is deploy skew: a frontend running
against an API without `?sources=1` shows no credit at all, so ship the API first.

Not every profile is ours to credit, so a target's resolver returns an
`ElevationCredit` — a provenance plus, for `terrain-model`, the credits — since only the
feature being charted knows what sampled it:

- **`terrain-model`** — a drawn line or measurement resampled from the API, a premium route
  (every vertex overridden), a manual/OSRM route (the router returns no elevation, so
  `enrichElevations` fills all of it), or a track the user had **overridden**
  (`elevationDecision === 'all'`, via `elevationCredit` in dataViewer).
- **`sonny`** — GraphHopper's own elevation, kept on the free tier, read from Sonny's
  LiDAR DTM.
- **`recorded`** — a GPS recording, an imported file, or a track merely gap-filled: a
  measurement no terrain model answered for, credited to nobody.

Past two credits none are written out: the footer shows the label and their count, which
opens the whole list in a toast (`tooManyElevationSources`, `useShowElevationSources`, and
the `elevationSourceList` message, which renders `ElevationSourcesList`). The readout's ⓘ
does the same on click, a tooltip being unopenable. **Naming a few of them would be the wrong
shortening** — each entry is listed because a licence asks for it, and `attributions` is
order-stable but not ranked, so any subset both under-credits the rest and reads as a
ranking the wire format doesn't carry. The list is dataset-scoped rather than point-scoped,
so a single point in Germany draws all 18 of Sonny's German credits. Note this is
the `terrain-model` path: `provenance === 'sonny'` is GraphHopper's own elevation,
which our API never reported, so it yields the one `SONNY_ATTR` line and never
reaches the threshold — the very gap `TODO.md` records.

`useElevationSources(provenance, reported)` turns the provenance and the reported credits
into the defs the chart links under its toolbar (with a `PremiumGem` for non-premium users) and `ElevationValue`
names in its ⓘ tooltip. A point readout is always `terrain-model` — which is why
`measurementProcessor` reads it through `fetchElevations` rather than its own request, so
the model the tooltip credits is the one that answered.

`ElevationSourcesCredit` is the names (or their count) with the gem, shared by the chart's
footer and the **Elevation source** row of a line's More info (`DataViewerDetails`), which
takes its credits from `elevationCredit`, as the chart does. A line credited to nobody says
there only whether its elevation is recorded.

`ElevationValue` (`src/features/elevationChart/components/`) is that readout — spinner,
em dash for no data, or the value with its source tooltip (`ElevationSourcesInfo`, also
used by the details toast's terrain facts) and premium gem. The gem is left out for a
non-premium reading off a national model — `ElevationReading.national` where the reader
knows it (the terrain service, whose codes such as `de_by` name regions), else
`hasSubMeterPrecision` of the API's tokens: there is nothing finer to offer. Two toasts show
it: `ElevationInfo` (the measurement readout, which adds coordinates and tile links) and
the search/objects details toast, whose `objectDetailsProcessor` reads one point of the
selected feature once the details are already on screen — a line at its midpoint, anything
else at the centre of its geometry — and drops the line rather than raising an error when
the read fails or the feature carries no geometry at all. It reads nothing for a feature
reaching further than `MAX_ELEVATION_EXTENT_M` (200 m, taken as the bbox diagonal by
`resultExtentM`): a street, a railway route or a whole forest has no single elevation, so
the line is left out rather than naming one arbitrary point of it.

For a peak or saddle node, the same processor also fetches the terrain service's
`/peak/{id}` or `/saddle/{id}` (`objects/model/terrainFacts.ts`). Its `ele` — read at
the summit or saddle point it found near the node, since OSM nodes are often off them —
replaces the API's reading at the node, labelled _Summit_ or _Saddle elevation_ rather
than _Elevation_, with no premium offer (it is a fixed point, not a precision tier) and
its `ele_source` codes credited through the terrain `/licenses` dictionary. Only a point
the service trusts counts — a `found` or `weak` summit, a `found` saddle — and for
premium only one off a national model, premium's own reading at the node being national.
Where that point lies 3 m or more from the node, a line under it says how far; the toggle
that marks it is offered only where the service moved the geometry onto it (a `found`
point on national data). The API read runs alongside and stands, as plain _Elevation_,
wherever the service's does not.

#### The `?sources=1` contract

`POST /geotools/elevation` answers the bare `(number | null)[]` array as it always has.
**Only** with `?sources=1` does it answer an object instead:

```jsonc
{
  "elevations": [612.3, null], // exactly the array the plain form returns
  "sources": ["sk", "at", "gedtm30"], // union over the whole batch, any order
  "attributions": [{ "name": "DMR 5.0: ÚGKK SR", "url": "https://…" }],
}
```

A token is either a **lowercase ISO 3166-1 alpha-2 country code**, meaning that country's
national high-resolution model answered for at least one point, or the **model's own id**
for one that isn't country-scoped (`gedtm30` for a premium read past the national borders,
`srtm` for a non-premium one) — so length alone tells the two apart, and a new national model
needs no new vocabulary. Duplicates are tolerated; points the API has no
data for contribute nothing; an empty array is valid. The parameter belongs in the cache
key, which a query parameter is by default.

`attributions` is a flat, order-stable, de-duplicated list of every credit to display. It is
**not index-aligned with `sources`** — one token can carry several credits (`be` is
Wallonia's model and Flanders') and another none — so never zip the two.

The API populates it for **every** model it answers from, the global `srtm` and `gedtm30`
included, so the app holds no fallback credit of its own and none should be added back: a
second copy of the licence text here is exactly what this arrangement removes. A Sonny
source credits Sonny _and_ each national agency his readme lists, so the list runs long —
18 entries for a point in Germany, 20 for a route across it — with duplicates collapsed
server-side, so Sonny is named once however many countries a line crosses.

`ElevationsResponseCompatSchema` accepts the bare array, the object without `attributions`,
and the full object, so an API that ignores the parameter or predates the field credits
nothing rather than failing to parse. The frontend asks for the credits **only where it
shows them** — `fetchElevations` appends the parameter exactly when an `ElevationCredits`
collector is passed — so export fills and the like neither pay for it nor fragment the
cache.

#### Getting the credits to the chart

`fetchElevations` / `enrichElevations` / `densifyAlong` take an optional `ElevationCredits`
collector (`newElevationCredits()`) — a token `Set` and an attribution `Map` keyed by
content — that they add to, so a line built from several reads accumulates the union without
listing a credit twice. `creditedAttributions()` reads the credits back out in the order
they were first reported. Getting that union to a chart opened later takes two mechanisms,
because the two caches expire differently:

- **Stamped on the geometry** — `ensureRouteRenderGeojson` and dataViewer's
  `renderLines.ts` put the credits on the render feature as `fm:elevationAttributions`
  (`withElevationAttributions` / `readElevationAttributions`). The render line is cached, so
  on the second chart open the sampling doesn't happen again; carrying the credit _on_ the
  cached object is what makes it survive, and makes drift impossible. Stamped **only** on
  render-only geometry — never by `enrichElevations` itself, which also writes into the
  exportable `trackGeojson`.
- **`trackViewer.elevationAttributions`** — the override's `enrichElevations` writes into
  `trackGeojson`, which can't carry the stamp, and what answered can't be recovered from the
  densify either: `densifyAlong` inserts nothing into a dense recording, so it makes no
  request at all. Without this field the _normal_ "Override all" case would credit nothing.
  It tracks `elevationDecision` — set with it, emptied with it.

A stamp is read back off a saved map, so `readElevationAttributions` validates it: a
malformed entry is dropped on its own, a malformed list credits nobody, and a `url` that
isn't `http(s)` is named without a link rather than rendered as one — the chart's footer
turns each credit into an `<a href>`, and a shared map is writable by others.

`elevationCredit(trackViewer, drawn)` unions the two for dataViewer's three chart
dispatchers; routePlanner's reads the stamp directly. The chart's processor then unions the
credit with whatever its own sampling collected (the drawn-line/measurement path) into
`elevationChartSetElevationProfile`.

A map saved **before** the API resolved its own credits carries only the old
`fm:elevationSources` tokens, which nothing resolves any more, so its chart credits nobody —
the same state as a read against an API that reports nothing.

### Reading the chart — gestures in `ElevationChart.tsx`

The panel's own state is one `{ from, to }` pair: the visible stretch of the distance
axis as **fractions** of the whole, so a re-route keeps the same part in view (a new
`elevationChart.target` resets it). Everything else is derived — `mapX`/`unmapX` and the
tick step read the fractions, and the profile is clipped to the plot because it runs past
both edges once zoomed. Zoomed in, a thin two-rect bar says where that window sits; it is
drawn 4 px above the plot, inside the clearance `LABEL_GAP` already keeps for the waypoint
labels, so it needs no room of its own. Two things deliberately don't follow the window: the **elevation
range** stays the whole profile's (a scale that followed the zoom would make two readings
of one chart incomparable, and the min/max lines would name a local pair), and the x-axis
**label precision** follows the tick step instead — `xStep` is computed outside the memo
only because the formatter picking decimals off it is a hook; at a fixed one decimal a
zoomed-in axis reads `2,9 2,9 2,9 3,0 3,0`.

One transparent `<rect>` over the plot owns every pointer: a wheel or a two-finger pinch
zooms about the place under it, a one-pointer drag pans **while zoomed** (unzoomed there is
nothing to slide, so it scrubs as a hover does), and a press that goes nowhere is a click.
The wheel listener is attached by hand — React registers `wheel` passively, so the page
would scroll too. Same shape as the panorama viewport (`PanoramaView.tsx`), which is worth
comparing before changing either.

A **marked stretch** (`elevationChart.range`, metres along the profile) lives in the store
rather than in the panel, because the map draws it too
(`ElevationChartActivePoint.tsx`) and `elevation-chart-range=` carries it. While an edge is
being dragged the panel holds a _draft_ instead and commits on release: the committed one
rewrites the URL, which is not a thing to do once per pointer move. One anchor ref serves
both gestures — creating anchors where the drag started, dragging an edge anchors the other
one — so dragging past the far edge turns the stretch round instead of collapsing it. Its
climb figures are the difference of the profile's cumulative `climbUp`/`climbDown` at the
two (interpolated) ends, so they cost nothing and agree with the whole-line totals. The map
draws it over the halo the charted line wears and under the line, which keeps a colorized
line's own colors: the line's component puts it there (`useLayerOrder`).
Nothing on screen says the chart's gestures exist, so a one-off toast names them
(`rangeHint` / `rangeHintTouch`, chosen by `(pointer: coarse)`; `preventRangeHint` in the
settings slice). `rangeHint` is a _function_
message, not a string: it writes a key as `<kbd>`, and the toast renderer resolves only
strings and functions — a bare JSX value comes out as `…`.

`largestUncoveredRect` (`src/features/map/panToUncovered.ts`) hit-tests a 48 px grid over
the map container (coarser on a large screen — the sweep is capped at `MAX_CELLS` hit tests,
since it runs on the press path before the browser paints) and finds the largest rectangle
of cells nothing covers (histogram method) — the chart's own window is usually over what it
points at. Hit-testing rather than a list of chrome elements, so a panel added later counts
for free. However narrow the gap comes out, it is returned as it is: falling back to the
whole map for a small one would say that a mark behind a panel is in view.

The chart follows a primary-button press with `keepUncovered` — zoomed in, a tap instead,
since a press there may start a slide; a pinch ends following for the rest of its gesture. A
place well inside that rectangle (inset by `GENEROUS_MARGIN_PX`) is left where it is; a
hidden one glides to the middle of it through `mapRefocus`, like any other refocus. A drag
past the click slop cuts the glide short, then holds the place still on screen — where it
was, or the middle it was gliding to — and slides the map under it. The rectangle is measured
once per gesture; none found (a full-screen panel) means no following. The slide is the
map controller's `panTo`: per pointer move a short linear `easeTo` under one shared
`easeId`, so the moves chain into a single movement with no `moveend` between them, since
each `moveend` syncs the store, the URL and the covered-countries fetch. The first pan ends GPS following, which would otherwise
pull the map back; following a tracked device is not ended, so its refocuses still fight a
slide.

`panToUncovered` is the one-off form: the toposcope passes `GENEROUS_MARGIN_PX` with
`ifHidden`, the panorama's probe `ifHidden` alone. `fitToUncovered` fits an extent the same
way, for the map-features list (`MapFeatureItems`).

### Colorizing the chart — `useChartColorize`

The chart paints the **fill** with the colorize of the feature it is aimed at, and drops the
outline to a neutral one: an area reads a palette far better than a hairline, and the mode
is the host's own (`routePlannerSettings.colorizeBy`, `trackViewer.colorizeTrackBy`,
`trackingSettings.colorizeBy`, premium-gated through `useUnlockedColorizingMode`) so the map
and the chart can never disagree about what they are showing. A target with no colorize
setting — a drawn line, a recording — keeps the plain fill.

Three things are worth knowing before touching it:

- **The values ride on a distance axis, not on point indices.** The hook walks the colorized
  vertices themselves. Index pairing would break twice over: the API-sampled profile
  resamples the line, and a span-based mode reads the _plain_ line where every other mode
  reads the densified one (`colorizeGeometrySource`). Each source may also say where it
  _starts_ on that axis, because what a host cuts out is not always nothing: a route's runs
  have the unrouted stretches removed while the profile still draws them (hence
  `LINE_START_PROP`, set by `routeColorizeFeatures`), and a tracked device's segments have
  the pause the split was made at while the profile is the whole track as one line. A
  track-viewer's segments need no start — the profile adds no distance across that break
  either. What a cut leaves behind is marked as no-data (`NO_DATA_COLOR`, the map's own
  grey) rather than left to the gradient, which would blend the two sides across ground the
  mode has nothing to say about; the tail past the last source is marked the same way, since
  SVG would otherwise pad it with the last color. Each source is computed on its own,
  because `compute` may return fewer arrays than it was handed and a source paired with
  another's colors would place them at the wrong distance.
- **The smoothing window follows the chart's scale.** `ColorizeOptions.metersPerPixel` is
  the map's `zoom` said directly, and the chart knows it exactly — `(vTo - vFrom) /
plotWidth` — where `featureSmoothingSpan` has to derive it from Mercator scale at a
  mid-latitude. It is quantized to powers of two so a pinch recomputes ~11 times over the
  whole zoom range instead of once a frame (the memo covers the current level; there is
  deliberately no cache of the ones already visited — it would retain a stops array per
  level for the life of the chart to save a recompute nobody waits for). The consequence is deliberate: a chart zoomed
  into 200 m shows steepness the map at z12 has averaged away, so the two views differ in
  detail while agreeing on the mode.
- **The fill is one `linearGradient`, in `userSpaceOnUse`.** The profile is drawn as one
  polygon per elevated run, and under the default object-bounding-box units each run would
  stretch the whole gradient across its own width. Stops carry the palette read through
  `paletteColorAt`; a run of one color is written as its two ends (not once, which would
  blur it into what follows), and a `spanBased` mode gets both colors at a boundary so
  categories meet at an edge instead of fading. At most one stop per pixel column is
  written — the list is rebuilt on every frame of a drag, and a vertex apiece would be
  thousands of elements for a gradient the screen shows one color per pixel of.

The legend stays the host's, and it is read at the _map's_ zoom: a zoomed-in chart can
therefore reach colors past what its end labels name. Say so rather than quietly widening
the legend, which would then stop describing the map's own line.

### What the chart shows — `elevationChart.target`

The chart is a **derived view**, not something features push into. State holds only
what to show:

```ts
type ElevationChartTarget =
  | { type: "route-planner" } // the active alternative
  | { type: "track-viewer" } // the active line of the collection
  | { type: "gps-recorder" } // the recording in progress
  | { type: "tracking"; token: string };
```

`elevationChartProcessor` is the only thing that draws it, and `chartIdentity(state)`
(`resolve.ts`) is its whole redraw rule: one cheap reference naming _what the profile is
derived from_ — the render line, the active line's geometry (`activeTrackGeometry`), the
device's track, the recorder's fixes. A re-route, a switched alternative, a densified line,
a reshaped line, a refilled elevation or an arriving position each replace that object;
nothing else does. So
there is no list of actions to keep in step with, and an action that changes anything else
leaves it identical and draws nothing. Cheap rather than free: the identity is a lookup
(for a `track-viewer` target, the active line feature), evaluated against both the
new and the previous state on every dispatched action.

That price is also what keeps a derived value out of the identity. A recording's profile is
drawn from its _segments_, but splitting the whole track twice per action is not a lookup —
so the identity names the flat `gpsRecorder.points` the split reads, and `splitGapS`, the
only other thing that can move the breaks, is listened for as `gpsRecorderSetSettings`
alongside `dataViewerSetActiveTrack`. (Calling the memoized `selectRecorderSegments` here
would be worse than recomputing: alternating it between the new and the previous state
thrashes its one-entry cache, and the map's own consumer of it re-renders on every action.)

A `track-viewer` line that carries no elevation is sampled from the elevation API rather
than read off the feature (`keepRecorded: false`), and a vertex drag replaces its geometry
on every pointer move — so `track-viewer` redraws are coalesced by a timer that dispatches
`elevationChartRedraw`. The wait is deliberately not an `await` inside the processor, which
would hold a progress indicator open for the whole gesture.

Each target resolves through a small per-feature `resolveElevationChart.ts`, loaded on
demand (a resolver may densify, and pulls the sampling path in with it). A resolver
returns the line, whether to keep its recorded elevation, its waypoints, and the
`ElevationCredit` only it can know — or `null` when there is nothing to chart.

**The target names no line.** A `track-viewer` chart follows `activeTrackIndex`, which the
reducer shifts as deleting, splitting and joining renumber the features, so the chart stays
on its line; a device is named by its token. `elevation-chart=track-viewer` in the URL
therefore reopens on the first line after a reload.

**Staleness.** Resolving can take seconds. The processor re-checks that the target is still
the one it resolved for, and that `chartIdentity` hasn't moved on, before drawing — so a
chart closed or re-aimed mid-sample is never drawn over.

**"Nothing to draw" is two different answers**, and a resolver says which — the feature is
the only thing that can tell them apart:

- **`pending`** — the line isn't there _yet_: a route being recomputed (which is what
  switching transport type does, since every route change clears the old one first), a
  track still downloading, a device that hasn't reported. The chart stays aimed and draws
  nothing; the arrival is itself a redraw trigger.
- **`gone`** — nothing is coming: the line was deleted, the track cleared, the device isn't
  watched. The chart closes.

Collapsing the two is what made a transport-type switch close the profile for good, and a
profile of a locally imported track sit aimed at something that could never come back. A
`fromUrl` flag stood in for this before, and could not work: whether geometry is still on
its way is a fact about the feature, not about where the request came from. `fromUrl`
survives only to keep a page load from being counted as a user toggle.

The chart also ends on an explicit `elevationChartClose` and on `clearMapFeatures` — and on
nothing else. No tool takes it: what it draws outlives the panel that made it (a route stays
on the map once its finder is closed, and so does an imported track), and `elevation-chart=`
can ask for a profile with no tool open at all. The line actually going is the resolver's to
report, which is what `gone` is for.

### Per-consumer elevation policy

- **dataViewer** prompts once per collection when a **recording's** elevation is
  missing/partial — **Fill missing / Override all / Keep recorded** — and the answer
  drives `enrichElevations` writing `z` into `trackGeojson` (cached; static data). Any
  other line never prompts: it is drawn from the terrain model (see the render copy
  above). An explicit **Update elevation** — in the toolbar menu for every line and
  point, in a selection's ⋮ for that feature alone — asks the same, plus **Clear**,
  which takes the stored elevation off. Points are filled too (their `z`). A moved
  vertex or point drops its elevation, which was of where it stood. The prompt
  notes that "Override all" avoids the recorded-vs-DEM seam (steepness spikes at gap
  edges).
- **routePlanner** auto-fills (`'missing'`, lazy, cached per result) — no prompt.
- **tracking** uses recorded altitude as-is (`keepRecorded`); no fetch/cache, so it
  stays ephemeral for live data.
- **gpsRecorder** likewise, for the same reason: the recorded altitude is what a
  recording is kept for, and it grows a fix at a time. See
  [`doc/gps-recorder.md`](./gps-recorder.md).
- **export** offers an opt-in **Elevation** control (Keep recorded / Fill missing /
  Override all; hidden for Garmin) — see below.

## Shared colorizers — `src/shared/colorizers/`

Imported via `@shared/colorizers/…`. One colorizer per visual variable lives in
`modes/` (`elevation`, `steepness`, `speed`, `heading`, `time`, `heartRate`, `cadence`,
`power`, `temperature`, `battery`, `gsmSignal`, plus the categorical `surface`,
`smoothness`, `roadType`, `trackType`, `hikeRating`, `mtbRating`, `trailColor` and the
scalar span modes `averageSpeed`, `curvature`, `maxSpeed`, and the computed `sunHeight`,
`sunDirection` and `sunGlare`);
`index.ts` aggregates them (`colorizers`, `colorizingModes`, `ColorizingModeSchema`,
`colorizerDetails`).

- **Steepness is not a straight ramp.** A grade reaches its colour through
  `asinh(grade / STEEPNESS_KNEE)` — odd-symmetric, defined at zero and straight either side
  of it, which a plain log is not. One ramp has to hold an alpine path and a road route
  whose entire range is a couple of per cent; measured over real routes, a 3 % knee is what
  makes the second legible without painting the terrain model's own noise.
- **The ends are the reader's to set** (`STEEPNESS_SCALES`, ±5 % to ±100 %, default 100 %).
  No one value serves every route: measured against real ones, the widest scale that clamps
  almost nothing is 5 % for a road ride, 15 % for a car, 25 % on rolling hills and 60 % in
  the Tatras. The slider steps through the list _by index_ — the useful settings are
  geometric, and a linear slider would spend half its travel above 50 % where nothing
  changes.
- **It lives in `elevationSettings`**, beside `gradeWindow`: like that one it corrects
  nothing and belongs to the reader rather than to a map feature, so one field serves route
  planner, track viewer and tracking at once. `useZoomColorize` reads it and passes it in
  `ColorizeOptions` — one place, rather than threaded through three call sites — and it is
  part of that hook's cache-reset key, or a changed scale would redraw from the old colors.
- `steepnessColor` and `steepnessGradeAt` are inverses; the colorizer's own `scale` labels
  five evenly spaced ticks through the latter, so the line and its legend cannot drift apart. Even
  positions rather than round grades because round ones cannot be had at every scale — at
  ±5 % they collapse onto zero — and the labels closing up toward the middle is itself what
  shows the compression.

- **The sun modes** (`sunHeight`, `sunDirection`, `sunGlare`; `needsSun`) are span modes whose
  details are computed rather than reported by the router, so they work on any planned route
  and on nothing else: the data viewer and tracking leave them out. `routePlanner/model/routeSun.ts` cuts the
  active alternative into stretches (50 m, at most 1500), times each through
  `timedPositions` — stops included, from the departure — and asks the
  terrain service's `POST /sun/route` where the sun stands and how high the skyline under it
  reaches. The answer becomes the `sun` detail that `routeColorizeFeatures` adds to
  the router's: sun, shade or night, the sun's height over a flat horizon, and its azimuth. `modes/sun.tsx` gives all three modes their night and shade bands.
  The night band is a gradient by the sun's height: twilight darkens down to −12°, and under that the color stays.
  - Picking a sun mode in the menu without a departure asks for one (`useAskDeparture`); cancelled, the mode is not picked.
    Nothing may set it unasked, as it is part of a saved map: a route without one stays plain,
    and the legend's button asks the same.
  - `routeSunKey` names all the answer depends on and is undefined while no sun mode is on.
    Picking a mode also runs the processor, which is how a failed request is tried again.
    `routeSunProcessor` runs when it changes, and `routeSunSelector` gives the stored answer
    only while its key still fits, so no reducer has to clear it.
  - The skyline is looked for within 100 km. Over real routes, 300 km changed no point
    between sun and shade and read several times as much terrain.
  - Only terrain casts shade here: no forest, no buildings. A tunnel counts as shade.
  - `sunOptionsSelector` turns the two settings (`routePlannerSettings.sunHeightToMax`,
    `sunSides`) into what the colorizers take. `sunHeight` ends its palette at 90° or at the
    highest sun along the route; the scale starts at 0° either way, so a short route's few
    degrees don't fill it. `sunDirection` says ahead or behind by lightness and the side by
    hue; without sides it folds left onto right and paints in `sidelessPalette`, a grayscale,
    so what draws a line takes its palette from `paletteOf`.
  - `sunGlare` is the angle between the level way ahead and the sun, so a low sun ahead is
    near 0°, a high one or one from a side near 90°, and left and right are the same.
  - The sun is interpolated from one sample's middle to the next's, and the heading it is seen
    from is read off the line itself (`headings`), so a bend shows where it is and not at the
    nearest sample. The color runs on between (`blends`, a span's `endValue`); night blends within itself the same way; between sun, shade and night the edge stays hard. `blend` cuts a stretch where the sun passes dead ahead or behind, or the wheel's ends would be joined through all its hues.
  - `sunDirection` and `sunGlare` widen the heading's reach by zoom. They are span-based all the
    same, so they set `smoothsByZoom`, or one result would be cached for every zoom.
  - The models the skyline was read from are credited while a sun mode shows them.

- **The legend is not part of its tool's toolbar.** `RoutePlannerColorizeLegend`,
  `DataViewerColorizeLegend` and `TrackingColorizeLegend` mount from `Main.tsx` beside the
  toolbars and read their own slice, so a colored line keeps its key when the tool is
  closed — which is also what lets a link color a route without naming a tool. Each closes
  itself through its feature's `colorizeLegend` setting, since no toolbar owns it.
- Each `Colorizer` exposes **`isAvailable`**, which says whether a mode has anything to
  paint on the features in hand — a track exposes a channel mode only when it carries that
  channel, a path-detail mode only once something on the line is mapped with it.
  **Every menu applies the same rule to it: hide what this context can never produce,
  disable what it could produce but does not have yet.** So tracking drops `spanBased`
  modes outright (a live track cannot acquire path details) and greys the rest; the data
  viewer greys them all, since Match to paths can fill them in; and the route planner
  hides the recorded sensor and device channels, plus any path detail the active profile
  does not ask the router for (`pathDetailKeys`, and nothing at all off GraphHopper),
  greying what it does ask for. Filtering on `isAvailable` alone is what this replaced:
  it reshaped the route planner's dropdown on every drag of a waypoint, and hid the fact
  that nothing on the route is mapped with the mode — which is the same thing the
  legend's grey Unknown row is there to say.
- **A colorizer is handed single-`LineString` features**, so a multi-segment track has to
  be split first — and the split has to take the per-point channels and the path-detail
  spans with it: `@turf/flatten` copies the whole of `properties` onto every part, leaving
  a nested `coordinateProperties` that lines up with no part's coordinates, which reads as
  "no data" and takes Time/Speed/HR off the dropdown. `flattenTracks` (`src/shared/`) is
  the flatten that hands part `i` its own entry of `fm:pathDetails`; the data viewer's
  `trackLineParts.ts` instead cuts with `trackSegmentFeatures`, the cut **Explode** keeps
  as features, which takes the channels too.
- **Categorical modes** (`modes/pathDetail.ts`) paint named values instead of a scale.
  They read GraphHopper path details that ride on the feature as
  `properties['fm:pathDetails']` — an array with **one entry per part of the line**, entry
  `i` the stretches of part `i` in metres from _that part's_ start. That is what lets a
  paused recording stay one recording: `@turf/flatten` gives every part the whole of
  `properties`, so a plain object of spans would have each part wearing the spans of all of
  them. Tracks saved earlier hold one object measured along the whole line, gaps between
  parts left out; `readPathDetailsParts` cuts that into the per-part form on every read.
  Metres rather than point indices because the
  line is densified for premium users and every point index shifts with it (the same
  reason `structureElevation.ts` measures bridges that way). Because they are measured
  from the start of their part, an edit that moves a vertex has to move them too:
  `clipPathDetails` re-bases them onto each piece a cut or an explode gives (or a tail
  would be painted with the categories of the original beginning), and `remapPathDetails`
  reads them off a new axis when simplifying or joining moves every vertex along it. `compute` returns the whole
  line as **one** list of points — every list drawn becomes its own canvas layer, and a
  route changes surface hundreds of times — with the stretch boundary interpolated onto
  the exact metre the value changes and emitted twice, once per color. The zero-length
  segment between the two paints nothing, which is what makes the change a hard edge
  instead of a blend across the segment spanning it. For the same reason a value no
  category claims is **not** a gap: `categoricalColorizer` appends an `unknown` category
  in `NO_DATA_COLOR` grey, so it reads like the no-data line without splitting the layer,
  and the legend can say how much of the route nobody has mapped. One generator yields the stretches as painted — holes and unclaimed values already resolved
  to `unknown` — and both `compute` and the legend's `categories` consume it, so the
  distances the legend lists cannot drift from the line drawn. That generator is
  `categorized()` over the module's `covering()`, the hole walk the scalar span modes
  share.
- **Two fields carry all of that**, so no component asks "is this mode categorical":
  **`categories(features, messages)`** returns the legend's rows (key, label, color,
  metres) — the same shape of contract as the scalar `legend: { unit, values }`, which is
  why `ColorizeLegend` imports nothing from `modes/`; and **`spanBased`** says the mode
  paints router-reported stretches, which is what tells the route planner to colorize the
  plain line rather than the densified one, `useZoomColorize` that one cache entry answers every
  zoom, and the data-viewer/tracking menus that the mode can never apply to a track. A
  _scalar_ span mode sets `spanBased` too, and either a `legend` read off the line's own
  min and max or, on a fixed `colorAt` scale, a `scale` (see below). Beside it,
  **`detail`** names the GraphHopper path detail the mode reads, which is what the
  route planner's menu matches against `pathDetailKeys` (through
  `colorizerDetails`) — the two are separate because `spanBased` is about how the line
  renders, `detail` about where its values come from, and a future span mode need not come
  from a path detail at all. It may name **several** keys, for a mode the profile decides
  the answer for: `trailColor` reads `hiking_colours` on a walking profile and
  `bike_colours` on a riding one. The mode then reads every key the line carries, not the
  first — a multimodal route asks per segment, so one line holds each name over stretches
  that never overlap.
- **`resolve`** (`categoricalColorizer`) hands a mode the whole ordered list of stretches
  with their lengths and takes back a category per stretch, for a detail whose values
  cannot be listed — a bit mask — and so a stretch's category can depend on its
  neighbours'. `trailColor` uses it to change colour as seldom as the marking allows, and
  where it must change, to give the shared stretch to the trail the route follows further.
  A mode may also name the shared last category itself (`labels` is spread over the default
  `unknown`), which is how `trailColor` calls it **Unmarked**. Each stretch carries the
  `detail` it came from, which a multi-key mode has to keep apart: `trailColor` resolves the
  walked and ridden parts of a multimodal route as separate networks, so neither the colour
  in force nor the metres carry across the change of key.
- **`uncoveredIsNoData`** makes a stretch no span covers a gap rather than the last category
  — for a mode the router answers for every metre it was _asked_ about, so "no waymark" and
  "never asked" (a car leg, an OSRM leg, a manual one) stay different. Off by default,
  because a surface changes hundreds of times per route and every gap is its own render
  layer; `trailColor` sets it, and its uncovered stretches are few and long.
- **Scalar span modes** (`scalarSpanColorizer`, `modes/pathDetail.ts`) paint a _numeric_
  path detail with the same hard edges, the colour taken off a scale instead of a category:
  `averageSpeed` (`average_speed`, km/h — the profile's expected speed, all a planned
  route has in place of the recorded Speed) runs from the line's own min to its max;
  `curvature` (beeline over edge length, 1 straight down to the 0.25 GraphHopper stores
  as its floor) is on a fixed reversed scale (`colorAt`) so a colour means the same on
  every route, and its legend names the ends rather than numbering them. A number has no
  category to fall back to, so a stretch no span covers is a gap (no data), and a line
  with no spans at all is left to the plain route. These details change on nearly every
  edge, which makes them the costly ones to ask for: ~11 % gzipped on a 200 km foot or
  bike route, 3 % by car. `maxSpeed` (`max_speed`) is the legal limit on a fixed
  `colorAt` scale that is not one straight line: 0–140 km/h runs over the first 90 % of
  the palette, and 150 — GraphHopper's value for no limit — takes a purple band of its
  own after a hard step. The server fills every untagged edge from country defaults, so
  a forest path reads as the rural 90 km/h.
- **A palette position reads back as a value** through `colorizeScale`
  (`colorizeScale.ts`, hook `useColorizeScale`): the legend's ticks and unit, and
  `valueAt(t)` as text. Each mode describes its own: a categorical one names the
  category (`categoryAt`), a fixed scale labels itself (`Colorizer.scale`), and a
  per-feature-normalized one is read off its `legend` series — with its `digits`, or
  its `format` (time of day, with the date on a line spanning days) — only for a
  single line, smoothed exactly as that line
  was colorized, or its labels would not be the min and max it was scaled to.
  Two readouts use it. The legend's bar (`LegendGradientBar`) shows it under the
  pointer on hover, or touch and drag; its tooltip is popper-placed off a marker element
  popper does not watch, so `FollowMarker` reschedules it on every move. And the
  elevation chart's marker on the map adds it as a line: `stopAtDistance` takes the
  nearest of the stops `useChartColorize` computes at the map's scale — not
  interpolated, as heading wraps at north and a category has nothing in between. Each
  stop records the line it came from, so a target of several lines is read by that
  line's own scale, at the same power-of-two level its stops were smoothed at.
- `colorizeByValues` (`colorize.ts`) maps values to a color palette and flags missing
  values as gaps on `ColorizedPoint`; `splitOnGaps`/`noDataRuns` split a feature's points
  into gap-free runs so the drawn line (`colorizedRuns`, a `line-gradient` per run) breaks
  at gaps.
- Sensor colorizers read recorded `coordinateProperties` channels and fall back to
  computed values; absolute-scale ones (battery, GSM, temperature, power, cadence, HR)
  use `coordPropColorizerAbsolute` (`coordPropColorizer.ts`) so a given color means the
  same thing across tracks. Battery/GSM use a fixed 0–100 % scale.
- Colorize-mode labels live in `src/shared/colorizers/translations/`
  (`useColorizerMessages`), not the global message blob. A categorical mode's category
  labels sit beside them, under `categories`.
- **Where the details come from** — `pathDetailKeys` (`routePlanner/model/pathDetails.ts`)
  names what each profile asks GraphHopper for, so a car route doesn't pay for a hiking
  rating. The response's ranges are stored **per step** (`Step.details`), which is what
  survives the legs of independently-routed segments being concatenated;
  `flattenPathDetails` turns them into metre stretches over the whole line, rejoining the
  parts of one stretch that the step boundaries clipped apart. `routeColorizeFeatures`
  (`routeGeometry.ts`) is what stamps them onto the feature — a `Colorizer` is handed
  nothing else.
- **Premium gate** — `premiumColorize.ts` names the free modes (elevation, speed, time);
  every other mode needs premium access. It is enforced twice: `usePremiumColorizeLock`
  (`components/`) disables the option and badges it with a clickable `PremiumGem` in the
  three "Colorize by" dropdowns, and `useUnlockedColorizingMode` resolves the stored mode
  to `null` wherever it is read — the three menus and the three `*Result` renderers, plus
  `unlockedColorizingMode` in `routePlannerColorizeProcessor`. The second layer is what
  stops a mode that came from persisted settings, a saved map or the URL from colorizing
  after premium lapses; the stored value is left alone, so buying premium restores the
  user's choice.

## Track file formats — import/export

togeojson bundles the `gpx`/`kml`/`tcx` parsers, so only KMZ needs an extra step
(unzip). The format layer lives under `src/features/dataViewer/`:

- **`parseDataFile(text, filename)`** — the single import boundary. Resolves format by
  extension (falling back to the XML root element) to our own `parseGpx`, togeojson
  `kml`/`tcx`, or `parseGeojsonFile`. Wired into both drop paths (`Main.tsx` `onDrop`,
  `DataViewerUploadModal`). GPX stays raw text for the set-data processor; everything
  else becomes a `FeatureCollection`.
- **`parseGpx(doc)`** reads GPX itself, in one pass: it names the per-point series
  (`times`, `heart`, `cads`, `atemps`, `speeds`, `courses`, `powers`, `accuracies`, …)
  as the colorizers and the GPX writer expect, padding a point that carries none with
  `null`, and reads styling into the canonical `freemap:*` / `osmand:*` / simplestyle
  keys. A single `<trkseg>` is a `LineString` and several are a `MultiLineString`, with
  the series flat for the former and one array per segment for the latter.
- **TCX normalization** relocates togeojson's top-level
  `cadences`/`speeds`/`watts`/`heartRates` onto
  `coordinateProperties.{cads,speeds,powers,heart}` so they colorize like an imported GPX.
- **`kmz.ts` `extractKmlFromKmz`** (lazy `fflate`) unzips the root `.kml` (prefers
  `doc.kml`); bundled icons/overlays are ignored. The extracted KML flows through the
  normal KML path.
- **`shapefile.ts` `shapefilesFromZip`** (lazy chunk: `fflate` + `shpjs`) reads a ZIP
  holding a `.shp` — every layer in it — before it is tried as a KMZ. The `.prj` goes to
  proj4 through shpjs; an S-JTSK Krovak one without `TOWGS84` (the ESRI form) gets
  Slovakia's 1 m datum shift instead of proj4's own, which lands metres off. A classic
  (non-East-North) S-JTSK file holds southing then westing, which proj4's krovak can't
  take even with `+czech`, so those are turned into East North first. A layer whose
  coordinates are still projected (no `.prj`, or one proj4 can't read) fails the file.
- **`toGeojson`**, the finalizer every format passes, turns a `GeometryCollection` of one
  kind into its multi-geometry: togeojson gives a KML `<MultiGeometry>` as a collection,
  which nothing can edit, convert or export as one shape.

### Colorizing by a property — `propertyColorize.ts`

Besides a mode, the data can be colored by the value of a property (`categoryOf`: the
feature's data table, `featureDataProps`). Picking the property freezes a color for every
value (`frozenColorize`: in natural order, Tableau 10 then golden-angle hues), so deleting,
adding or renaming a value recolors no other; a value that turns up later takes the first
palette color nothing holds, a removed value's included. The category color replaces a feature's own stroke and fill color — as a mode paints
over a line's — keeping its width, dash and opacity.

Both it and the mode live in the `trackViewer` slice (`colorizeTrackBy`,
`colorizeByProperty`), at most one set: they are the data's, so they are saved with the map
(`data.trackViewer`), carried as URL content (`track-colorize-by`, `track-colorize-prop`,
part of the unsaved-changes digest) and cleared with the data. A history entry hands its
coloring over with the data it restores (`dataViewerSetData`'s `colorize`, see
[What a history entry shows](./entry-content.md)); other data replacing what was there or
landing on none starts uncolored. Only the legend's visibility stays a preference in
`trackViewerSettings`.

### Provenance, not heuristics — the geodata-viewer model

dataViewer began as a GPX recording viewer and grew into a general geodata viewer
(GPX/KML/KMZ/TCX/GeoJSON, points/lines/polygons, multi-file). Affordances written for a
single recorded GPS log misfire on arbitrary imported geometry, so behavior keys off
provenance tagged at parse time — never re-derived from density/timestamps:

- **`fm:kind: 'track' | 'route' | 'waypoint' | 'feature'`** (`provenance.ts`) is stamped
  by `parseDataFile` from togeojson's `_gpxType` (`trk`/`rte`), Point waypoints, TCX
  (always `track`), and KML/GeoJSON (`feature`). An already-stamped kind is respected, so
  an exported-then-reimported GeoJSON round-trips. Start/finish markers + distance labels
  are emitted only for `isTrackOrRoute` (`useStartFinishPoints`) — generic `feature`
  geometry gets none, avoiding clutter.
- **One track = one unit.** A `MultiLineString` (interrupted recording) is one track: one
  start, one finish, total distance with inter-segment gaps excluded (no phantom
  straight-line distance across a pause). Stats, the elevation chart (gap break +
  climb-baseline reset between segments), `containsElevations`/`elevationCoverage`/
  `enrichElevations`, and `densifyAlong` (densifies per segment, no inserts across the
  gap) are all segment-aware.
- **Operate on a chosen track, not `features[0]`.** `activeTrackIndex`
  (`trackSelection.ts`) picks the active line among loaded line-like features; the chart,
  "more info" and matching act on it. Clicking a line selects it
  (`main.selection.type === 'feature'`, blue halo under the line) and
  `dataViewerSelectProcessor` aims the active index at it; deselecting leaves the index
  alone, so an open chart doesn't jump to another track. Resets on load —
  `dataViewerSetData({ select: true })` (an import, a saved recording, a conversion, not a
  link or a reload) selects the loaded line where the data holds exactly one, so the usual
  single-track import arrives ready to chart. No "All tracks" aggregate — separate
  activities aren't auto-concatenated; **Join** does it on request, one pair at a time.
- **Waypoints on the profile.** Standalone Points are pinned where the profile passes
  within `WAYPOINT_SNAP_METERS` (100 m); among candidates, the one closest in **time**
  when both waypoint and track carry timestamps (disambiguates a self-crossing track),
  else nearest in space.
- **Simplify in place.** The dataViewer's own **Simplify** / **Simplify all**
  (`dataViewerSimplify` → `simplifyTrack.ts`) thins the loaded data without converting it.
  The tolerance is a **maximum deviation in metres**: `src/shared/simplifyGeo.ts` scales
  longitude by cos(latitude) before Douglas–Peucker, so it means the same distance
  whichever way a line runs. It reports the surviving indices rather than the geometry,
  which is what lets the per-point channels — and, re-measured along the shortened line,
  the matched `fm:pathDetails` spans — be thinned alongside the coordinates.

- **Sensor channels are averaged, not decimated.** A surviving vertex carries the mean of
  the samples it now stands for (the run up to the midpoint of the gap either side). DP
  keeps _corners_, and corners are junctions and switchbacks, so one-sample-per-survivor
  would bias a recording towards wherever it slowed down. `PER_VERTEX` in
  `trackChannels.ts` lists what keeps its own vertex's value instead — times (they have to
  keep matching the place recorded) and angles (`courses`/`bearings`: the mean of 350° and
  10° is 180°). Elevation is in `coord[2]`, not a channel, so it is never averaged; note
  that DP is horizontal-only, so simplifying drops elevation extremes that sit on a
  straight plan line and lowers the computed climb/descent.

- **One spelling of the times.** Some writers put them at the root as `coordTimes` rather
  than in `coordinateProperties`; both are read across the app, but only the latter is ever
  written back, so a root-spelled track exported without its `<time>`s. `withCanonicalTimes`
  relocates them, and every way into the slice applies it: `parseDataFile` for imports, the
  `dataViewerSetData` and `mapsLoaded` reducer cases for a saved map and the IndexedDB
  restore — a load-then-export path never reaches the channel readers, so normalizing there
  alone would have missed it. A `coordTimes` that is not a per-point array is somebody's own
  data column and stays put. `readChannels` still accepts the root spelling for anything
  older, and `writeChannels` drops it once the times are written where readers look. That is
  why `Channel` has a name and nothing else: every channel lives in the same place.

- **Joining two tracks** (`joinTracks.ts`, the toolbar's **Join**) is the split in reverse
  and shares its reading of a track: `lineSegments` + `readChannels`/`writeChannels` +
  `fm:pathDetails`. Two things bite. `writeChannels`' `flat` flag follows the _result's_
  geometry type, which a join changes — one line takes flat arrays, a segment each takes
  nested ones. And a channel only one side records is padded with `null` over the other's
  points rather than dropped, which is what togeojson itself leaves for a point with no
  value, so the readers already tolerate it. Recorded times fix a track's direction (a
  reversed one would count backwards) and decide the order where both sides have them;
  otherwise the endpoint pairing with the smallest gap wins, ties going to the arrangement
  that turns and reorders the least — and only for a `line` join, since as segments the two
  stay apart and there is no gap turning one round could close.

  Path details take the bigger correction. Their metres are measured with the track's own
  segment gaps left out; joined into one line those gaps become edges that count, so _both_
  sides' spans are remapped vertex by vertex onto the result's distances
  (`remapPathDetails`, shared with the simplifier) —
  re-basing only the second's would slide a multi-segment first track's bands by the length
  of its own gaps. A `segments` join needs no remapping at all: gaps count on neither axis,
  so the second's spans only shift by the first's length. A vertex the two share is dropped,
  and the second's spans still measure from it.

### Matching a track to the graph — `src/features/dataViewer/matchTrack.ts`

**Match to paths** (the dataViewer ⋮ menu) POSTs the selected track to GraphHopper's
`/match` and replaces it with what comes back. The point is not the snapping — it is that
a matched line carries `details`, so a _recording_ can be colorized by Surface, Smoothness,
Road type, Track grade and the ratings, which no imported track can otherwise be. That is
why `DataViewerMenu` no longer filters `spanBased` modes out of its dropdown: each mode's
own `isAvailable` decides, and it is false until a track has been matched.

Facts that decide the implementation, all measured against the live server:

- **GPX only.** A JSON body is a 415. `segmentToGpx` writes the `<trkpt>`s, with `<ele>`
  and `<time>` where the segment has them — the matcher is a walk over time steps, so times
  are what tell it how fast the fix could have been moving. All of them or none:
  an unparseable stamp reads as `NaN` without shortening the array, and a half-timed
  sequence is worse than an untimed one.
- **`gps_accuracy` is a constant** (`MATCH_ACCURACY`, 25), not a control. GraphHopper's own
  default of 10 is tighter than a real fix and sends the matcher hunting detours that fit
  the noise: a 15 km track jittered by 12 m came back **4.3 % long** at 10, against 0.3 %
  at 20 and 0.1 % at 40. Raising it is no better — a track laid 400 m off any path failed
  outright at 5 and came back as a confident 90 km at 25 — so exposing it would mostly let
  a reader turn a loud failure into a silent one. The modal asks only which transport.
- **A broken sequence fails its segment, not the track.** Where the graph offers no way
  from one observation to the next — off-trail, a lift, a ferry — it answers 400 with
  `Sequence is broken for submitted track at time step N`, and there is no partial result
  for that segment. The processor matches that string, keeps the segment as recorded and
  carries on, since one leg of a mixed track routinely defeats the profile the other needs;
  only a track where _nothing_ matched is refused outright.
- **Observations are thinned to 50 m.** Two fixes closer together than their own error
  carry no direction, only noise, and the matcher rationalizes that by detouring — one
  track sent at 10 m spacing under 10 m of scatter came back four times its true length,
  falling back toward it as the spacing widened (62 → 48 → 36 → 29 → 18 km at
  10/20/30/50/80 m). So `segmentToGpx` sends points no closer than `2 × MATCH_ACCURACY`,
  and
  nothing is lost by it: what comes back is the graph's own path, not the points put in.
  It also keeps the body well under the nginx limit in front of GraphHopper. (The multiple
  is the one constant here not settled against a real recording: synthetic noise is
  independent per point, where a real receiver's drifts.)
- **One request per segment.** GraphHopper reads a GPX as a single sequence of
  observations, so a paused recording sent whole has it _route across the pause_: a real
  recording carrying a stray three-point fragment 28 km from the walk matched at four
  times its length. `trackSegments` keeps them apart, measuring each on its own, and the
  result is one feature again, the segments as its parts and each part's details as the
  entry of the same index (`matchedTrack`) — the track list, the start/finish pair, the
  profile and "more info" all read the collection, so a recording has to stay one entry in
  it whatever the graph answered. `flattenTracks` is what turns that back into per-part
  lines for the colorizers, each with its own spans.
  A segment the graph cannot get through is kept as recorded rather than failing the lot,
  since one leg of a mixed track routinely defeats whatever profile the other leg needs.
- **A match longer than the recording is refused** (`MATCH_MAX_LENGTH_RATIO`). Matching can
  only answer with paths the graph holds, so a stretch someone took across open ground —
  or by a transport the profile cannot follow — comes back routed _around_ it: one 0.94 km
  meadow crossing in a 12.7 km walk added 5 km, at every accuracy alike. Measured across
  real recordings, a good match lands between **0.96 and 1.00** (under 1, since GPS wander
  inflates the raw track) while everything wrong sat at **1.17 and above** — a mixed
  walk-then-drive at 1.17 and 1.44, that meadow at 1.41, a ride matched as a bike at 3.14.
  Compared against the track's own length rather than GraphHopper's `original_distance`,
  which is measured on what we _sent_ — thinned, and so ~6 % short.
- **What it cannot do is a track that changes transport partway** — the walk, then the
  drive home, recorder never stopped. No profile matches both, and the refusal above is all
  that saves it from being mangled. Splitting is the real answer; see `TODO.md`.
- **Details arrive as point indices**, not metres; `toMetreSpans` converts them against the
  cumulative distances `matchedSegment` walks once — the same walk gives the matched length,
  which is measured this way rather than read from the response's own `distance` (the
  graph's edge distance, ~2 % above a walk of the points it returns) so that both sides of
  the ratio check are measured alike.
- **Per-point channels do not survive a matched segment, but survive an unmatched one.**
  The matched line has its own points (1010 for a 286-point input in one measurement) and
  nothing maps the recorded ones onto them, so its part of every channel is padded with
  `null`, and a channel no kept segment records is dropped rather than left all `null`.
  A segment kept as recorded keeps the recorded points, so its row of every channel and its
  spans ride along (`trackSegments` cuts them, `asRecordedPart` hands them over).
  The modal warns
  only when the track actually carries times or sensors. Transferring them to a matched
  segment would need a correspondence between the two lines — `nearestPointOnLine` would
  give it, in either direction, and it is the obvious next step if the loss proves
  unpopular.

### Lossless GeoJSON↔GPX transfer

dataViewer keeps **no retained raw source string** — a loaded track is GeoJSON in state,
and round-trips are lossless through `gpxFromGeojson.ts` (`geojsonToGpxDoc`, in
`src/features/mapFeaturesExport/`): it preserves per-point elevation/time and the
`gpxtpx` sensor channels (hr, cad, atemp, speed, course, bearing) plus `<power>` and
`<accuracy>`, and re-emits routes as `<rte>` via `_gpxType`. `addLineMeta` /
`WAYPOINT_META` write what GPX has an element for (`name`, `cmt`, `desc`, `src`, `type`,
plus `time`/`sym`/`ele` on a waypoint), and `addExtensions` writes the rest back as the
elements `parseGpx` reads: the label and style as `fm:*` (the fields `FM_TAGS` names,
shared by writer and reader), `osmand:*` as it arrived, gpx_style for consumers that know
neither, and every remaining data key as `<fm:prop>` — `featureExportTable`
(`src/shared/featureProperties.ts`) is what decides which, since GPX can state no
properties of its own. The vocabulary both sides read — `FM_TAGS`,
`KNOWN_NS_PREFIXES`, the `POINT_CHANNELS` series↔element table — lives in
`gpxExporter.ts`, so reader and writer cannot drift. A feature styled in another
dialect is written as `fm:*` too, since GPX has no simplestyle and `fm:*` is what the
reader trusts first. share-upload and My Maps save serialize the loaded GeoJSON back to
GPX this way.

Third-party extensions survive an import under their qualified name, with a namespace
`KNOWN_NS_PREFIXES` knows spelled the conventional way whatever prefix the file bound it
to (`<garmin:DisplayColor>` → `gpxx:DisplayColor`), so the property is the same one
whichever tool wrote the file, and `CONTAINERS` nests it back inside the element Garmin's
own tools look in. A namespace nobody conventionally prefixes keeps the file's own
spelling and is left out of the GPX rather than bound to a guess. **A flat property key
can hold neither a repeat nor a nesting**, so an extension appearing twice under one
element keeps its first value alone, and one nested below a container we do not name
(`<gpxx:Categories><gpxx:Category>`) is written back one level up — read as data, not
re-serialized faithfully.

### Map-data export elevation fill — `src/features/mapFeaturesExport/`

The export modal's **Elevation** control (`ExportElevationSchema`, persisted) fills both
points and lines in one batched `fetchElevations` request, so it builds on the shared
fetch directly rather than the per-feature `enrichElevations` wrapper:

- GeoJSON: `buildFilledFeatureCollection.ts` on a cloned `FeatureCollection`.
- GPX: `fillElevations.ts` filling/replacing `<ele>` on wpt/trkpt/rtept.
- Polygons (and `fm:type=polygon` GPX tracks) are always skipped.

## Local data has history

The collection goes into the URL while it fits (`urlWire`, `model/urlForm.ts`: every
feature lossless in the `point=`/`line=`/`polygon=` form and the whole at most
`URL_FEATURES_BUDGET` characters — see [`url-params.md`](./url-params.md)). When it
doesn't, [`dataViewer/trackStore.ts`](../src/features/dataViewer/trackStore.ts) keeps
**snapshots** of it in its own `idb-keyval` database, validated on read like the
my-maps working copy (`myMaps/mapStore.ts`). A history entry names the version it
showed by key in `history.state.tr`, so a reload puts that version back and
Back/Forward step through the edits as they do through anything else.

**Only data with no other home** (`localTrack`, `model/localTrack.ts`): the URL cannot
carry it, and it is not a `track-uid=` or `import-url=` track still being downloaded.
That is the condition `DataViewerMenu` warns about unless a map is open.

- **The key is the content's hash** (`snapshotKey`, cached per object). Any edit
  replaces `trackGeojson`, so `urlProcessor` reads a new key and pushes an entry;
  `dataViewerStoreProcessor` writes the snapshot under the same key. Data read
  back adopts the key it was asked for, so a restore never reads as a new step.
- **The entry's version is put back by `src/app/url/entryContent.ts`** — the
  rules, the map and remote-track cases and the scenarios are in
  [`entry-content.md`](./entry-content.md). `restoringStored` holds the key
  being read, which is what the elevation chart a URL asked for waits on.
- **Eviction, not deletion.** Deleting the data doesn't touch its snapshots —
  the entries before the delete still show it. The store keeps at most
  `MAX_SNAPSHOTS` and `MAX_TOTAL_CHARS` of JSON, dropping the oldest. An entry
  whose snapshot has gone takes its key off (`replaceState`) and says so in a
  toast.
- An entry carrying `tr: true` reads the record under the key `track`.
- **Large data has one key per page.** Past `LARGE_POSITIONS` vertices every
  version is stored under `latest-<random>`, overwritten on each edit: hashing and
  copying all of it per edit stalled the page and evicted other entries'
  snapshots. Its edits are therefore not history steps; a reload shows the
  latest version.
- **A write that fails says so in a toast**: the entry already names the
  snapshot, so a reload would find nothing.

The write is validated with the same schema the read uses, so a record that would
be discarded on the way back is refused on the way in rather than counted as a
copy. Otherwise it is best effort (`dataViewerStoreProcessor` logs and moves on).
`navigator.storage.persist()` is asked for by `storeTrackDurably` **only** — the GPS
recorder finishing a ride, which then deletes the phone's copy, so `false` (stored,
but evictable) is its cue to leave that copy alone. The ordinary path never asks:
Chrome decides silently but Firefox prompts, and prompting because somebody opened a
GPX file would be asking about a hazard they don't have. See
[`doc/gps-recorder.md`](./gps-recorder.md).

## Where features surface in the UI

`tracking` is a real **tool** (`ToolSchema`/`toolDefinitions`, <kbd>g</kbd> <kbd>t</kbd>);
its toolbar (`TrackingMenu`) holds the watched/my-device managers, the visual selector,
the colorize dropdown, and the elevation-chart toggle. Tracking's colorize mode is
persisted (`PersistedTrackingSchema`). For the user-facing
catalog of colorize modes and the export Elevation control, keep
[`src/static/llms.txt`](../src/static/llms.txt) in sync.
