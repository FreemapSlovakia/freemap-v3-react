## Map Layers

### Map toolbar

At the bottom middle of the screen: the featured and user-chosen maps as buttons, then zoom in (<kbd>+</kbd>), zoom out (<kbd>-</kbd>), the compass with its menu, find me, fullscreen (embedded maps only; elsewhere it is in the main menu) and, last, a gear opening [Manage maps](/llms-manage-maps.md) (hidden while a photo position or map area is being picked, and in embedded maps).

- A map that can't show at the current view stays listed with a button that fixes it — a magnifier (zoomed out past its minimum), a globe (outside its area) or both — which switches it on and moves the view there. Custom and offline maps follow the built-in ones, each alphabetically.
- The **⋮** button lists more maps, a **Filter maps** box and **Show all maps**. A filter also offers up to five matching maps that aren't installed (**Available maps**, those covering the view first): clicking one shows it without installing, its **+** installs it, and **All matches in the map manager** continues the search there.
- Where the map buttons don't fit (phones included), the toolbar shows none: the ⋮ button becomes a map button listing the toolbar's maps, with **Show more**. The scale sits at the bottom left beside the toolbar and the info button, moving up a row when they don't fit, and the toolbar takes the bottom row alone when even it and the info button don't fit together.

### Moving the map

- **Keyboard**, without clicking the map first: <kbd>+</kbd>/<kbd>-</kbd> zoom a level, the arrow keys pan (<kbd>shift</kbd> for a triple step).
- **One-finger zoom** on a touch screen: double-tap, hold the second tap and drag — down zooms in, up out, about the place tapped. A plain double-tap zooms a level in.
- **Turning and tilting**: a right-button drag (or <kbd>ctrl</kbd> + drag), or two fingers — twisting turns, moving both up or down tilts, up to 85°. How the right-button drag turns the map is a Map preference (see [Manage maps](/llms-manage-maps.md)). A tilted map zooms freely, whatever the **Zoom step** preference says.

The **compass** button's needle points north and lies back as the map tilts. Pressed, it turns the map north-up, keeping the tilt; pressed again, it lays the map flat; pressed on a flat, north-up map, it shows it in 3D (tilts it, turning the 3D model on if it is off); dragged, it turns the map by the sideways move and tilts it by the vertical one. Its menu (the arrow beside it) sets how the map is drawn, applied at once and remembered on the device:

- **Globe** — at low zooms the world is drawn as a globe, turning flat as it zooms in (fully from zoom 11). Off by default.
- **3D model** — what a tilted map stands on: **None** (it stays flat), **Terrain** (bare ground, everywhere; the default) or **Surface ↘ Terrain** (forest and buildings in Slovakia, bare ground elsewhere; offered while Slovakia is in view). Without premium the relief stops at zoom 15, so close up it is smoother.
- **Height exaggeration** — 0 to 5, default 1.

The search box finds these too: **Point north**, **Lay flat**, **Show in 3D** (tilts a flat map, turning the 3D model on if it is off) and **Globe**.

### Find me

**Find me** cycles through off; on, following the position (highlighted); and on without following, once the map is moved by hand (pressed, not highlighted) — a press then brings the map back and follows again; only a press while following turns it off. Zooming keeps following; panning, dragging, a two-finger touch and zooming toward a point (wheel, double click, one-finger zoom) end it.

Until the first fix the button shows a spinner. A refused permission switches locating off with a warning; no signal after half a minute, or no position possible, brings a warning too, but locating stays on, so a later fix is still taken.

The position is a dot with an accuracy circle and a direction beam that widens as the heading gets less certain; its source is the **Direction indicator** preference (see Map preferences in [Manage maps](/llms-manage-maps.md)): _Hidden_, _Direction of travel_ (GPS course, only while moving) or _Device compass_ (also standing still; only with orientation sensors; the default except on iOS, which prompts for it). It stays solid for 20 seconds after a fix, then dims until the fix is two minutes old, and remains as a faint last-known position.

With the **Distance and bearing** preference (on by default), once the map is panned far enough off the position, a crosshair marks the middle of the map, with a dotted line to the position and the distance and bearing from the position to it (e.g. "326 m · 226°") — the heading to walk to what is being looked at. The line and readout fade with the fix's age; the crosshair does not.

### Maps

Pre-defined map layers.

#### Field description

- **name** (human-friendly; as shown in the UI)
- **id** (internal type code; used in the `layers=` URL param)
- **layer** (base | overlay) — overlays are drawn on top of a base layer
- **technology** (tile | maplibre | wms | parametricShading | gallery | events | wikipedia | osmNotes | interactive | radar)
- **minZ / maxNativeZ** (minimum usable zoom / maximum native tile zoom; above maxNativeZ tiles are upscaled)
- **premiumFromZ** (zoom level from which premium access is required, if any)
- **creditsPerMTile** (offline-export price in credits per million tiles, if applicable; only a layer with a price can be downloaded as an offline map). The prices are the API's, served at `GET /downloadableMaps`; the column copies them
- **supersededBy** (id of the replacement layer, for legacy layers)
- **shortcut** (keyboard shortcut to toggle the layer, if any; ⇧ = Shift)
- **countries** (ISO 3166-1 alpha-2 codes the layer covers; blank = worldwide / not restricted)
- **notes** (attribution, experimental status, coverage quirks)

#### Layer registry

Mirrors `src/shared/mapLibrary/mapIndex.tsx`. A blank cell means the field is not set in the definition (worldwide / default / not applicable). ⇧ denotes Shift. Public transport (ÖPNV), the four MapTiler Vector maps, and the three VersaTiles maps start uninstalled, as do on freemap.eu the maps whose only country is sk; they are added from **Available maps** (see [Manage maps](/llms-manage-maps.md)).

**Base layers**

| name | id | technology | minZ | maxNativeZ | premiumFromZ | creditsPerMTile | supersededBy | shortcut | countries | notes |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- | --- | --- |
| Outdoor | X | tile | 5 | 20 | 19 | 3000 |  | x | Europe (~46) | © Freemap, OSM; multi-source national elevation/relief, GEDTM30 elsewhere |
| KST Hiking Trails | XK | tile | 5 | 20 | 19 | 1500 |  |  | sk | Outdoor map showing only official KST hiking routes; © Freemap, OSM; multi-source national elevation/relief |
| OpenStreetMap | O | tile | 0 | 19 |  |  |  | o |  | © OpenStreetMap |
| Aerial | S | tile | 0 | 19/20 | 20 | 1000 |  | s |  | © Esri worldwide; in SK and CZ the sharper national orthophoto (to zoom 20, © GKÚ, NLC; © ČÚZK) is drawn over it; premium applies to the orthophoto only, and the offline export and offline maps take only the orthophoto, so SK and CZ |
| Aerial (2017–2019) | J1 | tile | 0 | 19 |  | 1000 | S |  | sk | © GKÚ, NLC (legacy mosaic) |
| Aerial (2020–2022) | J2 | tile | 0 | 19 |  | 1000 | S |  | sk | © GKÚ, NLC (legacy mosaic) |
| Aerial (2022–2023) | J3 | tile | 0 | 20 |  |  | S |  | cz | © ČÚZK (previous cycle: east 2022, west 2023) |
| Public transport (ÖPNV) | d | tile | 0 | 18 |  |  |  | q |  | © MeMoMaps, OSM |
| Detailed terrain shading | 7 | tile | 0 | 20 | 15 | 1000 |  | ⇧h | sk | © Freemap; LLS DMR: ÚGKK SR |
| Parametric terrain shading | h | parametricShading |  | 18 | 15 |  |  | h |  | Shaded with the shading settings of its row in the Map layers panel, on the server or in the browser; national terrain models (so far SK, CZ, AT, CH, DE, NL, BE, LU, SI, HR, PL, IT, ES, FR, NO, SE, FI, DK, England and Wales) and the 30 m GEDTM30 elsewhere in Europe, each credited when the tiles on screen use it; © Freemap |
| OpenFreeMap Liberty | FL | maplibre |  |  |  |  |  | v |  | OSM data; OpenFreeMap, OpenMapTiles |
| OpenFreeMap Positron | FP | maplibre |  |  |  |  |  | b |  | OSM data; OpenFreeMap, OpenMapTiles; light grey |
| OpenFreeMap Dark | FD | maplibre |  |  |  |  |  | n |  | OSM data; OpenFreeMap, OpenMapTiles |
| VersaTiles Colorful | UC | maplibre |  |  |  |  |  | c |  | OSM data; VersaTiles |
| VersaTiles Gray | UG | maplibre |  |  |  |  |  |  |  | OSM data; VersaTiles |
| VersaTiles Dark | UD | maplibre |  |  |  |  |  |  |  | OSM data; VersaTiles |
| OpenStreetMap Vector | VO | maplibre |  |  |  |  |  |  |  | OSM data; MapTiler |
| Streets Vector | VS | maplibre |  |  |  |  |  |  |  | OSM data; MapTiler |
| Dataviz Vector | VD | maplibre |  |  |  |  |  |  |  | OSM data; MapTiler |
| Outdoor Vector | VT | maplibre |  |  |  |  |  |  |  | OSM data; MapTiler |
| Cadastre | WKA | wms |  |  |  |  |  | k | sk | © GKÚ |
| Tree Composition | WDZ | wms | 13 |  |  |  |  |  | sk | © NLC Zvolen |
| Forest Types | WLT | wms | 12 |  |  |  |  |  | sk | © NLC Zvolen |
| Geological | WGE | wms |  |  |  |  |  | l | sk | © ŠGÚDŠ |
| Hydrochemic | WHC | wms |  |  |  |  |  | w | sk | © ŠGÚDŠ |
| Solid colour | c | color |  |  |  |  |  |  |  | One colour all over, set in the Map layers panel; a blank base map, or a tint as an overlay. Not in the menu by default |

**Overlay layers**

| name | id | technology | minZ | maxNativeZ | premiumFromZ | creditsPerMTile | supersededBy | shortcut | countries | notes |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- | --- | --- |
| Photos | I | gallery | 10 |  |  |  |  | ⇧f |  | Own Creative-Commons photos (CC BY-SA 4.0 default; premium-only option) **and** geotagged Wikimedia Commons photos, in one layer; both shown from zoom 10 |
| Events | A | events | 7 |  |  |  |  | ⇧e |  | Shared-trip event markers, filtered from the layer's toolbar; shown from zoom 7, the selected one at any zoom |
| Wikipedia | w | wikipedia | 8 |  |  |  |  | ⇧w |  | Wikipedia |
| OSM notes | n | osmNotes | 10 |  |  |  |  | ⇧n |  | Open OpenStreetMap notes as pins, loaded from the OSM API; not in the toolbar by default. © OSM |
| Weather radar | R | radar |  | 9 |  |  |  | ⇧r |  | Animated precipitation radar. Premium: up to 6 h of history plus a 1-hour forecast; otherwise 2 h and no forecast. Data © EUMETNET OPERA — over Italy CC BY-SA 4.0 © Radar-DPC |
| Viewshed | v | viewshed |  |  |  |  |  | ⇧v |  | What can be seen from one chosen point, computed on the server from the terrain model (© Freemap; national LiDAR models, GEDTM30 elsewhere). Premium: further than 20 km, and detail past what the free pixel budget buys at the chosen range (a short viewshed already earns finer tiers) |
| Hiking difficulty | xs | tile | 12 | 20 | 19 | 500 |  |  | Europe | SAC scale of paths as dots, green (easy) to red (hard); transparent. © Freemap, OSM |
| Road smoothness | xq | tile | 12 | 20 | 19 | 500 |  |  | Europe | OSM `smoothness` of roads as dots on an 8-step ramp; transparent. © Freemap, OSM |
| MTB difficulty | xm | tile | 12 | 20 | 19 | 500 |  |  | Europe | OSM `mtb:scale` (S0–S6) of paths as dots; transparent. © Freemap, OSM |
| Hiking trails | xh | tile | 9 | 20 | 19 | 500 |  |  | Europe | Hiking routes, plus guideposts and route markers from zoom 13; transparent. © Freemap, OSM |
| Bicycle trails | xb | tile | 9 | 20 | 19 | 500 |  |  | Europe | Bicycle routes; transparent. © Freemap, OSM |
| Ski trails | xl | tile | 9 | 20 | 19 | 500 |  |  | Europe | Ski routes; transparent. © Freemap, OSM |
| Horse trails | xr | tile | 9 | 20 | 19 | 500 |  |  | Europe | Horse-riding routes; transparent. © Freemap, OSM |
| Contour lines | xc | tile | 12 | 20 | 19 | 1000 |  |  | Europe | The outdoor map's contour lines alone, from the same national elevation models (GEDTM30 elsewhere), for laying over aerial imagery, shading or another base map; credited by the elevation datasets its tiles report. © Freemap, OSM |
| Outdoor map without base | xa | tile | 5 | 20 | 19 | 1000 |  |  | Europe | The outdoor map minus what an aerial image already shows (relief, contours, land cover, water, buildings, trees), for laying over an aerial map or a shading layer (Parametric terrain shading, Detailed terrain shading). © Freemap, OSM |
| Forest tracks NLC (2017) | l1 | tile | 11 | 15 |  | 1000 | l2 |  | sk | © NLC Zvolen (legacy) |
| Forest tracks NLC | l2 | maplibre | 9 |  |  |  |  | ⇧t | sk | © NLC Zvolen |
| Cadastre | wka | wms |  |  |  |  |  | ⇧k | sk | © GKÚ (cadastre over aerial) |

Notes:

- The tools' interactive features (drawing, route, search, …) are not a layer: they are hidden all at once by **Show data layer** in the Manage maps menu, or <kbd>shift</kbd> <kbd>d</kbd>, and faded or hidden one by one in the Map layers panel (see [Manage maps](/llms-manage-maps.md)). An `i` in an older link's `layers=` is ignored.
- The `X` "Outdoor" base map renders hiking, bicycle, ski and riding trails together. The `xh`, `xb`, `xl` and `xr` overlays carry each activity's trails alone, and `xs`, `xm` and `xq` the grades, transparent, for laying over another base map such as aerial imagery or OpenStreetMap. `xa` is the whole Outdoor map without its own ground, for an aerial map or a shading layer beneath; it leaves contours out, and `xc` adds them, stacked under it by default.
- The `v` (Viewshed) overlay is not a map of anything until a point is chosen: turning it on asks where you stand, and the answer starts a render that takes seconds on the server. Its own toolbar sets the range (5–300 km; a link or a stored setting naming a radius between the stops — an older one written when 1–3 km were offered — is snapped to the nearest stop rather than dropped) and the quality tier, each tier showing the ground a pixel covers at the current range, and behind a cog a settings modal (`/#show=viewshed-settings`) with the eye and target heights (typed in metres), the colour, the strength and the minimum opacity; it offers Update whenever the overlay is of other settings, and beside the eye button a ⋮ menu treats the viewpoint as a place like any other — the map context menu's whole list, and "Open in…". A circle around the viewpoint shows how far it looks, dashed while that is a promise about the next render. The viewpoint marker can be dragged, which stages a new place rather than rendering: the eye the overlay was actually drawn from stays behind faded, with its own range circle, until the next render catches up. Without premium the range is capped at 20 km and only the coarsest detail tier renders — the other options stay in the menus, marked with a gem that opens the purchase flow; the quality button's own label turns amber while the tier is clamped, saying so without the menu being opened (the panorama's does the same). The image's opacity is the projected area of each patch of ground, so a slope facing you reads solid and one seen edge-on fades; the strength slider curves that so it can be read at a glance, and the minimum opacity turns it into a stencil. It is bare earth — no trees, no buildings — and the link carries `viewshed=lat,lon,radiusKm`, plus `viewshed-settings=` with whatever of the detail, eye and target height, colour, strength and minimum opacity differs from the defaults (`d:detailed/e:20/c:ff8800`), so the reader renders the same picture.
- The `R` (Weather radar) overlay is animated, with a toolbar and timeline of its own; see [Weather](/llms-weather.md).

##### Internal layer codes

The id values above are used in deep links via the `layers=` URL param: one base-layer code, optionally followed by `~` and the concatenated overlay codes (e.g. `layers=X~I` = Outdoor base + Photos overlay). Links with the removed ids `y`, `z`, `5` and `8` open `h` instead, and `Z` opens `S`. They are **advisory** for interpreting links and do **not** grant permission to scrape tiles or data; respect each layer's attribution and license.

Clicking a marker on the Wikipedia overlay selects its article, and its panel opens, docked over the map like a selected object's, with the article's title (a link to it on Wikipedia, in the UI language where the article has a version in it, else tagged with its language code), a carousel of Wikimedia Commons photos of the subject starting with the article's picture (as in an object's panel), the subject's Wikidata facts (described under **Map details** in [OpenStreetMap objects, details and changes](/llms-osm.md)), and the article's text without its tables, galleries and references, ending with a **Wikipedia · CC BY-SA 4.0** credit, while its marker wears the selection ring; the panel's × or <kbd>Esc</kbd> lets it go, and so does turning the layer off. The selected article is in the URL as `panel=wiki/<lang>:<title>`, and such a link turns the layer on (older links' `show=wiki/<lang>:<title>` still open it); an embedded map opens it too. An article that fails to load is let go, with the error reported. Clicking a pin on the OSM notes overlay selects the note: its pin gets the selection halo and its panel opens, docked over the map (on the right, or over the lower half of a phone's screen, where dragging its header shrinks it to the header or stretches it to the whole screen), headed **OSM note** (minimized, by the start of its first comment, with the latest comment's action, author and date on a line under it), with its comments (what, who and when), a book button in its header for the OSM notes chapter, and above the comments an **Actions** ⋮ menu with the map context menu's list for the note's place and an **Open in…** menu, whose OpenStreetMap entry opens the note's own page (to read, comment on or close it there), JOSM loads the note into its Notes layer (through remote control) and iD opens it on osm.org. Links in a comment open in a new tab; one to an OSM element is followed by **(show on map)**, which loads and selects that element in the app. The panel's × or <kbd>Esc</kbd> deselects the note, as does turning the layer off. The selected note rides in the URL as `panel=osm-note/<id>` (older links' `osm-note=<id>` still open it); a link naming a note the layer hasn't loaded fetches it and draws its pin with the layer on; one that can't be fetched (deleted, hidden, offline) reports the error and lets the selection go. Wikimedia Commons photos are part of the Photos layer and open in the gallery viewer like any other photo (legacy `/#show=wmc/<pageId>` and `/#wmc=<pageId>` links still resolve there).
