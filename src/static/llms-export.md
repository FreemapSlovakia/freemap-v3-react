## Sharing and export

### Share / Open in external app

- Access: Main menu > Share / Open in external app

Opens a submenu. While a selected feature's toolbar offers "Open in" (a drawn point, a search result, a map object, an OSM note, a route point), the <kbd>j</kbd> chords open that feature instead of the map view, and this submenu stops showing them — for an OSM element or note, OpenStreetMap, JOSM and iD open the element itself. <kbd>j</kbd> <kbd>c</kbd> always copies the page URL.

- Copy page URL <kbd>j</kbd> <kbd>c</kbd>
- Share location
- OpenStreetMap <kbd>j</kbd> <kbd>o</kbd>
- JOSM <kbd>j</kbd> <kbd>j</kbd>
- iD <kbd>j</kbd> <kbd>i</kbd>
- Osmose
- Freemap (Android) — Android only; opens the place in the Freemap Android app, or its Google Play page when not installed
- Mapy.com <kbd>j</kbd> <kbd>m</kbd>
- Google Maps <kbd>j</kbd> <kbd>g</kbd>
- Apple Maps <kbd>j</kbd> <kbd>a</kbd>
- Waze
- Map app — Android only; a `geo:` link, so Android offers every installed map app (Google Maps, Locus, OsmAnd, …)
- Google Street View <kbd>j</kbd> <kbd>s</kbd>
- Mapillary <kbd>j</kbd> <kbd>l</kbd>
- Panoramax <kbd>j</kbd> <kbd>x</kbd>
- F4Map <kbd>j</kbd> <kbd>4</kbd>
- Peakfinder <kbd>j</kbd> <kbd>p</kbd>
- Strava
- Geocaching
- Windy <kbd>j</kbd> <kbd>w</kbd>

Targets with data in one country only appear when the shared place lies in it:

- OMA (SK)
- Hiking.sk (SK, CZ) <kbd>j</kbd> <kbd>h</kbd>
- ZBGIS (SK) <kbd>j</kbd> <kbd>z</kbd>
- Relief.sk (SK) — 3D terrain; also receives the planned route, drawings and other map content (not photos) and drapes them on the terrain
- ČÚZK (CZ)
- basemap.at (AT)
- Geoportal (PL)
- Atlas okolja (SI)
- Geoportale Nazionale (IT)
- ARKOD (HR)
- Géoportail (FR)
- Iberpix (ES)
- MapasPT (PT)
- Topomapviewer (BE)
- PDOK (NL)
- Norgeskart (NO)
- Min karta (SE)
- Karttapaikka (FI)

### Map export to image/document

- Access: Main menu > Map export to image/document
- Keyboard shortcut: <kbd>e</kbd> <kbd>p</kbd>
- URL path: `/#show=map-to-document-export`

Opens a modal to export the map as an image or document. Options:

- Export area: visible area, or a rectangle drawn on the map
- **Size and detail** (a bordered group, its fields in one wrapping row):
  - **Zoom level** (5–20) — what the map shows; nothing else changes it. It starts at the map's current zoom when the modal opens and again after an area is drawn. Zooms 19–20 need premium, as the map's own tiles do: without it the field is marked invalid with a premium gem and the export is disabled (the renderer refuses such an export too). The export sends the user's token, which the renderer passes on to the background's tile server
  - Without premium a raster background is fetched at most one zoom below its premium tiles (the detailed and parametric shadings from 16, the orthophoto from 20); the raster alert then carries a premium gem, and the Background menu marks a map whose tiles for the current settings would be premium
  - **Scale** (1 : N, true at the area's centre) and **Print size** (width in cm; the height follows the area) — one value in two units
  - **Map resolution** (DPI) and **Image size** (width in px; the height follows the area)
  - Image size = print size × DPI, so two of scale, DPI and image size set the third. Each has a lock: a locked value never changes, and the others adjust around it. Typing a value locks it; the lock button unlocks it again (or locks the value shown). With two locked the third is read-only. With fewer locked, the scale holds before the DPI, so a typed image size changes the DPI. An unlocked scale follows the zoom; a locked one stays, and a zoom change then only makes text and symbols (lines, icons) print larger or smaller — an info alert under the fields gives their size in percent of normal, a warning outside 50–200 %
  - The files carry the DPI, so they print at the stated size. At most 10 image pixels per map pixel (what 960 DPI gives at the zoom's own scale); beyond that the computed field is marked invalid. The renderer caps the pixel count at the zoom (DPI aside), so a large area at a high zoom is refused with a message naming the highest zoom that fits
  - With a raster background, an alert under the fields names the zoom of the background tiles the renderer fetches — `round(zoom + log2(image px per map px))`, capped at the background's highest zoom — and how much they are enlarged or reduced, or "1:1". When not 1:1, **Map background raster 1:1** snaps image px per map px to the nearest power of two (×1–×8, not past the background's highest zoom) by locking the image size; the DPI or the scale, whichever is unlocked, follows (the DPI when neither is). Disabled with both locked
- Server-rendered layers:
  - **Background** — what fills the ground: **None** (transparent where no layer covers it), **Outdoor map ground cover** (land cover, sea, water, piers, bridges, solar plants, trees; the default), or a raster drawn beneath everything else: any installed base map that the offline export offers, other than the outdoor map's own (the Slovak and Czech orthophoto for Aerial, the detailed shading, older orthophotos, and every shading map — the library's and the user's own — with the settings it is drawn with, or was last set to). Free. Remembered, but each opening starts on the map's active base map where it is one of these (the Outdoor map picks its ground cover). A map limited to some countries warns when the area reaches past them; the rest of the area is white or transparent
  - **Outdoor map layers** toggle buttons: **Roads, features and labels** (the rest of the outdoor map: roads, paths, waterways, symbols, names) and **Buildings**, both on by default, then contours, shaded relief, hiking/bicycle/ski/horse trails, hiking difficulty (SAC scale), MTB difficulty (S0–S6), road smoothness, guideposts
  - Anything short of the whole map (ground cover, roads and buildings) without a raster background needs a format with transparency (PNG, WebP or SVG); JPEG and PDF are disabled then, and a chosen one gives way to WebP — switched to lossy when it replaces JPEG, so the compression the user picked is kept
- Own map-feature sources to draw on top (only those with data are selectable, same set as the map data export): found route (always with its start/finish/stop markers), objects (POIs), photos, drawing and data lines/polygons/points, live tracking, highlighted map feature
- Glow: optional glow/shadow drawn around all own map-feature markers and lines, with configurable color (incl. opacity) and width
- Labels: configurable color (no opacity), size, and weight of own map-feature labels
- Drawing order: Topmost or Natural
- Map decorations, each a toggle: **Logo** (the freemap.sk or freemap.eu logo, by the domain the app is served from, top left), north arrow (top right), scale bar (bottom left), attribution line (bottom right, composed by the renderer from the datasets it drew), and **Legend** — a panel beside the map, widening the image past the chosen paper size at the same DPI, listing in the user's language the outdoor-map symbols the exported area shows, by section; with it the area's pixel limit counts double
- Format: JPEG, PNG, WebP, PDF, or SVG. JPEG and WebP take a quality (0–100), each remembering its own (JPEG 90, WebP 80); WebP's quality field is preceded by a joined **Lossless** / **Lossy** pair, defaulting to Lossless, which is a different codec and takes the number away — on a map render it is both exact and usually smaller than lossy at any quality

The groups appear in the order: area, **Map** (background and layers), **Map data** (own features, glow, labels, drawing order), **Size and detail**, decorations, format.

While the export runs the modal stays open with its controls disabled and a spinner on the export button; only Cancel stays active (cancelling asks for confirmation and aborts the request).

When the export finishes the modal switches to a result view in place of the options, naming the file and its size and listing the credits it must be shown with: Freemap, then whatever the exported features earn (the routers, when a planned route is included, and the background's sources unless it is a shading), then OpenStreetMap and the datasets the render reports having actually drawn from (a shading background's elevation datasets among them), the global fallback models last (codes the licence catalog cannot name are listed as they stand). A route routed by OSRM adds FOSSGIS' "report a map error" link, which is shown but not copied — it is a link or it is nothing. The attribution burnt into the image is composed by the renderer from the same list, in the same order, so the two agree. The file is not downloaded by itself: a **Save** split button saves it, with **Open in a new tab** (not for SVG) and **Copy attribution** behind its caret. Saving closes the modal and leaves a toast repeating the credits, so they survive the window they were read in. **Back** returns to the options as they were, for another export. Leaving the result without saving it — Back, Close, <kbd>Esc</kbd> or the backdrop — asks for confirmation first, since the render would be lost; having opened it in a tab counts as having it and skips the question.

### 3D terrain model

- Access: Main menu > 3D terrain model (marked experimental)
- Keyboard shortcut: <kbd>e</kbd> <kbd>3</kbd>
- URL path: `/#show=terrain-model`

Generates a 3D-printable model of the terrain of an area as a binary STL file, or as a 3MF with map features in colour for a multi-colour print — a closed solid with flat walls and a flat bottom, in millimetres. Options:

- Area: visible area, or a rectangle drawn on the map
- A **3D preview** to turn by dragging and zoom with the wheel or a pinch; it stops above the horizon. Until a model is created it shows the area smoothed, at preview resolution (about 250 000 points, 90 000 on touch devices), following exaggeration and base thickness at once and refetched half a second after the area changes; it does not show simplification. Once **Create model** has built the model, the preview shows that model triangle for triangle, flat-shaded as a slicer shows it, simplification included; changing the area, width, exaggeration, base, simplification, the coloured feature sources, landcover or its smallest detail, line width, point size or filament colours returns to the area view (features changed on the map later do not: they are taken when the model is built). **Map on the preview** under it (remembered) drapes nothing (**Plain**, the default) or a map chosen there: any installed base map drawn from image tiles other than the shading maps — each with its detail layer where it has one, so Aerial includes Freemap's orthophoto over Slovakia and Czechia — with one credit line beneath for what the preview shows — that map's sources and the elevation datasets, by type as on the map. It does not follow the map on screen; a map whose tiles can't be read leaves the preview plain
- **Model dimensions** (width × depth, mm) and **Scale** (1 : N): typing any one of the three recomputes the other two, as the depth follows the area's shape. A new area starts with its longer side at 200 mm, resetting a typed size. Below them the modal shows the **Horizontal resolution**: the grid step on the ground, in metres. The step is one pixel of the finest elevation data the account may read (about 3 m without premium; premium goes down to the source's own resolution, sub-metre where it is lidar), but no finer than 0.05 mm and within a point limit (1 000 000 without premium, 4 000 000 with). Without premium, where premium's limits would make this model noticeably finer and it would still fit the tile limit, a note gives both figures ("With premium access 💎, the horizontal resolution goes down to 0.42 m where national terrain models are that fine, instead of 3.1 m"); the premium gem opens the purchase flow. The offer is hidden while a model is being built. The data is read at least twice as dense as the grid and averaged into each cell
- **Height exaggeration** (1–5×, default 1.5×) and **Base thickness** (mm under the lowest point, default 3), both remembered
- **Map features in colour**: toggles for the planned route (its active alternative and waypoints, or the isochrones), drawn lines, drawn areas, drawn points, tracked devices and search results, each enabled while the map has some. The chosen features are coloured on the model in their own map colours: lines **Line width** wide (mm on the model, 0.2–10, default 2), points as discs of **Point size** (mm, 0.5–20, default 3), areas filled where their fill on the map is at least half opaque, else only outlined (an outline is also drawn where the map draws one). A route coloured per travel mode takes one colour. Only features reaching into the area count. **Landcover** (a toggle beside them, remembered) colours the model by OpenStreetMap landcover under the features, in seven classes — farmland, meadows and grass, built-up areas, forest, rock and scree, glaciers, water — each a row of the filament list like a map colour; **Smallest landcover detail** (mm on the model, 0–10, default 1.5, remembered) smooths away what is narrower — thin strips, spurs, jagged edges, bare gaps between landcover areas — by a morphological opening of each class with a disc of that diameter, so every class's own parts are at least that wide; a point its class lost takes the class of the nearest part kept, which can leave such a filled gap narrower. Such detail prints as noise. The preview computes the landcover on the model's own grid, in the background with a spinner in its corner, so it shows what prints; as the grid is discrete, the setting takes effect in steps of a grid point. Landcover adds OpenStreetMap to the credits. While it loads, or when it could not be loaded, **Create model** waits; unticking Landcover builds without it, and ticking it again retries. **Filament colours** lists the ground and each distinct map colour, labelled with the features using it, each with the filament colour it prints in, by default the map colour itself; map colours given the same filament colour share a filament. A map colour's checkbox leaves its features off the model; with all unticked the model is a plain STL. The ticked sources, sizes, the ground colour, the colour mapping and the unticked colours are remembered, the last two per map colour. The area view draws the features over its texture, or over the ground colour without one; the built model shows its colours triangle for triangle, and the map picker is hidden. Such a model's file is written right after it is built ("Writing the 3MF") and downloads as `freemap-terrain.3mf` (**Download 3MF**), each triangle coloured through the 3MF materials extension's colour group, which Bambu Studio maps to filaments on import, and painted with its filament number, which Orca-based slicers such as OrcaSlicer and Snapmaker Orca read (the filaments and their colours are set up by hand; the ground stays unpainted, so filament 1); the file's metadata names the sources to credit and Freemap as the application. Simplification keeps the grid's full detail along colour edges
- A model is refused, with a message, for an area that would take more than 1200 elevation tiles (zoom in or select a smaller one) or that crosses the 180th meridian

**Create model** reads the heights from the same elevation tiles as the parametric shading layer and builds the model in the browser on every grid point; **Download STL** then takes its place and saves `freemap-terrain.stl` without building again. A **Model simplification – maximum vertical deviation** slider (Off, then 0.002 to 5 mm in 21 steps; remembered, Off by default) merges triangles while the surface stays within that height of the data, for a smaller file at the cost of faceted slopes — the top steps give a low-poly look; with it set, the grid is held to 2 000 000 points, which is what the simplification can take; progress is shown and Cancel stops it. The settings are then hidden — only the model view, the map picker and what follows show — the modal states the model's height, its triangle count and file size, and the footer offers **Back** to return to the settings as they were (dropping the model; a visible area follows the map again). Back or Close asks first while the model has not been downloaded; the modal warns when the premium elevation tiles were refused (the model is then built from the finest free data, about 3 m, rather than failing), or when part of the area has no elevation data (flattened to the lowest point), and, as the map export does, lists the sources to credit when publishing or sharing the model: OpenStreetMap (and the router, for a planned route) when landcover, coloured search results or a planned route are on it, and the elevation datasets it was built from. Below it the modal asks, as a request rather than a licence condition, for a mention of Freemap with its link; the STL header names Freemap too.

### Map data export

- Access: Main menu > Map data export
- Keyboard shortcut: <kbd>e</kbd> <kbd>g</kbd>
- URL path: `/#show=map-features-export`

Opens a modal to export the user's own map data as a GPX, GeoJSON or KML file. The KML option emits a self-contained KMZ (zipped KML plus packaged PNG marker icons) when point icons are present, and a plain KML otherwise. Exported drawing features round-trip losslessly back into Freemap — style, icon, label, the line/polygon distinction and polygon holes are preserved (GeoJSON and KML carry holes as interior rings natively; GPX, which has no polygon type, carries them as sibling tracks linked by a private extension) — and for other apps the marker icons and styles are additionally mapped to their nearest Garmin (BaseCamp), OsmAnd and Locus equivalents so they still render sensibly. Only the data types that actually have something on the map are selectable:

- found (planned) route, optionally including stops
- objects (POIs)
- photos (in the visible map area)
- drawing and data — points, lines, polygons (each its own toggle)
- live tracking
- highlighted map feature

When a single map feature is selected (a point, line or polygon of Drawing and data, an object, a live track, the planned route, or a lookup result), an **Only the selected item** toggle appears (on by default) that narrows the export to just that one feature instead of its whole source.

For the file/share/Google Drive/Dropbox targets an **Elevation** control chooses whether to fill elevation from the elevation API into exported points, lines and the planned route: _Keep recorded_ (leave as-is), _Fill missing_ (only coordinates lacking elevation), or _Override all_ (replace every elevation). Polygons are always skipped.

While the export runs its controls are disabled and a spinner replaces the icon on the export button. **Close** stays active: it gives up on the export — one that is filling elevation is abandoned outright, while one that is not carries on and downloads its file with the modal already gone.

The target can be a downloaded file, the device share sheet, Google Drive, Dropbox, or Garmin Connect. **Share** hands the exported file to the operating system's share sheet (send it to a messenger, mail app, or a hiking app); it is offered only in browsers that let a page share files at all. Chromium-based browsers share no geo formats, so there the file travels as plain text with a `.txt` suffix appended to its name (`freemap-export-….gpx.txt`), which a note under the target explains. If the browser refuses to open the share sheet at all — an export slow enough to lose the click that asked for it — the file is downloaded instead and a message says so. Exporting a planned route to Garmin Connect as a course (experimental) requires a connected Garmin account and lets the user choose a course name and activity type (running, hiking, mountain biking, trail running, road/gravel cycling, other).

### Maps for GPS devices

- Access: Main menu > Maps for GPS devices
- URL path: `/#show=document/exports` (legacy `/#document=exports` still works)

Opens a modal with instructions to get various maps for GPS devices:

- Garmin (+BaseCamp)
- Locus
- Orux maps
- BackCountry Navigator
- BikeComputer
- XCTrack

### Offline maps export

- Access: Main menu > Offline maps export
- Keyboard shortcut: <kbd>e</kbd> <kbd>m</kbd>
- URL path: `/#show=offline-map-export`

Opens a modal to download a map in offline formats (MBTiles or SQLiteDB).
Selection can be the current visible map area or a rectangle drawn on the map.
The maps offered are Freemap's own tile maps that have an export price (see the creditsPerMTile column in [Map Layers](/llms-layers.md)) — the Outdoor and KST maps and the outdoor overlays among them — as are the parametric shading map and every custom shading map, each exported with its own shading. The same tile maps, and only those, can be downloaded as offline maps.
A map with data only in some countries (the aerial map exports only its Slovak and Czech orthophoto) shows a warning when the selected area reaches beyond them.
Users can select the desired zoom range and, for maps offering hi-DPI variants, the tile scale.
The modal summarizes the tile count, the estimated file size (sampled from real tiles of the selected map, area, zoom range and scale) and the price in credits.
Link to the map prepared for download is emailed to the account's confirmed email address; without one the export is disabled, and the modal links to Account › Personal information to add and confirm it.

### Embed map

- Access: Main menu > Embed map
- Keyboard shortcut: <kbd>e</kbd> <kbd>e</kbd>
- URL path: `/#show=embed`

Opens a modal to configure the map for embedding into another website.

Users can configure:

- dimensions (w/h)
- language: **Automatic** (the visitor's browser's) or one of the UI languages, as `lang=`
- enabled features: search, map layer switch, find me (locate me), colorize legend, elevation profile, fullscreen, **Lookup panel** (the panel of a search result or a looked-up place; offered while search is on or a result is on the map), **3D and globe menu** (the ▴ beside the compass; the compass itself stays) — `embed-ui=` URL param, an allow-list (`search`, `mapSwitch`, `locateMe`, `legend`, `elevationChart`, `fullscreen`, `lookup`, `mapViewMenu`); anything not listed is off, so a feature added later doesn't appear in an existing embed. Embeds made before it carry `embed=` flags off the defaults instead (`search`, `noMapSwitch`, `noLocateMe`, …), which still work
- while the map layer switch is on, **Maps in the map layer switch**: a tag input of the maps the switch offers — any library map, the user's presets and custom maps (their definitions go into the code). It starts with a small default set plus the maps on the current map, which can't be removed — `embed-maps=` with the `~`-separated ids. An embed without the param (made before it) offers every map installed by default
- layer toolbars (viewshed, radar, photos, events), offered while one of those layers is on: **Full**, **Name only** (the default; nothing to change — only the radar keeps its timeline, which says when the frame is from) or **None** — in `embed-ui=` as `layerToolbarsFull` / `layerToolbars` / neither (older embeds: `embed=layerToolbarsFull` / `noLayerToolbars`). In an embed a layer toolbar has no ×, only the collapse button, and the colorize legend collapses instead of closing. An embedded viewshed is the site owner's picture whatever the setting: its pin can't be dragged and its toolbar shows the range and detail as text, with no viewpoint picker, range slider or settings. Visitors are never signed in, so when the author is premium and the viewshed's range or detail exceeds the free tier, the wizard warns at what extent it renders for visitors
- **Show on the map**: which of the map's content goes along — the route, the drawing and data, the objects (POIs), live tracking; unticking one drops its URL params

The preview applies every change as it is made. Ready-made examples, one live map at a time with its code — routes, POIs, a place lookup, drawings, a GPX track, map layers, shading, photos, radar, viewshed, live tracking, 3D, a minimal map and a fixed language — are at `/embed-examples/`, linked from the wizard. Users can then copy and paste the generated iframe markup.

An embedded map is recognized by being framed at all, not by anything in its address, so any link it opens in a new tab lands in the ordinary app. It is set by its URL alone: it reads none of the preferences, maps or sign-in that the app keeps in the browser, so it looks the same for every visitor (the UI language follows the visitor's browser unless the URL has `lang=`). It shows no "Manage maps" gear, starts none of the keyboard chords, and refuses the modals that manage the visitor's own maps or account — the **Map manager** (custom maps included), **Offline maps**, **Caching while browsing**, **Map preferences**, **Elevation preferences** and the premium purchase — even when a `show=` in its own address names one. A premium gem inside an embed therefore opens the portal in a new tab with the purchase modal, rather than trying to sign the visitor in and charge them inside somebody else's page.

An embedded map can be looked at but not edited. Hovering a POI, a drawn feature or a route point shows its label, and a route's line the figures at that place; a route's distance and duration stand at its finish; clicking a POI, a search result, an OSM note, a tracked device or a Wikipedia article opens its panel without the editing actions; clicking a route's grey alternative switches to it. A colorized route or track shows its legend, without the button that opens the tool.

The page that embeds the map can drive it from JavaScript over `postMessage`: `{ freemap: { v: 1, id, call, args } }` runs a command and is answered with `{ freemap: { v: 1, id, result } }` or `{ …, error }`. The commands are the agent tools (see [Agent tools](/llms-agent-tools.md)) except those opening dialogs or tools (`open-dialog`, `open-tool`, `close-tool`, `open-drawing-tool`) and the bulk-data ones (`sample-elevation-grid`, `find-objects-in-area`), plus `pick-location` (the visitor clicks the map or searches a place; answers with `{lat, lon}`, or null when cancelled) and `list-commands` (names, descriptions and argument schemas). The map posts events as `{ freemap: { v: 1, event, data } }`: `ready`, `viewChanged`, `selected`, `layersChanged` and `routeComputed`. `/freemap-embed.js` wraps this in promises (`FreemapEmbed.attach(iframe)`, `call`, `on`), `/embed-examples/` has a palette of actions under each example's map that run their code against it, with an event log, and the manual chapter **The map on your web page** (`#show=manual/embed`) lists every command with its arguments and every event.
