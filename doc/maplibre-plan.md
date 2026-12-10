# MapLibre migration plan

The map moves from Leaflet (react-leaflet) to MapLibre GL, for 3D terrain, rotation, and vector layers styled and switched in the browser. Leaflet goes once MapLibre does everything it does. Until then Leaflet stays on 1.9 and react-leaflet on 5: no Leaflet 2 step.

## Decisions

- **No engine-neutral map API.** It would cap both engines at what they share, and become dead weight once Leaflet goes. Each component that draws on the map gets a MapLibre sibling; the Leaflet one is deleted at the end.
- **What isn't Leaflet-specific is extracted and shared** by both siblings: tile URL and scale decisions, styles, geometry, colorizers, the store sync's rules. Extract it when the feature is ported, not ahead of it.
- **Features hand MapLibre GeoJSON.** `dataViewer` and `routePlanner` already hold it; drawing, objects, search and the rest get selectors that build a `FeatureCollection` from their state. Those selectors outlive Leaflet and can serve export and the agent tools too.
- **One small seam where code outside the map touches it**: the map controller (`mapController.ts`): bounds, center, zoom (the store's), size, point conversion, the view fitting a bbox, clicks and move ends, one implementation per engine (`leafletController.ts`, `maplibre/maplibreController.ts`), registered by whichever map mounts. Processors await `mapControllerPromise`, never an engine's map. The seam stays after Leaflet goes. Left on Leaflet alone: `mapStateHandler`, the wheel calibration and `keepUncovered`'s live pan, which MapLibre does its own way.
- **The maps are one style object** (`buildMapStyle` in `maplibre/mapStyle.ts`), passed as `mapStyle`: react-maplibre has MapLibre diff it against the live style on each change. Order is the layers' order, with no `beforeId`; a memoized object, as a new one is diffed even when equal.
- **`@vis.gl/react-maplibre`** for the React side: `<Source>`/`<Layer>` for features drawn from state, `<Marker>` for what is dragged, `<Popup>` for tooltips, `useMap()` for anything imperative (terrain, `addProtocol`, custom layers). The map owns its view (`initialViewState`); the store learns it on `moveend` and the map follows the store only when the store asks for a different view.
- **Developed on branch `maplibre`, behind a flag**: `localStorage.setItem('fm.mapEngine', 'maplibre')` and reload (`src/features/map/mapEngine.ts`). A feature not yet ported is simply absent there. The branch takes `main` in regularly.
- **The branch ships only once MapLibre does everything**, never as a hybrid. So Leaflet code may be removed wherever keeping it in step gets in the way of the port; Leaflet working on the branch is a convenience for comparing, not a requirement.

## Traps

- **Zoom is one level lower in MapLibre** (512 px world). The store, links and every `minZoom`/`maxZoom` in layer definitions keep Leaflet's numbers; convert only at the map (`maplibre/zoom.ts`). A raster source of `tileSize: 256` fetches tiles at the store's zoom, so tile zooms need no conversion.
- **One canvas.** Base maps and features share it, so a CSS filter or opacity on a pane has no equivalent: brightness becomes `raster-brightness-*` on raster layers, feature opacity a paint property per layer. The halo pane's group opacity (halos fading as one picture) has no direct equivalent: per layer, overlapping halos darken each other.
- **Features over the maps go by `beforeId`** once they are `<Layer>`s: react-maplibre defers a layer whose `beforeId` is missing, so add them top first.
- **A vector map is a whole style**, merged under its map's id (`<id>/<source>`, `<id>/<layer>`). A style holds one glyphs URL, the lowest vector map's, so another map's fonts may be missing; each map's sprite loads under its own id, but icons are found by plain name in the lowest map's only. A vector style's opacities given by expressions aren't faded, and brightness and feature size don't reach vector maps yet.
- **A min zoom of 0 is negative in MapLibre**, which refuses the whole layer: clamp it.
- **Rotation, pitch and fractional zoom** break pixel-exact raster: tiles are resampled. Pixel-exact can only hold at bearing 0, pitch 0, on its zoom grid.
- **Render-time reads of the map** freeze under the React Compiler, as with Leaflet (`doc/react-compiler.md`): read the map in effects and handlers only.

## Map preferences in MapLibre

- **Max zoom**: `maxZoom` minus one. Done.
- **Zoom step**: MapLibre's own `zoomSnap`, which snaps the wheel's target, +/−, double-tap, inertia and camera calls. A gesture it misses (a pinch released without inertia) eases on to the next step in its direction (`snapGestureZoom`). Done. Its grid has no offset, so pixel-exact needs its own snapping. The step applies only while a raster map is drawn (`effectiveZoomSnap`, which the reducer's `acceptZoom` uses too): vector maps alone zoom freely, and "Free" keeps raster maps free as well. Rotated, the step stays, keeping labels and icons at their size.
- **Resolution scale**: the map's `pixelRatio` (set at creation) and the `@Nx` tile variant. Done for the plain case.
- **Pixel-exact tiles**: MapLibre's zoom shifted by `zoomGridOffset` against the store's (`toMaplibreZoom`'s `offset`), the canvas at the screen's density, `raster-resampling: nearest` while north-up. MapLibre's `zoomSnap` can't snap to the shifted grid, so the wheel is ours there (`steppedWheelZoom.ts`) and `handleMoveEnd` re-snaps every other gesture, around the point it zoomed at. Done. Proposed upstream as a `zoomSnapOffset` option ([maplibre-gl-js#9304](https://github.com/maplibre/maplibre-gl-js/issues/9304)); once it lands, both go.
- **Feature size**: raster via `tileSize` (`256 × scale`), `scaleWithDpi` layers at 128 on a dense screen; the `@Nx` pick is shared with Leaflet (`tileScale.ts`). Done for raster; vector styles need their symbol and line sizes scaled.
- **Map brightness**: `raster-brightness-min/max` from `brightnessRange`, which Leaflet's CSS filter is derived from too. Done for raster.
- **Features opacity**: per feature layer, once there are any.
- **Map background and checkerboard**: the container's CSS behind a transparent canvas (`mapBackground.ts`, shared). Done.
- **Direction indicator, distance and bearing**: part of the location feature; ported with it.

## Leaflet-specific implementations

- **Hotline** (`react-leaflet-hotline`, colorized tracks): a `line-gradient` layer on a source with `lineMetrics: true`, stops at each vertex's share of the line's length, built from the existing colorizers. One source per colorized line.
- **Gallery layer** (canvas tiles drawn in the browser): served as MVT by the API, drawn as a vector source with `circle` and rotated `symbol` layers. Colorize-by becomes data-driven paint, the filter a tile URL parameter or a `filter` expression, `dirtySeq` a URL parameter that busts the cache. Needs an MVT endpoint in freemap-v3-api.
- **Parametric shading** (WebGPU per tile): a raster source on a custom protocol (`maplibregl.addProtocol`), whose handler runs the existing per-tile pipeline and returns the tile's image. The tile pipeline stays; only the Leaflet `GridLayer` around it goes.
- **Premium tiles**: the bearer token via `transformRequest`; the "premium only" placeholder tile from a custom protocol. Until then a premium map's source stops below `premiumFromZoom`, its deepest free tile drawn enlarged.
- **Servers without CORS** (`cors: false`, e.g. public transport): WebGL takes no tile without CORS, where Leaflet falls back to a plain `<img>`. They need a proxy, or stay Leaflet-only until one exists.
- **The tile protocol** (`fmtile://`; `protocolTiles.ts` builds the URLs, `tileProtocol.ts` answers them): MapLibre's way to a tile's request and response, where Leaflet's tile layers had their own. It fills `{z}/{x}/{y}` and `{bbox-epsg-3857}` itself, and per URL it can skip by coverage, fall back to the layer under a detail, note the tile's datasets, and go through the WMS proxy. Premium tokens and placeholders belong here too.
- **Detail over coverage** (`CoveragePane`): two raster sources, the detail right over the layer's own (`drawnLayers.ts`), both through the protocol, which answers an empty tile where the coverage says the other has it (the own tiles where the detail covers them whole, the detail's where it has nothing). Done.
- **Tile attribution**: the protocol reads `X-Attribution` off each renderer tile and notes it by `<type>/<z>/<x>/<y>` (`noteTileKeyCodes`); on each move the map names the tiles on screen (`viewTiles.ts`, by the tile zoom MapLibre picks for the tile size) to `setViewTiles`, and `tileAttribution.ts` credits them by Leaflet's rule: one tile not reported, the layer unknown. Done.
- **WMS**: the API's cached tiles where it keeps them; else GetMap tiles (`{bbox-epsg-3857}`), a catalog map's through the protocol with the API's proxy where the page can't reach it, as WebGL takes no image without CORS. A map Leaflet draws as one image per view (not `tiled`) is tiles here too. Done; the viewshed as an `image` source updated on `moveend` is still to do.
- **Color layer**: a `background` layer. Done.
- **Presets**: their layers in the preset's place, each faded by the preset's opacity (Leaflet fades the preset's pane as one). Done.
- **Offline maps**: as `Layers.tsx` draws them (`toCachedLayerUrl`, `drawnEnvelope`, `getCachedTileScale`), the service worker answering. Done.
- **Weather radar**: a raster source per frame, cross-faded by `raster-opacity`.
- **Leaflet tuning** (`leafletTooltipFixes`, `leafletTileZoomFix`, `doubleTapDragZoom`, `boxZoomTolerance`, `touchMouseCompat`, `snapToDevicePixels`, `wheelZoomCalibration`): each checked against MapLibre's own behavior and dropped where it has no counterpart to fix.

## Open questions

- 3D terrain over the surface model too: the terrain service will serve `/dsm/terrarium/…` and `/dsm-dtm/terrarium/…` once the DMP dataset is in; a choice of model beside the 3D toggle.
- More vector maps in the library from free services without a key (OpenFreeMap's OpenMapTiles styles, others): their terms, attribution and request limits, each as a library entry (`doc/map-library.md`, `llms-layers.md`).
- Gallery MVT: which attributes the tiles carry, and whether filtering is done by the API or by expressions.
- WebGL on low-end phones: frame rate and memory with several raster layers.

## Steps

1. [x] Engine flag, MapLibre map with plain tile layers (library and custom, not in presets, not offline), stacked as in Leaflet, the view synced both ways, and the map preferences: max zoom, zoom step, resolution scale, pixel-exact, feature size, brightness, background. The map toolbar no longer waits for a Leaflet map.
2. [x] Map controller; the processors use it, so search, fit-to-bbox, following and the rest work in both engines. A fit goes down onto the zoom step in force, as Leaflet's does. `mapStateHandler`'s following rules in MapLibre's sync: a zoom toward a point and a two-finger touch end following.
3. [ ] The rest of `Layers.tsx`. Done: WMS, color, offline maps, presets, detail over coverage. Left: premium tiles past the free zooms (token and placeholder, through the protocol), servers without CORS but catalog WMS, the gallery, shading, radar and viewshed layers.
4. [x] Vector maps merged into the style, with the language switch (`localizedTextField`, shared with the Leaflet bridge). Left: other maps' icons and fonts, faded expression opacities, brightness and feature size for vector maps.
5. [ ] Read-only overlays from GeoJSON selectors: search results, objects, data viewer tracks (line gradient for colorize), changesets, wiki, events, location.
6. [ ] Tiles drawn in the browser: shading by custom protocol; gallery as MVT once the API serves it.
7. [ ] Interactive tools: drawing, route planner, measuring, picking modes, context menu.
8. [ ] Offline export, map-to-document export, radar, viewshed. Attribution done (the renderer's datasets by the tiles on screen).
9. [ ] 3D terrain and rotation in the UI, right after step 2 so everything ported later is built for a tilted, rotated map.
   - [x] The 3D toggle in the map toolbar (MapLibre only; `terrain3d`, persisted): the terrain service's Terrarium tiles as `raster-dem` (`TERRAIN_SOURCE` in `mapStyle.ts`), tilt allowed and eased into, the zoom free (`effectiveZoomSnap`). Off, the map goes flat and north-up, the way back from rotation too. Tiles past zoom 15 carry the premium token (`transformRequest`); without premium the source stops at 15, as the server's "premium only" picture would be read as elevation. Bounds while tilted are what is near the center (`viewBounds`), as the view reaches the horizon.
   - [x] Bearing and pitch in the store and links (`map=zoom/lat/lon/bearing/pitch`, the last two only when not 0), persisted; the 3D toggle sets the pitch through the store. A compass button, in 3D or while turned: its arrow follows the bearing and tilt on every frame (`MapController.onMove`), a click turns north, the next lays flat; disabled with nothing to reset.
   - [x] The map details' WMS feature query asks about a north-up window of the screen's size and scale centered on the point, so it lines up however the map is turned or tilted.
10. [ ] MapLibre the default; Leaflet, react-leaflet, react-leaflet-hotline and maplibre-gl-leaflet removed.
