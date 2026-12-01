# Panorama viewer

The 360° view from a point on the map, rendered by the terrain service at
`https://terrain.freemap.sk` and turned into something to look around in by
`src/features/panorama/`.

## The service

`POST /panorama` returns `multipart/form-data`: a JSON `meta` part, a PNG
`image` part, and — when asked — a gzipped `depth` part. The full wire contract
is the service's own `docs/API.md` (in the `dem-pyramid` repo); what matters on
this side:

- **It is slow and serialised.** One render saturates the machine, so requests
  queue. About 9 s at 20 px/° over a full turn, and 27 s at 20 px/° ×9.
  Nothing may fire a render on map movement — see "The render is an explicit
  act" below.
- **Hanging up cancels the work**, within about a second, queued or running. So
  a new render must abort the one in flight rather than queue behind it. That
  is what the `cancelActions` in `panoramaRenderProcessorHandler` are for.
- **Progress comes over a side channel.** The response is one multipart body
  that arrives at the end, so `renderPanorama` invents a token, sends it as
  `X-Job`, and subscribes to `GET /progress/{token}` — an `EventSource`
  reporting `phase` (`queued`/`rendering`/`encoding`/`done`), how many renders
  are `ahead`, and `percent`. Subscribed _before_ the request, or the queued
  phase is missed. Both ends must close it: `done` is the last event and a
  browser reopens a stream that ends. An unrecognised phase — the service's
  `unknown`, for a token whose request hasn't landed yet — reports nothing, and
  the panel falls back to the clock estimate, which is also what happens where
  the stream can't be opened at all. The response's own `X-Queue-Depth` says
  the same thing after the fact and is not read.
- **The client sends the account's bearer token itself.** The service is
  addressed directly rather than through `freemap-v3-api`, so `httpRequest`
  adds no credentials of its own (it only does that for relative URLs) and the
  header is set explicitly. The service itself is policy-free — it bounds what
  one request may cost, not who may ask for it — so `grantedPanorama` is what
  actually holds a free account to the free tier, and the public vhost forces
  queue priority to 0 whatever the token says.

The endpoint is `process.env['TERRAIN_URL']`, defined in `rspack.config.ts`.

**It is cross-origin, so it needs CORS.** The request carries `Authorization`,
`Content-Type: application/json` and `X-Job`, any of which makes it non-simple,
so the browser sends an `OPTIONS` preflight first. The vhost in front of the
service has to answer that and allow all three:

```
Access-Control-Allow-Origin: <the portal origin>
Access-Control-Allow-Methods: POST, GET, OPTIONS
Access-Control-Allow-Headers: authorization, content-type, x-job
```

The progress stream is a plain `GET`, so it needs the origin header on the
response but no preflight — and it needs `proxy_buffering off`, or nginx holds
every event until the render is over.

A CORS refusal reaches the client as the same `TypeError` an unplugged cable
would, so `panoramaErrorCode` only says "offline" when `navigator.onLine`
agrees; otherwise it says the service could not be reached, which is all the
browser actually tells us.

## The render is an explicit act

Naming a place both places the viewpoint and renders (`panoramaPick`) — the ask
itself is the explicit act. Everything else — dragging the viewpoint marker
(`panoramaMoveViewpoint`), changing quality or the vertical range — only stages
the change; the controls then offer **Update** (`panoramaRender`).

**The panel is not a map-click tool.** It is in `panelTools`, not `mapTool`, so
it can stay open beside the route planner. Where to stand is asked for
explicitly, by a split button wearing the same standing figure its map marker
wears (the viewshed's pair wear an eye, the toposcope's the viewpoint starburst
— one glyph per observer, so a map carrying several says which is which; the
binoculars are the viewshed _layer's_ own mark, in the switcher and its toolbar
title): its own
press raises `picking: 'viewpoint'`, a picking mode like the toposcope's centre
(see `pickingModeSelector`), and its one menu item takes the GPS instead. The
toposcope's centre is placed by the same pair in the same order — the two panels
ask the same question, so they must not answer it in opposite orders.

**The wedge is swung to turn the view** — under a full turn; under a narrower
one it stages the direction the next render faces instead, see "How much
horizon". The slice of horizon drawn from the
viewpoint takes a press and follows the pointer: the bearing from the render's
viewpoint reaches the viewer through `viewStore`'s aim slot frame by frame, and
only the release dispatches `panoramaSetAzimuth` — every dispatch writes the
persisted state and rewrites the URL. No mode, so the panel stays open and
answers as the wedge moves, and no tool loses its click.

Three things make it work. A shape of its own takes the press (`grabbable` in
`makeBeamIcon`): the marker's box is 240 px square and the wedge itself fades to
nothing well before its rim, so either would eat presses over bare map — the hit
shape is the visible wedge itself, which is about as far as the gradient can
still be seen. `mousedown` and `touchstart` are stopped so the map does not
pan from under it (it starts its pan from those, which a stopped `pointerdown`
never reaches) — those two alone, since `disableClickPropagation` would take the
click as well, and a press on the wedge is a press on the map under every mode
that wants one, with the wedge standing over the very ground being pointed at;
only the click that ends a swing is swallowed. And the pointer is captured,
since a swing leaves the wedge at once. A view turning by itself is stopped on the way in, as a drag
in the picture stops it. The eye marker underneath keeps the drag that _moves_
the viewpoint: the eye moves house, the wedge looks elsewhere.

**The mark it leaves is dragged the same way.** The crosshair takes a drag: the
view turns to it frame by frame through the same aim slot, and the drop
dispatches `panoramaLookAt`, which takes the reading again and may put the mark
somewhere else — a place the picture cannot see is moved to the ridge that hides
it. The sight line follows the aim rather than the store, which only hears about
the drag at the end.

**The aim carries the reading, not just the bearing**, where the gesture names a
place — a dragged mark does, a swung wedge does not. `mark.seen` is what the
picture makes of it: the row for the red crosshair and the elevation for the readouts,
taken once by the gesture rather than looked up again by the picture. The view
is turned to that bearing, so the crosshair rides the middle of it and climbs towards
the horizon as the mark is dragged away, and the readings follow it — the
marker's tooltip and the panel's own box (`readoutOf`, so the two cannot
disagree) say where the mark is now, not where it came from.

**How high the marked place stands is read off the picture too.**
`groundElevation` takes the eye's own elevation, adds what the line of sight
climbs over that distance — the row's angle, less the unfolding, which raises
terrain in proportion to how far off it is (`render.rangeM` is stored for
exactly that) — and adds back the curvature it falls away by. It is rough by
construction: a row is a pixel, so a frame's worth of degrees is tens of metres
at fifty kilometres, and the refraction is the standard coefficient rather than
whatever the renderer used. Hence the `~` in front of it, and hence a summit
keeps saying the terrain model's own figure instead.

**Over ground the picture cannot see, only the dot goes.** `mark.seen` is
`null` there (that is what `PanoramaSample.visible` decides) and the picture
draws nothing — but the two figures keep being said, in the tooltip and in the
box: they are of the place on the map, which is where the mark is, and only the
dot is a claim about the picture. Emptying the tooltip instead was worse than
useless: Leaflet opens one on a hover, so a tooltip unmounted mid-drag never
came back for the rest of it. The snap is the _drop_'s business, not the drag's:
letting go there still puts the mark on the nearest thing that can be seen.

**Aiming is a mode asking a different question**, and the one that leaves the
first mark. The crosshair button raises `picking: 'target'`; a click (or an
address) stages `mapPick.position`, and OK answers `panoramaLookAt`. Nothing
renders, so it needs a picture rather than a viewpoint.

All of that is `panoramaLookAtProcessor`'s — the reducer only gives the map
back. Both the turning and the mark come out of **one** reading (`readTowards`),
because a bearing computed twice is a bearing that can disagree with itself; and
the reading needs the distance buffer, which lives in `renderHolder`, where a
reducer may not read it. The view turns because `PanoramaView` follows a bearing
arriving from outside — that is how a `panorama-az=` link restores one.

`readTowards` is where every caller goes: the drag handler, the processor, and
the picture putting a probe's row back. It measures the bearing and the distance
from `render.viewpoint` (a dragged pin stands somewhere this picture never saw),
then `visibleAtDistance` walks the column to where the terrain stands at that
distance — distance falls monotonically down a column (a ray raised clears what
is in front of it), so it is a binary search on the encoded values, which are
already logarithmic in distance — and `groundElevation` answers how high that
row stands. One helper, because the same five steps written out four times had
already begun to disagree about which distance the elevation belongs to.

**A place that cannot be seen is moved to one that can.** A hidden place lies in
a jump between two adjacent rows — the ridge that hides it, and the first
terrain visible beyond it — and the mark goes to whichever of the two stands
nearer to it, in the picture and on the map alike. Marking where it _would_ be
would draw a crosshair and a line of sight over ground this picture never saw.
Beyond everything the column holds it is the last silhouette; nearer than the
frame reaches, the bottom row; a column of nothing but sky leaves no mark.

Whether a step down a column is a silhouette or a slope is a **heuristic**
(`OCCLUSION_STEP`, a quarter of the step's own distance), and a heuristic is all
a column of distances allows: telling them apart properly needs the hidden
place's own elevation. It is generous, so ordinary terrain keeps the place
exactly as it was named.

**What it misses, resolution answers.** Far off the rows are already kilometres
apart, so a ridge hiding a whole valley can step less than a quarter of its
distance and pass for a slope — and at the coarse tiers the far field is
squeezed into so few rows that nothing about a step stands out at all. Rendering
finer separates them, and does it better than any rule read off the column: a
neighbour-relative test was tried against a case at 15 km and did not fire
either, while raising the quality tier fixed it outright.

The exact test needs the place's own height: it is visible where that height
clears the sight line grazing everything nearer, and the column gives the
grazing angle — so one elevation lookup would settle it, which is a network
round trip and could only belong to a drop rather than to a drag. The viewshed
overlay from the same eye is the standing cross-check meanwhile: where the two
disagree, the viewshed is right.

A press keeps its own row rather than deriving one — it travels on the probe as
`iy`, which is what tells the two apart. A cliff face is many rows at one
distance, and a press halfway up it would otherwise be relocated to whichever
end of the cliff the search settled on. On the probe rather than in the
component so it survives the panel closing and opening again, which keeps both
the picture and the mark; it is always of the picture in hand, a new render
clearing the probe.

Whether the picture still answers for the controls is **derived**, not tracked:
`panoramaRenderKey(viewpoint, settings, quality)` is stored on the render and
compared against the current one. Nothing has to remember to set a dirty flag.

**Standing where the user is** borrows the map's own Locate me rather than
asking the browser separately: one watch, one permission prompt, and the dot on
the map to say where the fix put them. The machinery is the location feature's
and shared — `requestFix('panorama')`, answered by `fixReady`; see
`locateOnceProcessor`. A fix already in hand is taken at once; otherwise
locating is turned on and the first good fix answers. `panoramaFixProcessor` is
all that is left on this side: it turns that answer into a `panoramaPick`.

**The first fix is not good enough to stand on.** `locateProcessor` opens with a
deliberately coarse one — `enableHighAccuracy: false`, ten minutes of cache
allowed — so the marker appears at once, and it arrives well before the watch's.
Taken as the viewpoint it would draw a panorama of where the user was ten
minutes ago, or of a cell-tower estimate kilometres off, at up to forty seconds
of server time. Both paths therefore hold a fix to `standable` — rougher than
`MAX_ACCURACY_M` or older than `MAX_AGE_MS` and it is ignored, including the one
already in hand when the button is pressed, since locating may have been on for
the map's own reasons for the last ten minutes. Ignoring rather than refusing:
the wait simply continues, and the button stays pressable, which is how a user
gives up.

Of the two tests the accuracy is the one that carries it. `locateProcessor`
stamps `at` with the current time wherever the platform's own timestamp cannot
be trusted, so on such a host a cached fix arrives looking fresh — but the
coarse pass asks for no accuracy, and what it answers with says so.

Three more details that are easy to get wrong. `toggleLocate` **clears the last fix**
on its way in, so turning on what is already on would throw away the answer —
hence the `!locate` guard. The fix processor is gated on `location.fixRequest`,
so locating for any other reason (the map's button, a tracking session) never
moves a viewpoint the user placed by hand: a render this expensive is not
started by a fix nobody asked for.

And the wait answers to **`toggleLocate`, not to the error paths** — those do
not agree. `locateProcessor` reports failure three ways: a timeout keeps trying
and says nothing to us, `POSITION_UNAVAILABLE` dispatches `locateFailed`, and a
refused permission dispatches `toggleLocate(false)` and a toast without ever
dispatching `locateFailed` at all. Waiting on the failure actions alone left the
button spinning for ever behind a "could not get position" toast. So any toggle
clears the flag — which is also right for the user turning locating off by hand
— and the processor sets the flag _after_ its own `toggleLocate`, or it would
clear the wait it is starting.

Even that leaves one hole, because `locateProcessor` runs **inside** that
dispatch: where it refuses on the spot — no geolocation at all — locating is
already off again by the time the flag is set, and no later toggle is coming to
clear it. So the processor reads `location.locate` back and gives up rather than
assuming the ask took. And the button is never disabled: a bare timeout
dispatches nothing whatsoever, so pressing it again is the only way out of a
wait that will not end, and a disabled button has none.

## Toolbar or modal

**The toolbar is inside the window.** The panorama registers no tool menu of its
own; `PanoramaControls` renders the same controls along the bottom of its panel,
inside the shared `FloatingWindowControls` — the scroller the top toolbars use,
so a narrow window scrolls them sideways rather than wrapping them into the
picture's height. They belong to the picture and the picture floats — and full
screen made the point plainly, since the panel covered the tool's own toolbar
and left the controls unreachable. What `ToolMenu` also carried had to be
carried here: the offline badge and the close button.

**The window is its own box.** The panel wraps itself in a
`BreakpointsProvider` fed by the width it already measures for the picture, so
a `breakpoint` inside it but outside the controls row (whose items fit by
measuring, below) is matched against the window rather than the viewport — a resizable panel on a wide screen is otherwise told it has
room it does not have. Outside such a provider `useBreakpointMatches` is the
shared `matchMedia` store, unchanged.

**The row ends in one ⋮ menu, and packs into it by what fits.** The plain
buttons — aim, settings, the compass/play toggle, the caveats panel, full
screen — are `Action`s of a single `ResponsiveActions`. `FloatingWindowControls`
makes the row a fitting scope (`useFitScope`): it measures the row against its
scroller and, only while it overflows, collapses labels and folds actions,
lowest priority first. `showFrom` is read as that priority — the toposcope
first, the crosshair last — and no `showFrom`
at all means never folding, which is what full screen asks for, being worth most
where there is least room. One menu rather than two, since a second
toggle in a row short of space defeats the packing. The dropdowns are not in it:
quality, tilt and the peak-name sliders are not buttons, and sliders do not live
in a dropdown item — they collapse their labels instead. The picker, Update and
the render's progress never collapse, nothing else in the row meaning anything
without them.

The row also keeps its end clear of the resize grip (`gripReserve`): the footer
below it does the same, but that footer is empty for most of a panel's life, and
then the grip lands on the menu toggle.

Rounding the picture to a toposcope is an `Action` like the rest, first in the
fold order: it is the rarest and the costliest, so it gives up its inline slot
before anything else, and the ⋮ then exists only once the row is short of room.
It is not the "Toposcope from here" among the viewpoint's place actions — that
one only stands the dial here and leaves the rays to whatever is already drawn.

What can be done with the _place_ is not in this menu at all. Both places the
picture answers for carry their own `PlaceActionsButton` — the map context
menu's own items, so the answer is the same wherever a place is named — each in
the box that names it: the viewpoint's under the eye-elevation readout, the
probe's under `MarkBox`. A menu at the end of the toolbar would have to say
which of the two it meant, and the toolbar is about the picture.

One line decides: **the toolbar carries what rearranges the picture already in
hand; the modal carries what has to be asked for again.** Cost, not frequency —
frequency is what it usually amounts to, but it gives no answer for a setting
that is rarely touched and still instant, and the haze slider spent a day in the
modal on that mistake.

Two deliberate exceptions, both request parameters kept in the toolbar because
they are how a view is _framed_ while looking at it: quality and the vertical
view. Nothing else in the toolbar costs a render, and nothing in the modal is
free.

By that test nothing moved into the modal when it arrived — the toolbar's
controls all pass. The peak-name sliders act on the picture already in hand, so
they are instant and belong under the eye. Detail and rays are the most-changed
render params and double as the premium surface, showing what is granted.
The tilt presets are how a view is framed, which is a thing done while looking
at it. Locate and Update are actions.

What the modal took was what had **no UI at all**: `eye`, which every request
carried and nothing could change, and the exact vertical band, which the toolbar
could display when a link carried one but had nowhere to type. The look
(`ridge_strength`, `ridge_color`, `ground_color`) joined them, and so did the
depth lift, which sits beside the band because it moves it.

The one cut that setting brings — whether the summits it reveals are named — is
in the peak-names menu instead, and only while there is a lift to have revealed
any. Same rule: the lift is asked for, the cut acts on the labels in hand.

The band is split rather than duplicated, which is the trap here: the modal
first grew its own preset dropdown, and the same control in two places is two
places free to disagree. **The toolbar picks a preset, the modal types the
angles.** The toolbar's list ends in a "Exact angles…" item that opens the modal
rather than setting anything, and the modal's two fields are seeded from
`tiltRange` — whatever is framed now — so they read as the numbers behind the
current choice. Only typing different ones sets `tilt: 'custom'`; leaving them
alone must not turn "Standard" into a pair of numbers saying the very same
thing.

Everything in there is a request parameter, so all of it is in
`panoramaRenderKey` and none of it renders on its own — Save stages, Update
pays. Named looks lead, because the only preview a colour has is a whole render
and choosing four numbers blind is not a thing to ask of anyone;
`panoramaLookOf` reads the settings back to a name, or `custom` where they match
none.

**`ridgeStrength` is a gain, not an opacity.** The renderer inks a near ridge at
about 0.55 alpha and a distant one at 0.15, so `1` is already translucent and
there would be no way to ask for a solid line if the field stopped at full. The
service therefore sets no ceiling — alpha clamps at composite — but the slider
stops at `RIDGE_STRENGTH_MAX`, past which even the haziest distant ridge has
saturated and moving it further changes nothing.

`ridgeWidth` is thickness in **output** pixels, so a line weighs the same
whatever `step` the tier renders at, and it is independent of the gain: the
interior of a stroke inks at the same alpha however wide it is, so widening
thickens without darkening. This one the service does bound (20), because every
stroke inks a band of rows and the pass costs more the wider they are.

## The ground gradient

`ground_gradient` replaces `ground_color` and the built-in haze **together**, so
the request carries one or the other and never both — and `panoramaRenderKey`
carries whichever it sent, or a ground colour left standing under a ramp that
ignores it would say the picture is out of date.

**One control, not a switch and a control.** The picker's own Solid/Gradient
tabs are what say which of the two the ground is, so nothing can fall out of
step with the value; its swatches are ready-made ramps rather than recent
colours, which is also how the feature is found at all.

**The panorama ships with the first preset**, carried by the `natural` look, so
what it draws out of the box is a ramp. The other three looks are the API's
worked examples over the service's flat ground and carry `groundGradient: null`
— a ramp beside them would ignore the very colour they are about — so picking
one clears the gradient, and picking Natural brings it back. `panoramaLookOf`
compares `panoramaStyleKey`, not field by field: a ramp is a reference, so `===`
would have made every look carrying one read `custom` for ever, and silently.

**A swatch is colours and nothing else.** Taking one leaves the fade, the far
distance and the clipping where the user set them — a preset that reached into
the other three would undo settings its own palette says nothing about, and
every ramp here is written to stand without the fade.

**A ramp the user built is kept beside them**, freshest first, the way
`drawingSettings.recentColors` are. Saving the modal is where it happens: the
picker writes to the modal's own draft, so the dispatch is the one deliberate
act in the whole gesture. `MAX_RECENT_GRADIENTS` is what is left of the picker's
own eighteen after the built-ins — read off them rather than written down, since
the picker cuts the list there and a swatch added later would otherwise push the
newest ramp off the end silently. They go _after_ the built-ins so a swatch
stays where it was found, and one that is already a built-in is not kept at all.

**Positions are not metres.** The service maps distance to `s = 2d / (d + far)`,
which lands `1` exactly on the far distance — the palette is spent by the time
the terrain runs out — and `0.5` at a third of it, which is the compression a
panorama wants. The picker says `%` because that is what a position along the
ramp is; under an automatic far distance there is no metre figure to say instead.

**The sky is the last stop's business alone.** `"sky"` means the sky colour at
that row, which is what dissolves far terrain into the horizon rather than
edging it against the sky — and it is not a colour the picker can hold. So it is
a checkbox (`fadeToSky`) that rewrites the final stop on the wire. Ending on a
fixed colour is the hard skyline a poster wants, which is what the checkbox is
for.

The preview shows `SKY_COLOR` there instead. `sky_colour` clamps below the
horizon, so for a true view that is the exact colour and not an approximation —
under a lift it is optimistic, the far terrain then standing degrees up where
the sky has already deepened towards `rgb(110,156,214)`. Which is also why the
fade is worth having at all rather than a fixed pale blue.

Shown rather than stored, so what comes back from the picker untouched at that
end is put back to the colour the stop holds for when the fade is turned off —
otherwise unticking the box would hand back a sky the user never chose. It is
off by default: it is a different picture rather than a better one.

**The far distance is measured.** `auto` measures the frame being rendered, so
it answers to the detail as much as to the terrain; `meta.far_distance` says
what it came to, and the service rounds it to a ladder, which is what keeps two
renders of one viewpoint from recolouring under someone looking at them. The
slider offers that same ladder, so a figure
read back out of `meta` lands on a stop of it.

Three bounds the client owns, all of them at the wire rather than in the
control that happens to produce a bad value — a stored gradient is the one thing
here no control can fix afterwards. A ramp ending past `range` is a `400`, so
`gradientRequest` clamps it: a stored far distance outlives the premium range it
was set under. `normalizeStops` sorts, because the service refuses a list that
goes backwards. And it cuts at `GRADIENT_MAX_STOPS`, because the picker's bar
adds a stop per click with no ceiling of its own — past the service's every
render is a `400`, and the ramp is _persisted_, so the settings would carry it
back after a reload.

That last one is also why `groundGradient` and `recentGradients` are `.catch()`
in `persistence.ts`, the way the viewshed radius is: a field refused there takes
the **whole slice** with it, resetting the quality, the band and every label
slider over a ramp.

`clip` (default on) drops terrain past the far end rather than painting it flat
in the last colour, which is what keeps the palette on what the picture shows.
Summits standing on clipped ground come back `visible: false`, so they are
simply not among the labels. Its checkbox is disabled under a measured far
distance — what it drops there is the tail past the percentile, which is nobody's
choice to make — and it goes on the wire at whatever it was left at.

The map's own marks ink in the ramp's **first** stop (`panoramaGroundInk`) where
there is one — the ramp holds before its first stop, so that is what the near
ground is actually painted in.

## How much horizon

`fovDeg` — the toolbar's **Horizontal view** — is how much of the turn to
render: `PANORAMA_FOVS` offers 360, 180, 120, 90, 60, 30. Cost is about linear
in it, so it is the one setting here that buys time back rather than spending
it — unless the detail is `max`, which spends what narrowing saves. A list rather than
the tilt's preset/modal split: a fov is one number with a handful of useful
values, so the presets are the whole control, and an off-preset figure from a
link is displayed on the toggle the way a custom band is.

**Short of a full turn the picture has ends**, and almost everything below
follows from that one fact. `isFullTurn` is the test, everywhere; `render.fov`
answers for the picture in hand and `settings.fovDeg` for the next one, and the
usual rule decides which to read.

**Which way it faces becomes something to ask for.** `panorama.renderAz` is
staged like the viewpoint is — it is in `panoramaRenderKey`, so Update lights up
on its own — while `panorama.azimuth` stays what it was, the free bearing inside
the picture. Whole degrees, because the key is compared on it and a link writes
it rounded; a fraction of a degree apart would light Update on a URL round trip.

**So the wedge means two things.** Under a full turn it is the part on screen
and swinging it turns the viewer for free. Under a slice it is drawn at the
width that will be rendered and swinging it dispatches `panoramaSetRenderAz`
instead — the map's control for a thing that costs a render, like dragging the
viewpoint.

**Zoomed in, that leaves the strip saying the wrong thing**, since the panel
then holds only part of it. So a slice grows a second wedge: the same fan from
the same apex at `view.fov`, in the same ink at the same opacity, so the sector
on screen is simply the doubly-inked part of the strip. It appears only once
the view is `VIEW_WEDGE_GAP_DEG` narrower than the strip — unzoomed the two are
the same wedge drawn twice — and it is inert: the strip under it is the
control, and a second grab shape would only fight it. It follows `view`, never
the aim: a staged swing moves the strip and leaves the picture where it is, so
the lit sector must stay over the terrain still on screen. A full turn needs
none of it, its one wedge already being the part on screen.

Narrowing the fov centres the strip on what is being looked at
(`panoramaSetSettings` is handled in the panorama slice too), so the picture
does not swing off to whatever was aimed at last.

**A bearing outside it reads at no column at all.** `columnAt` answers `null`
rather than wrapping — wrapping would read the country behind you off the far
edge — which lands in the `seen: null` path every caller already has. Panning
is clamped by `clampPanoramaAzimuth`, measured from the strip's middle so a
bearing off either side comes back to the near end; `fitScale` guarantees the
panel never asks for more degrees than the strip holds, so there is always
somewhere to put it.

**A gesture that aims rather than turns must not drag the picture with it.**
A swing of the wedge under a slice travels through the aim slot like any other
— the wedge follows it — but carries `staged`, and `PanoramaView` does not turn
to a staged aim. Without that the picture slams against the near end of the
strip as the wedge goes past it, and the settle timer writes that end bearing
down as the view.

The flag reads both ways round, which is the part to keep straight: where there
is a strip, the strip wedge follows **only** a staged aim. Dragging the mark
aims the viewer, not the strip — it publishes an unstaged aim, the picture does
turn to it (clamped), and a strip that followed it too would claim the next
render was being re-aimed and then snap back on the drop.

And the picture does not turn by itself: a slice would peg the pan against its
end and sit there whenever the compass faced elsewhere, so the rAF loop and the
compass subscription are both off for one. The toolbar's toggle is **not**
disabled, though — a phone starts out following, so disabling it would leave
someone unable to turn it off, and the view spinning again the moment they went
back to a full turn.

**Naming a place the slice cannot reach is the one thing that renders on its
own.** The ask is the explicit act, so `panoramaLookAtProcessor` swings the
strip round to it and pays. Its mark carries no `iy` — there is no picture it
belongs to yet — which is also what carries it across the render that follows:
`panoramaSetRender` keeps a probe that is only a place on the map, and clears
one that answers for a picture — a row (rows are of one picture, and no two
passes are the same height) or a named summit (which answers for the labels
that came with it). And only where the eye stayed put: the bearing and distance
it carries were measured from the viewpoint, `panoramaMoveViewpoint` drags that
viewpoint without clearing anything, so a render from somewhere else leaves them
of nowhere. The test is against the render being replaced, so it has to be taken
before the new one is written in.

**And the bearing that render lands on is the strip's middle**, wherever the
stored one is outside it. Clamping to the near end instead was wrong twice
over: the re-aimed render would open looking at its own edge with the place
that was asked for off screen, and the view's settle timer — still running
against the _old_ picture while the new one renders — writes a clamped bearing
back in between. A bearing the new picture never held says nothing about where
in it to look; one it does hold is left alone, so an Update keeps the view.

**`panorama-fov=` is written only for a slice**, a full turn being what the tool
means; under one, `panorama-az=` carries the strip's direction rather than the
free bearing, since the viewer can only look inside it and the strip is what a
link has to reopen. Which also takes that param out of `COALESCED_KEYS` for as
long as the fov is narrow: it is then not a viewport but a thing that costs a
render, and Back has to be able to reach the strip before it. `parsePanoramaFov`
snaps anything inside `isFullTurn`'s slack up to 360, or the request would drop
its `az` while still asking for a fraction less than a turn — and the viewer
would wrap a picture that does not meet itself.

**A slice buys detail at `max`, and time at every other stop.** A detail the
user named asks for the same picture whatever the fov, so narrowing it gives
that picture sooner — which is what a quick look around wants. `max` spends the
room instead: it resolves to whatever the caps allow, so halving the fov buys
half the step.

## Detail and rays, and the caps over them

A render is **one setting, not a tier**: `detail`, pixels per degree — a stop
from `DETAIL_STOPS` (5…150, absolute, so one of them means the same picture in
every frame) or `DETAIL_MAX`, the last stop, which follows the frame. Tiers
bundled resolution with sampling under words like _Detailed_, which priced the
same picture twice as soon as a cap held two tiers to one resolution.

**The rays per pixel follow from it**, `raysForDetail`. The service casts them
per output column and box-averages the block behind each pixel, so they are
antialiasing across bearing: at one ray a column is a single bearing and
anything narrower than it is there whole or not at all. Two things escape the
average and are why it is not merely cosmetic — the distance buffer takes the
_nearest_ sub-sample, and a summit's visibility is answered by the rays
bracketing its bearing.

What that is worth depends on how wide a column is. `TARGET_RAYS_PER_DEG` (60)
is where a pixel is about one 6 m DEM cell at the distances that matter, so the
rule is that many rays per degree, capped at three per pixel and dropping to
one past 60 px/° — there is nothing left inside a pixel to average, which is
why ×1 and ×9 are the same picture at a fine detail. Under 10 px/° it is one
ray regardless: that render is the free account's, and it has to stay cheap. `supersample_y` is not a setting either — it costs no rays, only
buffer.

**Without premium an account is held by the rays a render costs** —
`FREE_RAYS`, 1800, which is exactly what a full turn at the coarsest stop has
always cost, so nothing anyone had is taken away. What is new is that the
budget is now _spent_: a 30° slice is cheap in rays, so it buys 20 px/° where
the old free tier gave 5 everywhere. `grantedCeiling` tries both sides of the
sampling step and takes the better, since the step makes the budget
non-monotonic in detail. It is the single place any of this is said; asking for
_less_ is never blocked.

The setting **defaults above the free figure**, because the account decides
what is granted: a premium user would otherwise sit on the coarse picture until
they found the control. Middling rather than `max`, which at a full turn is a
quarter-minute of a server that renders one at a time. For the same reason the
toolbar shows the figure being rendered rather than the one stored.

**How far the picture sees** is the other setting an account can overreach on:
`rangeKm`, 10–400 km, past `FREE_RANGE_MAX_KM` (300 — the service's own default,
so nothing regressed when the control arrived) it is premium's, since every
extra kilometre is samples along every ray. The two travel together as
`PanoramaGrants` from `grantedPanorama(settings, premium)`, which is what
`buildPanoramaRequest` and `panoramaRenderKey` take: the key carries the
**granted** range, so a lapsed account is not told its picture is out of date
over a figure it cannot have. The modal's slider stops at what the account may
have and wears a gem, rather than running to 400 and being clamped behind the
user's back — the same shape as the cached-map zoom range.

`maxPxPerDeg` is the frame's own ceiling, under three caps. Two are the
service's, each a 400 of its own:

- **24 Mpx**, `fov × band / step²` — how big the answer is.
- **162 000 rays**, `fov × raysPerPixel / step` — how long it takes, since that
  is what the marcher casts. A short band buys none of them back.

The third is this side's, and it is what actually binds: **`MAX_CLIENT_PIXELS`,
10 Mpx**. A pixel costs four bytes decoded and two in the distance buffer, and
the distance buffer is also what the response weighs — 19 MB raw, ~1.8 MB
gzipped at the cap, against 161 KB for the picture itself. The service's own
24 Mpx would be a quarter-gigabyte in the tab and several megabytes on the
wire, which is a phone's whole data budget for a view.

Pixels run with `1/step²`, so halving the fov buys a factor of √2, while rays
run with `1/step` and buy the whole half — which is why a slice is where `max`
pays. All three bind through the **tilt** and the **fov** as much as through
the setting, which is why all three are in the render key, and why the Detail
slider's stops are rebuilt per frame: a stop the frame cannot reach is not
offered, rather than offered and then clamped out from under the handle.

`panoramaExpectedMs` derives the wait from the same numbers — `RAY_MS` per ray
plus `RENDER_OVERHEAD_MS`, fitted to the measured renders, which the ray count
alone explains to within a tenth — **and `CLIENT_MS_PER_MPX` on top**, because
the render is not the whole wait: a 10-bit AVIF to decode, a distance buffer to
inflate and the viewer's own scaling took about fifteen seconds on a 10 Mpx
render, which is why the bar reaching 100% is not the picture appearing. It
prices the slider, and
every option of the **horizontal view** menu, where both halves move: `max` and
the free budget are both answers to the fov, so a narrower slice reads as a
finer picture there rather than only as a shorter wait.

## Unfolding distance

A true panorama spends its frame badly: the ridge four kilometres off fills a
third of the picture and the range that is the reason to look that way gets a
sliver above it. `depth_lift` — the modal's **Unfold distance** — raises terrain
in proportion to how far off it is, nothing at the eye and the asked-for degrees
at the service's `range`, so the layers separate. `0` is a true view and the
default.

Two consequences the client owns.

**The band is raised with it.** The horizon rises by exactly the lift, so
`renderFrame` adds the same amount to `alt_max`, and everything that prices,
grants or sends a render reads the frame from there — otherwise the far ridges
the lift exists to separate climb straight out of an unchanged frame, and an
estimate quotes a picture smaller than the one asked for. The tilt setting itself is left alone: the toolbar and the
modal go on saying what the user framed, and `panoramaRenderKey` carries the
lift as an entry of its own, because a lift of 1° over a 12° top is a different
picture from none over 13°.

**The lift reveals.** It warps the world rather than the picture, so it decides
what hides what: a range lifted clear of the crest in front of it is drawn, and
its summits come back with `revealed: true`. That is not a bug to route around —
the service tried keeping true visibility under a lifted picture and it tears,
leaving distant ranges as flat-topped slabs — but it does mean a render with a
lift is a **drawing, not a photograph**, and the client has to say so. It does,
three ways: such a name and its leader are drawn at `REVEALED_OPACITY`,
`showRevealedLabels` turns them off altogether (a cut in `candidateLabels`, so
the toposcope obeys it too), and the ⓘ panel gains a caveat.

Both of those, and the checkbox itself, key on **`render.depthLift`, not the
setting** — the setting says what the _next_ render will do, and a lift staged
or taken away without pressing Update would otherwise hide the one control that
can bring back names hidden in the picture still on screen.

`labelRank` also **halves** a revealed summit's rank, so where names compete for
room the one that can actually be seen takes it. Halved rather than tiered below
every seeable top: what the lift reveals is usually the range the picture was
unfolded to see, and a strict tier would hand its name to the near ridge that
hides it.

## What the store holds, and what it can't

`PanoramaRenderInfo` (in `model/reducer.ts`) is the serializable half of a
render. The decoded bitmap and the distance buffer are neither serializable nor
small, so they live in `renderHolder.ts`, matched by `id`. The holder closes the
bitmap it replaces; `panoramaReleaseProcessor` clears it when the tool closes or
the map is cleared.

**The progress of a render is not in Redux either** — see `viewStore.ts`. It
arrives four times a second for the length of a render, nothing outside the
panel reads it, and every dispatch runs `statePersistingMiddleware`, which
serialises the whole persisted state and writes it to `localStorage`. Sixty of
those per render is a great deal of work to move a spinner's caption.

## Getting the answer onto the screen

Between the response landing and the picture appearing there is real work, and
none of it may run in the page: on a fine render it is seconds, and the panel
stops answering the mouse while the compositor-driven logo keeps turning, which
is what a blocked main thread looks like. Two things run **at once, and neither
on the main thread**:

- **The distance buffer** goes to `depthWorker` through `depthDecoder`'s pool: a
  gunzip to 8.6 MB (standard) or 19.8 MB (finest), an allocation the same size
  again, and several million loop iterations. The gzipped part travels as a
  `Blob`, which structured-clones by reference, and the decoded rows come back
  as a transfer, so nothing of that size is ever copied. A worker that cannot be
  had at all falls back to decoding in the page — a picture that answers
  distances late beats one that never answers them, and `WorkerUnavailableError`
  is what tells that apart from a job that ran and threw on the data, which
  would only throw again here after paying the whole gunzip on the main thread.
  The worker is **never torn down**: it is one worker, idle between serialised
  renders, and giving it back when the map is cleared cost more than it saved —
  see the note in `depthDecoder.ts`.
- **The picture** is decoded by `createImageBitmap` before it is published, and
  published as the bitmap rather than as an object URL. An `<img>` decode does
  not do: a browser's decoded-image cache is keyed by the _scale_ the image was
  drawn at, so decoding at natural size paid nothing towards the scaled-down
  paint that followed, and the picture was decoded a second time on the paint
  path — seconds of frozen tab after the bar had reached 100%. A decode that
  fails is a failed render: there is then nothing to draw, and every readout the
  viewer carries answers for pixels that are not there.

**Native for both**, deliberately: `DecompressionStream` and the browser's own
image decoder beat anything shipped as JS, and both are available where they are
used. The delta pass is per-row and so parallel in principle, but the page is
not cross-origin isolated, so there is no `SharedArrayBuffer` to split one
buffer across workers — copying row ranges out and back would cost more than the
loop — and the gunzip ahead of it is serial regardless. One worker, and the
parallelism that pays is the picture decoding beside it.

## Panning

The picture is **drawn into a canvas** from the decoded bitmap, one
`drawImage` of the visible strip per render — source rectangle in image pixels,
destination the panel in device pixels, so a high-DPI screen is shown the
picture's own pixels. A 360° render wraps, its last column abutting its first,
so a strip that runs off the end takes a second `drawImage` from column zero;
a slice stops at its ends instead, leaving bare panel, and see "How much
horizon".

It is a `useLayoutEffect`, not a passive one: the names and the compass move
with the same render, and a picture painted a frame later would trail them for
the length of every drag.

The view fits the whole altitude band by default (`fitScale = viewportHeight /
render.height`) and magnifies from there up to `MAX_ZOOM`, or further where the
image holds pixels the panel isn't showing. Past 1:1 it magnifies rather than
reveals, which is still worth having: it spreads a crowded skyline apart, and
the label layout runs in screen space, so more names appear as it does. Wheel
or pinch; there is no zoom control, because a picture one drags is a picture one
pinches.

**Turning it by hand stops the following outright**, rather than pausing it:
the drag clears `autoPan`, which is the same state the stop button writes and
is persisted like any other preference. A timed resume was the first attempt
and was wrong — someone drags because they want to look at something, and
having the picture swing back to where the phone points a few seconds later
takes it away again. The stop fires only once travel passes `CLICK_SLOP_PX`,
so a press asking a distance is not steering.

**Where the device points wins over turning by itself.** One `autoPan`
preference, two behaviours: with a magnetometer the view eases toward the
compass bearing (`subscribeCompass`, which already resolves iOS' ready-made
heading against the W3C Euler angles and compensates for tilt and screen
rotation), and without one it turns at a steady six degrees a second. Both run
off the same rAF loop, and the loop asks per frame rather than picking a mode
once: a sensor that goes quiet for `COMPASS_STALE_MS` hands the turn back
rather than freezing the picture at the last bearing it heard.

The easing constant is the whole feel of it — `COMPASS_EASE_MS` short enough
that turning around arrives with the turn, long enough that magnetometer jitter
reads as a still picture. Note `useHeading` is deliberately **not** reused here:
it fuses in the GPS course and is gated on the locate mode being on, and someone
standing still reading a skyline wants neither.

iOS grants the sensor only from a user gesture — a promise chained off a click
still counts, a later effect does not — so **the OK that confirms the picked
viewpoint is where it is asked** (`PanoramaPickingMenu`), not the ▶ button. A phone starts out
following, so waiting for ▶ would mean waiting for a press nobody has any
reason to make: the compass would never engage at all, and the view would spin
forever. The ▶/■ press asks too, on either edge, for the case where following
was turned off and is being turned back on.

Nothing is done with the answer. A refusal leaves the view turning by itself,
which is what a device without a magnetometer does anyway — and deliberately
**not** `ensureCompassPermission`, which would take a refusal here out on
`locationSettings.headingSource`, a preference belonging to the located heading
beam and nothing to do with this panel.

**The bearing is a viewport, and both layers have to be told so.** It moves at
gesture speed, which two mechanisms would otherwise punish:

- Every dispatch writes the persisted state to localStorage
  (`statePersistingMiddleware` runs on _every_ action), so the bearing reaches
  the store only once the turning settles — not per frame.
- `urlProcessor` chooses `replaceState` only when `restSignature` is unchanged;
  anything else takes the **unpaced** `pushState` branch. So `panorama-az` is a
  param of its own and is listed in `VIEWPORT_KEYS`, which keeps it out of that
  signature — turning the view now coalesces and rate-limits exactly like a map
  pan. Left as content it would have pushed a history entry per degree: six a
  second under auto-pan, one a frame under a drag, until Back was useless and
  WebKit refused the writes.

`panorama.viewpoint` must also appear in that processor's `rest` array to be
noticed at all; without it the param never moved. And the view seeds its
bearing from the store and resyncs when the store's differs from what it last
wrote itself — that last part is what stops a settle landing mid-drag from
snapping the picture back half a second.

The map's field-of-view wedge reads from `viewStore.ts` rather than from Redux,
because it needs the field of view as well as the bearing and that is nobody
else's business. The wedge is a `divIcon` marker drawn pointing north
and turned by mutating one transform, so a pan rewrites nothing else — the same
construction as the located heading beam.

**Everything `PanoramaResult` draws is inked in `panoramaSettings.groundColor`**
— the eye, the faded eye, the wedge, the sight lines and the marks they end at.
That is what tells them from the located heading beam, and from another
terrain overlay's own marks (the viewshed's follow its overlay colour the same
way). One source, so a look changed in the settings modal moves all of them.

**Everything read out of the picture is anchored at `sightFrom`** — the render's
own viewpoint — rather than at the pin: the wedge, and the sight line each mark
carries. The pin only stages where the _next_ render goes, so a drag leaves it
standing somewhere the picture never saw, and lines drawn from there cross
country nobody measured. Where the two have come apart — the pin under the
finger, or `atRenderedViewpoint` false after the drop — a faded, undraggable eye
is drawn at `sightFrom`, so the wedge and the lines stand on something rather
than radiating out of bare ground; it carries the render's eye elevation, which
is still true of that place if no longer of the pin.

The ghost is put out at `dragstart`, which means a **re-render inside the
gesture**. That is only safe because `RichMarker` keeps the icon it has wherever
nothing about it changed: rebuilding one reaches Leaflet's `setIcon`, whose
`_initIcon` → `_initInteraction` replaces the marker's `MarkerDrag` and takes
the gesture with it. That is what made the eye undraggable in the first place —
the panorama re-renders every half-degree the view turns, so the drag handler
was being replaced a dozen times a second and the press died before it moved.

The same store carries where the pointer rests on the ground, which the map
marks with a faded crosshair beside the solid one a press leaves behind. A finger has no hover, so **the hover branch is a mouse's and a pen's alone**
and a press is what measures on touch. Gating it that way is not tidiness: a
touch starting on a peak label is never registered (the label stops the
`pointerdown`) while its moves still bubble, so it would set a readout that
nothing could clear — its `pointerup` finds no gesture to end, and
`pointerleave` is precisely what a finger lifting fires.

A mouse's reading is derived on every render from where the mouse rests in the
panel, so it follows the view turning or zooming under a still mouse and reads
a new render afresh; it is hidden only once a gesture passes the click slop, so
a click does not flicker it. After a press by anything but a mouse (a finger, a pen
that cannot hover) the distance is said at the mark itself, so it moves, goes
and is replaced exactly as the mark does (hidden while the mark is dragged on
the map, which says its own figures); the sky readout stays where the press
aimed until the next press, a mouse hover or a new render. One state,
`Pointer`, holds either the resting mouse or that press, so the two cannot both
speak. Each carries a dashed line back to the viewpoint — the line of sight the
reading was taken along.

The press also leaves a crosshair in the picture itself, in the picked names' ink,
which is the map crosshair's counterpart where the pressing happened. It is put
back from the same bearing and row, so it stays on its terrain as the view
turns, and it answers to the mark on the map rather than to itself: picking a
name instead clears it, since a named summit already reddens its own anchor dot,
and a new viewpoint drops both while this picture is still up. A press or hover
on the sky above a skyline in view reads that skyline (`skylineRow`) — the
farthest terrain the column sees, otherwise a row or two at the top of the
picture that is hard to hit; any other sky leaves the mark as it is, and a
pointer cancelled by the system presses nothing. A mouse hover shows
the same crosshair at half opacity where a press would land, re-read whenever
the view moves under a still mouse, and nothing over a name, where a press
picks the summit instead; over terrain it replaces the cursor, over the sky the
regular arrow stays. The mark is cleared by the × in the picked place's box, by
Escape while the panel is open (`escapeAction`, after a selected feature and
before the map-click tool), or by pressing a picked name again; a press's
readout goes with it.

A mark already on screen leaves the map alone: moving it under someone who can
see what they asked for is the rudest thing this could do. One that isn't —
a ridge picked out of the picture can be tens of kilometres off, or land behind
the panel itself — is **centred**, which is where the eye goes looking for it.
Both halves are `panToUncovered(probe, { ifHidden: true })`
(`src/features/map/panToUncovered.ts`), which hit-tests a grid over the map for
the largest rectangle nothing covers: on screen means well inside _that_, and
centring means the middle of it, not of the map. The elevation chart's
click-to-show and the toposcope's ray and centre presses use the same helper
the same way, with a wider inset (`GENEROUS_MARGIN_PX`).

## Labels

The service returns only **visible** summits — including, under a depth lift,
the ones only the lift made visible, flagged `revealed` — with fractional pixel
positions and a **dominance** in metres: how far the summit stands above the terrain
around it, within 3 km of itself. A summit standing clear of its neighbours
reads as a peak; one on a long level ridge does not, however tall it is. Not
called prominence, because topographic prominence is non-negative by definition
and this is not — where it is positive the two agree closely, but the name would
invite comparison with published figures for tops that score below zero.

**Metres are not the rank.** They don't compare across distance in either
direction: raw metres put a big distant massif over a nearby hill that fills
far more of the frame, while metres over distance — the angle it subtends —
puts a roadside knoll over the whole High Tatra range. `labelRank` in
`fromPeaks.ts` takes dominance over `distance ** distanceWeight`, which sits
between the two wherever the weight does, times a haze term
`exp(-distance / hazeM)`. Both are the user's; the square root is the default.

The distance term alone still flattered the horizon: it is a slow falloff and the
far field is _wide_ — a ring at 150 km holds far more mountains than one at 15 —
so distant giants crowded out the near hills, and thinning the names took the
near ones first. The haze term says a summit has to be **seeable**, not merely
big; it barely touches anything close and falls away hard past `hazeM`
(120 km by default). Soft over the range that matters — the tail cut below is
what ends it: the High Tatras at 50 km still
outrank the foothills, which is right, while a 1500 m giant at 177 km drops
below a hill two ridges away, which is also right — on most days it is not
there at all.

**Both terms scale a signed number, which is the trap.** Dominance is negative
for a top that never rises clear of its own ridge, and scaling a negative number
_down_ raises it — so multiplying by a falloff made a subordinate top rank
_better_ the further off it was, exactly backwards, and across most of the near
field the weighting exists to protect. `labelRank` therefore divides by the
falloff where the dominance is negative and multiplies where it is positive:
either way the rank drops with distance, and every top that stands clear
outranks every one that doesn't.

**Prominence answers what dominance structurally cannot.** Dominance is measured
from the viewpoint within 3 km of the summit, so a mountain hemmed in by taller
neighbours reads as unremarkable however famous it is — from a Tatra viewpoint
the old ranking never named **Rysy at 4 km**, and from 100 km it never named
Gerlachovský štít. The service now returns a precomputed topographic
`prominence` (and `prom_dist_m`, the distance the match had to reach), which
does not move with the viewpoint. `labelRank` sums the two into a **stature** in
metres — `dominance + PROMINENCE_WEIGHT × prominence × matchTrust` — and applies
the distance falloff to that total.

**Summed before the falloff, not after**, which is the only order that works.
Where the total is positive the two are identical arithmetic; where it is
negative they are not, because the falloff _divides_ there. Adding afterwards
would multiply a hemmed-in summit's dominance by `√distance` while dividing its
prominence by it, so no prominence could ever lift it — and negative dominance
is exactly what "hemmed in by taller neighbours" reads as, the case the term
exists for.

Three more decisions in that shape, none of them free choices:

- **Added, not swapped in.** Two thirds of the corpus carries no prominence at
  all — nearer half of what a viewpoint actually sees, the unmatched skewing to
  minor tops. Swapping it in for dominance would rank every one of those last,
  and a mountain nobody could match is not a flat one.
- **Weighed, never thresholded.** The service's own validation calls it reliable
  for ordering above ~300 m and noise below ~150 m; a term proportional to it
  discounts its own unreliable end, where a `prominence >= x` cut would be
  arbitrary at that accuracy.
- **Discounted where the match had to reach.** 1.7% of matches inside 50 m are
  badly wrong against 5.4% past 100 m, so `matchTrust` drops to
  `PROM_DOUBTED_TRUST` past 50 m. Two steps, not a ramp: the service matches two
  ways — position alone within 150 m, position _and_ elevation agreeing out to
  400 m — so distance does not order them, and a ramp to zero would throw away
  the corroborated band precisely because it is the far one. The 0.7 is
  provisional; the service has not measured that band's error rate, since
  selecting on elevation agreement is what makes it unmeasurable the way the
  others were.

0.3 is the default, tuned over four viewpoints: below it Rysy is still unnamed,
above it the effect saturates and distant giants start taking the near field's
names. It is also a **setting** — "Favour real mountains" in the peak-names
menu, 0 to 1 — because it is the one constant here a user can hold an opinion
about and watch the effect of, which the match trust and the payload cap are
not. As an instant slider it is therefore excluded from `PEAK_RANK`, which
pins it at the default like every other movable part.

This belongs here and not in the request. The service is asked for everything it
will name, and ranking is display policy that depends on the panel, the zoom and
the density setting — none of which it knows. Re-ranking costs a re-sort of the
labels in hand; doing it server-side would cost a whole panorama.

**Both terms are the user's**, so `rankLabels` runs in the viewer and
`labelsFromPeaks` hands over an unordered list. That is why the rank is not a
field on `PanoramaLabel`: it would be stale the moment a slider moved.

`labelDistanceWeight` is the exponent `p` in `dominance / distance ** p`, from
`0` to `2` in quarter steps. Two of its stops are the only things a rank can be
read as _measuring_ — `0` is **real size** (raw metres, so the far massif wins)
and `1` is **apparent size** (the angle it subtends, so the near hill wins) —
and `1` sits in the **middle** of the scale, which is where weighing both
equally belongs. `0.5` is the default and asks a summit twice as far for `√2`
the dominance to tie.

**The scale runs past what it can be said to measure**, because a preference for
what is close is a fair thing to want and the exponent goes on earning its keep:
from one viewpoint with 1876 named peaks, `1` names 15 summits beyond 40 km and
`2` names 9, swapping in a 3 km hill and a 10 km one for tops at 30 and 33 km.
It ends at `2` because the near field runs out — the count of names under 10 km
saturates at 9 of the 36 that exist, the pitch allowing no more — not because
the exponent stops working.

**Nine stops, five words.** Only `0`, `1` and `2` get a word of their own, each
being the one thing it is exactly true of; every quarter between takes the
"mostly" on its side. The same trick the density slider plays with its four
words over eleven positions. Naming
every stop was tried and is a trap: past "Nearness" the words become adverbs
("strong", "above all"), which reads as a ladder and invites a rung the scale
has no room for. `labelHazeKm` is the other
end of the same question, and `0` is clear air — no falloff, no cut. Its slider
runs through `LABEL_HAZE_STEPS_KM`, which puts that `0` **after** 400 km rather
than before 10: it means names carrying further than any figure on the slider,
so at the low end it would read as the opposite of what its position says.

Two knobs for what looks like one preference, because they act on different
scales: the exponent sets the trade rate everywhere, while the haze does almost
nothing up close and bites hard past its own distance. Once real views say which
pairs are worth having, they are candidates to collapse into one preset.

`labelRank` is the one number here most worth re-tuning against real views.
Whatever it becomes, it stays a bare ordering with no unit: nothing may test it
against a fixed cut.

**Dominance is signed.** A top that never rises clear of its own ridge scores
how far the ridge stands over it — a shoulder around −37 m, a bump inside a
massif around −281 m — which is what lets the near field order itself instead
of tying at zero in its hundreds. `0` means only that there was nothing at that
depth to compare against. Rank on the value; nothing here may treat it as a
magnitude, and a request floor of `0` would drop exactly the near-field tops a
panorama most wants named — hence `MIN_DOMINANCE_M` sits far below any real
terrain.

**Which peaks come back depends on the render**, since visibility is tested
against the rays it actually cast — two bracketing a summit stand 0.2° apart at
the coarsest detail and 0.017° at a fine one, so a marginal top appears at one
and not the other. Measured across two renders of an Ötztal viewpoint: 2470
peaks in common, 358 of them disagreed about. Dominance does not move the same
way (the service measures it on a grid of its own), though a summit whose
neighbourhood is near-level can still swing hard — 634 m against −0.8 m for one
of them. So a picture's names answer for that picture, and nothing carries them
between renders.

Everything about placement is ours, in two passes. `thinLabels` decides which
summits get a name at all: one per pitch of horizon, in rank order. `layoutLabels`
then walks the survivors and puts each centred just above its subject, climbing a
line at a time where the spot is taken and dropping it where there is no air, all
against **screen** positions.

**The thinning is in degrees, over every candidate — not in pixels, over the ones
on screen.** A count of labels filled from the whole ranked list makes what is
named depend on where the view points: a better-ranked summit scrolling in at one
edge takes the name off a summit in the middle, and a pan is a steady flicker of
names going out for no visible reason. Against degrees the answer holds still, and
labels only come and go at the edges. The pitch is `pitchPx * degPerPx`, so the
zoom is still in it — magnifying spreads the skyline out, which is what reveals
more names with no new request.

**A name the layout then can't fit leaves a hole**, rather than the next
candidate taking its place. The count-based version backfilled — it walked the
ranked list until that many were _placed_ — and that is exactly what cannot be
kept: whether a label finds air depends on screen positions, so which summit
backfills would depend on where the view points, and the flicker would be back
one level down. A vertically crowded skyline therefore shows slightly fewer
names than the pitch alone implies.

Four sliders under one **Peak names** menu, and every one of them acts on what
already arrived. Two cut: **Minimum dominance** says which summits count
(`DOMINANCE_STEPS_M`, a floor in metres) and **Number of names** says how many
of them fit (`labelLayoutLimits`, a level from 0 to `LABEL_DENSITY_MAX`). Two
order: the distance weight and the haze above. None of them narrows the request
— the service is always asked for everything it will name, because a narrower
ask can only take candidates away and would cost a whole render to change, while
a filter over the labels in hand is instant.

**That is also why they are all here and not in the settings modal.** The line
is not how often a control is used but what it costs: the toolbar carries what
rearranges the picture already in hand, the modal carries what has to be asked
for again. Everything in `PanoramaSettingsModal` is a request parameter, and the
Save button stages a render for it; nothing in the toolbar's own menus does.
Quality and the vertical view are the two deliberate exceptions — they _are_
request parameters, but they are how a view is framed while looking at it, so
burying them behind a modal would cost more than the rule is worth.

**The haze also cuts, at three times its distance** (`hazeCutoffM`, beside
`labelRank` so one module owns both halves of what the haze does). As a
weighting alone it can only demote, and the thinning keeps the best name per
stretch of horizon — so a giant 200 km off, alone in its stretch with nothing
near to lose to, is named however far its rank has fallen. That is the one case
where the name is certainly wrong: it is pointing at empty sky. A tail cut on
the same slider closes it without a second control, and it is what the setting's
own prose already claimed ("by two or three times this…"). Note it does not bite
at the default: 120 km × 3 is past the 300 km the picture holds unless the
account has premium and asks for more.

**The service has no peak-distance cut** — peaks come back filtered only by
visibility and whatever `peak_filter` says, then cut to `max_peaks`, and no list
is sent to it (the peaks are its own `--peaks` GeoPackage). Its `range` looks like the same
thing and is not: it bounds the terrain the render _sees_ — a setting of its own
under "Quality", not a way to thin names — so narrowing it to drop a name would take the
ridge out of the picture too, and cost a whole render. Hence a client-side
filter.

The other two read alike but cut differently, which is why they share a menu rather than
being merged: thinning by the pitch keeps whatever ranks highest in each stretch
of horizon, and the rank weighs distance, so it favours the near field; the
dominance floor keeps the summits that stand clear however far off they are. "Every big peak, as many as
fit" needs both, and neither slider reaches it alone. The toggle says where the
count stands and adds the floor beside it only while that is filtering, so the
button stays one word for anyone who never touches it.

The density level moves **both** limits `labelLayoutLimits` returns — the stretch
of horizon one name may claim, and how far it may climb to find room — because either
alone is the one that binds and the other then does nothing. The busiest step has no
width at all: what the picture will physically hold is what asking for the most
ought to mean, leaving collision and the climb as the only limits. A rich view offers far more
peaks than fit on one line — the better part of a thousand from a Tatra summit
over the full turn — so what really decides the count is how many lines they may
stack into; raising the cap alone changes nothing while the climb is exhausted
first.

**Under the name** is a toggle group — elevation, distance, prominence and
isolation (each after a localized letter, `subLineAbbr`), in `SUB_LINE_PARTS`
order — writing a second line under each
name in a smaller, dimmer face. It sits beside the count because it is the other
half of the same question rather than a drawing detail: the box height
(`labelHeight`) parts company with the climb step (`lineHeight`), every label
becomes two lines tall, and fewer of them fit — hence all off by default. The
box is measured as the wider of its two lines, both centred on the subject, and
the figures are formatted once per set of names rather than per frame, the way
the compass ticks are. A part the summit has no figure for — no terrain height,
no matched prominence or isolation — is left out of its line, and a summit with
none keeps its one line in a box laid out for two.

The request **orders and then cuts**, which is the service's intended shape:
`peak_rank` says what matters, `max_peaks` (5000) says how many survive. What a
cut drops is unrecoverable — no client filter restores what was never sent — so
the only thing that makes a cut safe is that the order is _ours_. It once was
not, and a summit 2.1 km from an Ötztal viewpoint was dropped while distant
massifs filled the payload; that report is where this whole area came from.

**The cap does bind** — a Tatra summit answers with 6055 peaks, so 1055 of them
never reach the client — and what it drops is chosen by an order pinned at the
**default** weights. In principle that is a trap: a user who has moved _Rank
peaks by_ or _Favour real mountains_ to an end is served a set truncated by an
ordering they had moved away from, and no slider can ask for the rest without
another render.

Measured rather than reasoned about: of those 1055, **none reaches the top 200**
at any of the four corners of the two ranking sliders — prominence at 0 or at
its maximum, size or nearness, haze on or off. They are deeply negative
dominance at distance, which is the bottom of every ordering rather than of the
default one. That is the property to re-measure before trusting the cap again if
the ranking changes; it was re-measured when the two terms were resummed.

**`PEAK_RANK` is `labelRank` minus everything that moves without a render.**
Same dominance term with the same sign rule, same prominence term with the same
match discount, built from the same constants so the two cannot drift. Left out
deliberately: the haze falloff, the revealed penalty and the user's distance
exponent. Those three are instant sliders, and baking the current haze into the
cut would have the service drop exactly the far giants that switching to "clear
air" exists to reveal — with no render in prospect to fetch them back. So the
request ranks on what could ever be wanted and the viewer ranks on what is
wanted now.

Verified against the running service: the `rank` it returns per peak matches
what `labelRank` computes to within 0.03%, and the worst cases are all deeply
negative dominance at 150–260 km, where `dominance / worth` multiplies the
payload's 0.05 m rounding by `√distance`. Nothing that could reorder anything
but the tail.

**No `peak_filter` is sent**, because the service filters nothing of its own
accord: with no expression it returns every visible summit, so saying "keep
everything" is saying nothing. It briefly was not so — a `min_dominance`
defaulting to 30 m cut the near field for anyone who never mentioned it, which
cost a client-side `-100000` and then a `peak_filter: 1` to switch off. Both are
gone with the parameter.

Every cut this viewer makes stays client-side, and that is the rule rather than
an accident: each is a control the user can move, and the payload cannot be
re-fetched without paying for a render. The service's `revealed_peaks` was the
temptation worth naming — switching the revealed names off would spare the
payload, but the switch is instant and the payload is not, so switching them
back on would have shown nothing until the next render.

Beyond that, how many arrive is not the client's to influence. From a valley
viewpoint the service returned **two** peaks with no floor and no cap — asking
for more cannot conjure what it does not consider visible, so a sparse panorama
is a question for the service, not for these numbers.

Leaders are drawn dark-under-light, like the names' own shadow. A pale line
alone vanishes against the sky, which is where most of them run.

### Adding label sources

`PanoramaLabel` (`labels/types.ts`) is deliberately not the wire's shape. The
renderer knows only summits, and its ranking means nothing for a hut in a
valley — such a thing would score ~0 dominance and be culled before it was
ever returned.

But the client can do this itself: the distance buffer makes visibility
testable here. Project any coordinate with a known elevation into azimuth,
distance and altitude, map it with the documented `x = ((azimuth - az_start)
mod 360) / step`, `y = (alt_max - altitude) / step`, and compare its distance
against `distanceAt` at that pixel — which is exactly what the service does for
a summit. Elevation for arbitrary points comes from the elevation API we
already have.

So a second source (map selection, drawn points, route waypoints, gallery
photos, OSM POIs) plugs in by producing `PanoramaLabel`s; layout, culling,
styling and what a press does need no changes. Ranking is per-kind — angular
dominance only makes sense for summits.

**Pressing a name marks its summit on the map**, and the mark carries the
summit with it: `PanoramaProbe.peak` holds the label's id, name and elevation
beside the coordinates. One picked thing, said in three places at
once — the name in the picture goes the marker's colour, the marker gets a
tooltip, and a readout floating in the picture's top-right corner says it under
the viewpoint's own elevation.

Three because each covers where the other two aren't: the readout is the only
one a finger can read (there is no hover to open a tooltip with), the tooltip
is the one that works when the panel is small or the map is what you are
looking at, and the colour is what says _which_ of a hundred names on the
skyline the other two are talking about.

`distance` and `azimuth` sit on the probe itself rather than inside `peak`,
because a press on the bare terrain reads both off the picture just the same —
that is the whole of what such a press asked. Only the `peak` half is optional,
so the tooltip and the footer both carry the figures and add the name above
them where there is one. The marker is interactive so that a press on the pin
does not fall through to the map, which under this tool picks a new viewpoint —
nobody presses a pin meaning to move house.

**The eye marker says its own elevation**, from `meta.eye_elevation` — the
render answers it for the place it was taken from, so there is no request to
make, no account to branch on (the service clamped what it would give this one
when it drew the picture) and no credit to add beyond the ⓘ panel's. It is the
eye's height, `settings.eye` included, not the bare DEM value.

It is hidden the moment the marker is dragged off the rendered viewpoint, since
dragging stages a new place without rendering and the figure would then be
about somewhere else. Only the viewpoint is compared, not the whole render key:
reframing or changing the tier makes another picture of the same spot, and the
same spot is the same height.

**Elevation is not derived for a terrain press.** It looks as though it should
be: the image row gives the altitude angle, and `eye + distance × tan(alt)`
follows. It doesn't survive the far field — the renderer draws with Earth
curvature and refraction, so at 50 km the naive inversion is out by the better
part of 200 m, and matching its correction means guessing its constants. The
right source is the elevation API the app already talks to
(`src/shared/elevation.ts`), keyed on the ground point the press already
resolves. Not wired up yet.

Earlier attempts, both worse: a card drawn in the picture put the answer over
the very skyline it was about and stole presses and hover from the viewer under
it; a toast said it somewhere the eye had no reason to be, and timed out while
the thing it described was still on screen.

## Round to a toposcope

The first item of the toolbar's ⋮ menu turns the picture into a
[toposcope](../src/features/toposcope/): `panoramaToposcopeProcessor` stands the
dial's centre on the render's viewpoint (`makeToposcopeCenter`, or the existing
centre moved rather than a second one appearing) and adds one drawn point per
named summit, then opens the tool. Both panels float, so neither closes the
other.

A converted summit is an ordinary drawing point — `poi:peak`, `props.name` and
`props.ele`, label `{p:name}` — because the dial has no store of its own: its
rays _are_ the drawn points, and its default templates then read the name over
the elevation and distance with nothing typed in. The point is what carries the
conversion into a saved map, a URL and a GeoJSON export.

**The rays are worked out from the render, never read off the screen.** The
viewer's own `named` set was the obvious source and is the wrong one: it is
thinned in pixels, so zooming in names more of the skyline and pressing the
button at a different magnification would give a different dial. The processor
runs the same filters (`candidateLabels`) over `render.labels` and thins by a
pitch of its own — the density setting read at `REFERENCE_DEG_PER_PX`, the
picture at its natural framing, with `DIAL_MIN_PITCH_DEG` under it. So the
peak-name sliders still say how busy the dial is, and nothing else does.

The floor carries **both** ends of that slider, where `labelLayoutLimits` sets no
pitch: the busiest step, which asks for all the picture holds, and "none", which
turns names off in the picture — not an answer to a button pressed for a dial of
them. It caps the dial at 72 rays.

**Every point goes in one `dataViewerEditFeatures`** — an edit, not a load, so
the data stops being its `track-uid=` file and keeps its elevation decision and
active line. Adding them one at a time
pushes a history entry per summit — a `point=` param is a content change, and
`urlProcessor` never holds a push back — which WebKit refuses past a hundred in
ten seconds.

**Whether the drawing already on the map is kept is the user's answer, not a
rule.** A map with drawn points on it asks (`useConfirmChoice`, the shape
`MyMapsModalList` uses for the same question) and the choice rides in the
action's `replace`. Appending leaves a summit already standing within
`placeKey`'s five decimals alone, so appending twice from one picture doesn't
double every ray; replacing takes every drawn point away, and the selection with
them where it named one.

An existing centre **moves** to the new viewpoint under either answer — a dial
centred anywhere else would measure the new summits from a place the picture was
not taken from — so the dialog says so: it re-aims rays that were already there,
which "append" alone would not lead anyone to expect.

## Sun and moon

`sky/` draws a day's path of the sun and the moon over the picture and lists
where each crosses the skyline. **All of it is client-side**: the distance
buffer already holds the skyline, and positions are a few hundred lines of
Meeus, so changing the day costs no render.

- **The skyline** (`horizonProfile`) is the topmost terrain row of each column,
  as true altitude: the picture's rows already carry curvature and terrestrial
  refraction. A column clipped by the frame's top or bottom answers `null`
  for anything past that edge rather than guessing. Cached per depth buffer.
- **Positions** (`astro.ts`) are apparent and topocentric: atmospheric
  refraction is added (≈0.5° at the horizon, minutes of time), and the moon's
  parallax taken off (≈1°). A crossing is the **upper limb**: the last sliver
  gone, the first one out.
- **The path follows the centre, the crossing the limb**, so the solid/dashed
  split sits a radius above the crossing. The crossing is drawn as the disc at
  its true size, its top on the skyline — a ring at the centre alone reads as
  sunk into the terrain.
- **A minute per sample**, and both crossings — the limb's event and the
  centre's solid/dashed split — bisected to the second between the two samples
  they lie between. Not interpolated: the skyline is jagged, so only re-asking
  the profile at each step lands on it. A minute of the moon is tens of pixels
  zoomed in, so the split at a whole minute shows.
- **Times are the browser's zone**; the day is local midnight to midnight, and
  `skyDate` `null` means today, so the paths follow the clock past midnight.
- **The pointer reads a path by bearing**, not by closeness to its line: where
  each path crosses the pointer's column, interpolated between the two minute
  samples either side, it says the time, the elevation and how far the centre
  stands over (or below) the skyline at that bearing. The pointer's height
  only picks between crossings of one column. Hover for a mouse or pen, a
  press for anything, like the distance readout; the skyline part is left out
  where the frame clips the column.
- **A lifted picture gets no tracks at all** — no paths, no footer times — its
  skyline standing higher than it is; the menu is disabled with a tooltip
  saying so.

## Caveats to keep surfaced

The ⓘ panel says them, and they are the support mail this feature would
otherwise generate:

- **The terrain model is bare earth.** Forests and buildings are invisible, so
  a view a forest would block is drawn as if it were clear. This is by far the
  largest source of error — around 200× bigger than the difference between two
  national datasets at a border.
- **Coverage varies.** National LiDAR where it exists, the global GEDTM30
  elsewhere; the transition is seamless but the detail is not uniform.
- **The eye is the local maximum** within a few metres of the click, because
  the pyramid stores an average and averaging costs a sharp summit more than it
  costs flat ground.
- **An unfolded picture is a drawing.** Said only while the lift is set, since
  without one the picture keeps the promise this takes back: a dashed-leader
  peak is really behind a ridge, and a distance read off the depth buffer no
  longer implies a line of sight.

Attribution follows the render and comes from the service, which reads it from
the same `source.json` tree the elevation API credits a read from — so a model's
licence text is written once, on the server, and nothing here keeps a copy.
`meta.sources` names the models behind this view, each with its own credit.
`TerrainCreditsSchema` (`shared/terrainService.ts`) flattens them, and the panel
shows what came back — a render always names its models, so nothing stands in for
them here. The viewshed's credit is the same list, added past `Attribution`'s
country filter: a 300 km render is not narrowed by the viewport it is looked at
from.

## Not done yet

- Narrow-`fov` re-render for real optical zoom past the image's own pixels;
  the service says it is proportionally cheap.
- Entry from a selected peak, and the toposcope's own way back to a panorama.
- The sky date in the URL.
