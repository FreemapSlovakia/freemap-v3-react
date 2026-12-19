# Tile attribution

What the outdoor map credits, decided by the tiles themselves rather than by the
countries in view. The renderer reports which datasets contributed a pixel to
each tile; `src/shared/tileAttribution.ts` collects those reports and
`src/shared/tileLicenses.ts` resolves them to names.

## The codes

A dataset is named by a short code. `o` is OSM, `s<key>` its shading, `c<key>`
its contours — namespaced apart because a region can draw them from different
sources under different licences. `expandCode` turns each into the form
`/licenses` is keyed by: `o` → `osm`, `ssk` → `shading:sk`, `c_` →
`contours:_`.

**`<key>` is the renderer's own identifier, not a country code.** `_` is the
global fallback, `de_by` is Bavaria, `en` is England. `countryOf` reads the part
before the underscore, maps the territories the coverage spells differently
(`en` → `gb`) and uses the result only when `/geotools/covered-countries` names
it, so anything it cannot place is credited everywhere rather than nowhere.

A tile that credits nothing — outside the renderer's coverage — reports an empty
list, which is not the same as reporting nothing. Both paths below keep that
apart, since an empty list narrows the credit while silence widens it.

## One way in: the response that carried the tile

Every tile response carries `X-Attribution: csk,o,ssk` — comma-separated, as
`/export` answers — and everything reads the codes off it. That is the map, the
offline downloader, and the API's mbtiles builder alike.

- **The map fetches its own tiles.** A renderer layer's tiles go through the
  `fmtile://` protocol (`maplibre/tileProtocol.ts`), which fetches each one and
  notes its `X-Attribution` by `<type>/<z>/<x>/<y>` (`noteTileKeyCodes`) —
  keyed by the tile, as MapLibre picks the `{s}` host itself.
- **`Access-Control-Expose-Headers: X-Attribution` is what makes it readable**
  cross-origin. Without it `headers.get` returns `null` with no error anywhere,
  which looks exactly like a tile reporting nothing. Server-to-server — the
  mbtiles builder — there is no gate.
- **Present and empty credits nothing; absent is unknown.**
- **A downloaded map's tiles are same-origin**, so readable whatever its source
  sends; `reportsTileCodes` judges whether one reports by its `sourceType`.
- **The density is chosen here.** One URL is fetched per tile, so
  `pickTileScale` picks the `@Nx` variant from the screen.
- **A tile stored in a cache keeps the header**, so a resume reads what it
  credits without fetching again — and a tile stored before that cannot be
  credited later, there being nowhere else to read it from.

**Not resource timing.** `Server-Timing` looks like the natural channel for an
`<img>`, and it is unusable: WebKit restricts `PerformanceResourceTiming`'s
`serverTiming` to same-origin outright, _"intentionally stricter than a TAO
check"_, so it is permanently empty for tiles in Safari. A response a service
worker answers with is also timing-opaque in every browser, whatever headers it
carries. Both are why the codes come off the response instead.

**The worker tells a download from the map by `fm-draw` on the URL.** All three
ask for the same tile with `fetch` now, so `destination` no longer separates
them, and a request's cache mode is an init option the browser may spell its own
way. The map marks the tile maps' tiles, the only ones the browse cache takes,
so the marker reaches third-party tile servers too; neither WMS nor the API's
proxies get it.

**Nothing a cache keys by carries it.** `unmarkDrawnTile` strips it first, or a
tile browsed and the same tile downloaded would be two entries — and everything
stored before the marker existed would be orphaned. It does reach the network,
so a drawn tile and a downloaded one are separate entries in the browser's HTTP
cache and in anything in front of the renderer — panning over an area just
downloaded refetches it, where the browse cache, when it is on, absorbs that.

The renderer also writes the list into the tile's JPEG `COM` segment. That is
its own record, for rebuilding these headers when it serves a tile it did not
just render; nothing here reads it.

## What is painted, not what is in view

MapLibre draws on a canvas, with no element per tile to watch or measure. On
each move and as the map goes idle, the map passes `setViewTiles` the tiles
MapLibre draws of each crediting layer's source (`drawnTileKeys` in
`maplibre/viewTiles.ts`, read off its internal `style.tileManagers`), each at
the zoom it picked — a tilted view's far tiles coarser — and all loaded. Before
it draws any, or without those internals, they are calculated at one tile zoom
over the bounds (`tileKeysInView`), keeping only tiles that reach the screen
when the map is turned, tilted or a globe; a view too wide to name tile by tile
is passed as `null`, unknown. The credit is the union over those tiles' codes,
and one tile on screen that hasn't reported makes the layer's credit unknown.

What this cannot narrow is a tile only partly in view: the codes are per tile,
so one straddling the edge credits everything it drew anywhere. At low zoom that
is a lot — a z5 tile over central Europe reports ten sources — which is the
price of the exactness the codes buy elsewhere, and it errs towards crediting
too many rather than too few.

**A tile that fails is noted as crediting nothing** (`noteTileKeyNoCodes`): it
draws nothing, and left unreported it would keep its layer's credit unknown
while in view.

## Resolving

`/licenses` on the renderer is the authority for what a code means; the app
holds no copy of the dataset list. Only where it says something the renderer's
string cannot — a translated label, a link into the app — does a local
`AttributionDef` override, which today is `osm` alone. A national model's name
is the rights-holder's own text, so a local copy of it would only be the
dictionary going stale.

**A code maps to a list, not to one licence**, and `url` is optional — the same
key can cover ground held under separate terms, as `shading:be` does for
Wallonia and Flanders.

`resolveTileCodes` seeds `FM_ATTR` and `OSM_DATA_ATTR`: neither has a code, the
renderer is ours to credit whatever a tile drew, and the map is an OSM-derived
work even where a tile put none of it on screen. Any code it cannot resolve
makes it return `null`, and the caller widens to the layer's whole list — an
unresolvable code must never quietly drop a source.

The dictionary is fetched once a session, when the credit subscribes to the
tiles' codes (`useTileAttribution`), and kept in `localStorage`, so a session
offline still has it to fall back on. A refusal or a malformed answer
clears the in-flight promise, so a later call asks again.

## Showing it

The attribution toast lists terrain datasets — the defs carrying `dataset`,
their `/licenses` key — inline when there are at most three. More collapse into
a count ("terrain models (52)") that expands into a list grouped by country, the
global sources first. Both lists are sorted by country and name, so a tile that
loads adds a credit in place rather than reshuffling the line. Expanding pins the
toast, since a finger has no hover to hold its countdown.

## When the codes do not arrive

A middlebox can strip the header, CORS can hide it, the dictionary fetch can
fail. The map on screen then stops at
`OUTDOOR_ATTRIBUTION` — Freemap and OSM, the two knowable without the server. A
terrain dataset is named by the tiles that drew it or not at all: no tile
painted yet, nothing to credit.

The catalogue of everything the renderer could have drawn on is only for what
the painted tiles cannot answer for — an export's chosen area, and an offline
map downloaded before the header was kept. Both name an area the tiles on screen
say nothing about, so there `countryOf` narrows `/licenses` by the countries the
area covers.

## Offline maps

A downloaded aerial map holds only its orthophoto stand-in, which carries no
codes; it is credited like the live map's orthophoto, by the coverage in view.
`coverage.bin` is kept in Cache Storage (`src/shared/coverageCache.ts`) each
time it is fetched — the download fetches it too — and read back when the
fetch fails, which is also what credits the live aerial map from the browse
cache offline.

A downloaded map of a renderer layer is credited like the live one, by its
painted tiles: they come from the service worker with the `X-Attribution` they
were stored with, and `reportsTileCodes` judges whether a map reports by its
`sourceType`. The worker strips `fm-draw` before looking a tile up, the download having stored it
bare.

Where any painted tile has no codes, the map falls back to `attributionCodes` —
the union over its tiles — read by `attributionLicenses`, the slice of the
dictionary those codes name, because offline there may be nobody to ask. Painted
codes are read by the live dictionary first, since a tile the network fallback
fetched can name a dataset the slice lacks. The rules that keep the union
honest:

- **Only a pass that walked every tile may publish a union.** One cut short by a
  stop, or by a premium gate leaving stored tiles above its ceiling unvisited,
  has seen less than the cache holds.
- **A pass in flight clears the codes.** Its predecessor's union is already
  stale against the tiles just fetched, so an interrupted download leaves the
  map on its layer's list rather than on a union that predates its own cache.
- **One tile short and the whole map falls back.** A union missing a source is
  the one failure that matters.
- **A map already credited is not read back.** A completed pass that published a
  union answered for every tile, so a resume trusts it — an empty union
  included, that being an answer. A map with no union recorded is rebuilt from
  the headers its stored tiles carry.
- **A tile stored without its header cannot be credited later.** What a tile
  drew is only on the response that delivered it, and a resume does not fetch
  one it already holds. So a map cached before the header was kept stays on its
  layer's list until it is downloaded again.
- **Only `RENDERER_LAYER_TYPES` are read**, and only where the pass can publish
  what it finds. A gated one cannot, having left the tiles above its ceiling
  unvisited, so reading them would be work thrown away.

## Exports

An export's credit is still resolved before the export runs, from the countries
in the chosen area. `GET /export` answers with the codes on `X-Attribution`,
naming exactly what was drawn — see `TODO.md`.

## Terrain shading

The shading layers (`h` and custom shading maps) are credited the same way from
terrain-tiles, which names the sources behind each tile as `s<key>` on
`X-Attribution` and resolves them at its own `/licenses`, keyed `shading:<key>`
like the renderer's. Its keys are the `name`s of the
[elevation-sources](https://github.com/FreemapSlovakia/elevation-sources)
datasets, whose credits it serves — the same the elevation API is credited by.

- **A second dictionary.** `tileLicenses.ts` keeps one per server;
  `Attribution.tsx` reads a shading layer's codes by terrain-tiles' and floors
  them with Freemap alone, there being no OSM in a shading tile.
- **Unresolved, it credits the catalogue.** Unlike the renderer's layers, a
  shading layer whose codes do not resolve credits every source in
  terrain-tiles' dictionary, narrowed by the countries in view: its floor names
  no terrain at all, and the terrain is all it draws.
- **The map draws the shading rendered on the server**, so its tiles go through
  the `fmtile://` protocol like the renderer's.
