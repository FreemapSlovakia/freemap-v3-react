# Viewshed overlay

What can be seen from one point on the map, rendered by the terrain service at
`https://terrain.freemap.sk` and drawn by `src/features/viewshed/`.

## The service

`POST /viewshed` returns `multipart/form-data`: a JSON `meta` part and an image
part — a square RGBA raster in Web Mercator, centred on the viewpoint and
transparent where nothing is visible. The full wire contract is the service's
own `docs/API.md` (in the `dem-pyramid` repo); what matters on this side:

- **`meta.bounds` is `[west, south, east, north]`**; the map draws it as a
  MapLibre `image` source on those four corners, stretched in projected space,
  which is exactly how the service drew it.
- **`radius` and `scale` are validated together** — the raster is
  `2 × radius / scale` on a side, and the pair must come to no more than 96 M
  pixels (9797 a side). `radius` itself reaches 300 km.

  **The tiers are set from the data, not from that cap.** The pyramid's finest
  level is 6.27 m over LiDAR and 30 m elsewhere, and the marcher steps by cell,
  so a finer raster is pixels carrying no information at quadratic cost — and
  the cost that bites is the payload, since near terrain at full resolution is
  all edges and edges do not compress (the service measures 9 MB for a 96 Mpx
  render). So each tier in `VIEWSHED_DETAILS` carries **a resolution and a pixel
  budget**, and `viewshedScale` takes the coarser of the two, never finer than
  the data and never so coarse that a short range draws a few dozen pixels.
- **Opacity is the projected area** of each patch of ground, not a flat stencil:
  a slope facing you is solid, one seen edge-on fades out. Most of a wide
  viewshed is distant, gently sloping ground and lands at 0.05–0.15, which the
  layer's own opacity cannot lift — the faintness is in the pixels. That is what
  `gamma` is for (`alpha ** (1/gamma)`, the Strength slider, default 2): a curve
  rather than a gain, since any multiplier big enough to rescue the far field
  drives the near field solid and throws the gradation away. `alpha_floor` is
  the blunt version — at 1 the overlay is a plain stencil. Neither can make
  hidden ground appear, so transparent still means exactly "not visible".
- **It is bare earth**, and only as good as the DEM behind it — 1 m LiDAR in the
  surveyed countries, 30 m GEDTM30 elsewhere.
- **The eye must be on the summit, not near it.** A viewshed is far more
  sensitive to the exact viewpoint than a panorama: from Gerlach's nominal
  coordinates the DEM reads 78 m below the true top and loses whole quadrants.
  `eye_search_radius` only softens that — it samples a ring of eight points at
  exactly that radius, not the disc inside it, so a wider one can step over the
  summit. Putting the eye on the top properly means snapping a picked peak to
  the local DEM maximum, which nothing does yet.

Everything about talking to the service — the bearer token, the `X-Job` progress
token and its `EventSource`, and what a failure means — is
`src/shared/terrainService.ts`, shared with the panorama; see `doc/panorama.md`
for the CORS the vhost has to answer with. The renders share one queue, so a
viewshed can wait behind a panorama and says so.

## A layer, not a tool

The overlay is in the layer registry (`v`, `technology: 'viewshed'`) and reaches
the map through `drawnLayers` like any other; `MaplibreViewshedLayer` adds the
rings and the eye. What it is _of_ lives in the
feature's own slices, the way the weather radar's does:

- `viewshed` — the viewpoint, the render in flight and the finished
  `ViewshedRenderInfo`. The image itself is an object URL, so it lives in
  `renderHolder.ts`, which also holds the claim a render checks before it
  installs anything.
- `model/selectors.ts` — the grants premium allows and whether the overlay is
  still of what the controls say. Derived in one place, so the request, the
  toolbar, the layer and the link cannot disagree.
- `viewshedSettings` — range, detail, eye, target height, colour, strength and
  minimum opacity; persisted. The colour inks the eye marker and the staged
  circle as well as the wash, so pin and picture read as one thing — the
  panorama's marks follow its own `groundColor` the same way.

`ViewshedMenu` is its toolbar, gated on the layer being on and collapsible like
the radar's. Turning the layer on with nowhere to look from raises the picking
mode (`viewshedLayerProcessor`), which is what makes the first render an
explicit act. Beside the eye button it carries a `PlaceActionsButton` for the
viewpoint — the map context menu's own items, minus the viewshed from here,
which is what is already on screen.

The layer's registry entry credits only Freemap. The terrain models and their
credit lines come from the render (`meta.sources`), and `Attribution` adds them
past its country filter — a 300 km disc is not narrowed by the viewport it is
looked at from. See `doc/panorama.md`.

A `HintMark` beside the layer's name carries what the overlay does not promise:
the layer has no window of its own to lay a panel over the way the panorama
does. Only the viewpoint sensitivity is the viewshed's own — what the terrain
model itself does not say is `general.terrain`, shared with the panorama so one
fact is translated once.

The toolbar keeps only the two settings worth reaching for often, range and
detail, and they ride one `SliderDropdown` the way the panorama's fov and detail
do — they trade against each other, a shorter reach buying a finer raster for
the same pixels. The rest — eye and target height, strength, minimum opacity,
colour — are in `ViewshedSettingsModal` (`#show=viewshed-settings`), for the
reason the panorama's are: they are all in the render key, so none of them moves
what is on screen, and a stray click on a slider would cost a render. The
heights are typed rather than dragged, being figures one knows. It edits a draft
and writes it on Save, as the panorama's modal does — saving stages, and Update
pays.

## What premium grants

Distance and detail, the two settings that decide what a render costs: without
premium the range is held at `FREE_RADIUS_MAX_KM` (20 km) and the tier to what
`FREE_PIXELS` affords _at the reach being rendered_ — the raster the free reach
comes to at the coarsest tier, so nothing an account had is taken away, but a
short viewshed spends the same allowance on detail instead. 20 km still buys
the coarsest; 10 km buys `fast`, 5 km `detailed`. Pixels rise with the tier, so
the affordable set is a prefix and its last member is the ceiling — unlike the
panorama's ray budget, which is not monotonic and has to be searched.

`MIN_SIDE_PX` floors the raster, so at a short reach the coarsest tiers run
together: at 5 km `superfast` and `fast` both come to 16.67 m/px. Two slider
stops then draw the same picture — the render key holds the scale rather than
the tier, so the second of them costs nothing and raises no Update.

**The service clamps neither**, so `grantedViewshed` in `request.ts` is the only
thing keeping the request honest — everything that speaks about what is on the
map (the request, the render key, the circle, the toolbar) reads the granted
figures rather than the stored ones, or it would claim a picture nobody
rendered.

Both sliders stop where the grant does and wear a `PremiumGem`, which is the
purchase link: a handle that ran past the grant would stand where nothing is
rendered, which a menu offering a locked row does not have to worry about. The
stored choice is kept either way, so premium grants it back silently.

## The render is an explicit act

A render is seconds of a server that runs one at a time, so:

- **Nothing renders on map movement.** Only `viewshedPick` — OK on a picked
  viewpoint (a click or an address only stages `mapPick.position`), the GPS fix, or
  a link's `viewshed=` — and the toolbar's Update button.
- **Dragging the eye stages a place** (`viewshedMoveViewpoint`); so does every
  setting. Whether what's on the map still answers for the controls is
  **derived**: `viewshedRenderKey(viewpoint, settings)` is stored on the render
  and compared against the current one, so nothing has to set a dirty flag. The
  range circle is dashed exactly while they disagree.
- **A staged place leaves the rendered one behind**, faded, with the range it
  actually looked out to — `render.radiusKm`, which is why the render carries it
  rather than deriving it from the settings the pin has moved away from. The
  panorama does the same with its own eye; see `doc/panorama.md`.
- **A new render aborts the one in flight** rather than queueing behind it —
  `CANCEL` in `renderHandler.ts`. The layer going is one of its triggers,
  whichever way it went.

## The link

`viewshed=lat,lon,radiusKm`, written only while the layer is on — the layer
itself rides in `layers=`, so a link that carries one carries the other. The
image is not in the link: arriving with a viewpoint renders it again. A radius
that arrives on its own is staged, not rendered; only the viewpoint pays.
