---
title: The map on your web page
icon: FaCode
order: 810
---

Freemap can be put on any web page as an embedded map. It shows the map as you set it up, and the page can also control it from its own JavaScript.

## Making the code

Open :FaCode: [Embed map](#show=embed) in the main menu (<kbd>e</kbd> <kbd>e</kbd>). The embedded map shows your map as it is now: its view and maps, and what you have put on it, such as a drawing, a planned route or a track. Set the map up first, then open the dialog.

- **Dimensions**: the **Width** and **Height** of the map on the page.
- **Language**: **Automatic** follows the visitor's browser; a chosen language is the same for every visitor.
- **Enable features**: the controls visitors get — **Search**, **Map layer switch**, **Find me**, **Fullscreen** and **3D and globe menu**, and where they have something to show:
  - **Lookup panel** (the panel of a found place), while search is on or a search result is on the map,
  - **Colorize legend**, when a route, track or live tracking is colorized,
  - **Elevation profile**, for a planned route, a track or live tracking.
- **Maps in the map layer switch**, while the switch is on: the maps it offers; type to add one (**Add a map**). The maps on the map are always in.
- **Layer toolbars (viewshed, radar, photos, events)**: **Full**, **Name only** or **None**, while one of those layers is on the map or in the switch.
- **Show on the map**: what your map holds — a planned route, drawing and data, objects, live tracking — each of which can be left out of the embedded one.

![The Embed map dialog with a planned route](./images/embed-dialog.en.webp)

Check the preview and press :FaClipboard: **Copy code**, then paste the code into your page. The map's address in the code can also be adjusted by hand; its parts are described in [Links to the map](#show=manual/links).

The embedded map looks the same for every visitor: it uses none of the visitor's own Freemap settings or sign-in. Visitors can look at it, open the panel of a place or photo, and switch maps, but not edit anything.

Ready-made embedded maps, each with its code, are on the [embed examples](/embed-examples/) page: routes, POIs, a place lookup, drawings, a GPX track, map layers, photos, the radar, the viewshed, live tracking, 3D and more. Under each map there are buttons that try the JavaScript API on it.

## Controlling the map from JavaScript

Include the client script and attach it to the iframe:

```html
<iframe id="map" src="https://www.freemap.sk/#map=13/48.15/17.11&embed-ui=mapSwitch" style="width: 100%; height: 480px; border: 0"></iframe>
<script src="https://www.freemap.sk/freemap-embed.js"></script>
<script type="module">
  const map = FreemapEmbed.attach(document.getElementById('map'));

  map.on('selected', (selection) => console.log(selection));

  await map.call('set-map-view', { lat: 49.18, lon: 20.07, zoom: 12 });
</script>
```

- `map.call(command, args)` runs a command and resolves with its result, or rejects with its error. It waits until the map is ready.
- `map.on(event, fn)` listens to an event, or to all of them with `'*'` (then `fn(event, data)`); it returns a function that stops listening.
- `map.ready` resolves once the map answers; `map.detach()` stops listening to it.

Without the script, post messages to the iframe and listen for messages from it:

- a command: `{ freemap: { v: 1, id, call, args } }`
- its answer: `{ freemap: { v: 1, id, result } }` or `{ freemap: { v: 1, id, error } }`
- an event: `{ freemap: { v: 1, event, data } }`

`v` is the version of the messages; it changes only when a page written for the old one would misread them. Commands are accepted only from the page that embeds the map.

## Commands

Coordinates are WGS 84 degrees; distances are in metres and times in seconds. `list-commands` answers with every command, its description and the JSON Schema of its arguments. Arguments marked `?` are optional.

### The map view

| Command | Arguments | What it does |
| --- | --- | --- |
| `get-map-view` | | The centre, zoom, bearing, pitch, 3D and globe settings, visible bounds, the layers that are on and a link to this view |
| `set-map-view` | `lat?`, `lon?`, `zoom?`, `bearing?`, `pitch?` | Moves the map |
| `fit-map-to-area` | `west`, `south`, `east`, `north` | Zooms to a bounding box |
| `set-map-3d` | `model?` (`none`, `terrain`, `surface-over-terrain`), `exaggeration?`, `globe?` | Turns the 3D terrain and the globe on or off |

### Maps

| Command | Arguments | What it does |
| --- | --- | --- |
| `list-map-layers` | | Every map with its code, name and whether it is a base map or an overlay |
| `set-map-layers` | `base?`, `overlays?` | Switches maps by their codes; `overlays` replaces the overlays that are on |

### Search and places

| Command | Arguments | What it does |
| --- | --- | --- |
| `search-places` | `query`, `limit?` | Searches places and shows the results |
| `show-search-result` | `index` | Selects one of the results and zooms to it |
| `clear-search-results` | | Removes the results |
| `describe-place` | `lat`, `lon` | What is at a point: the nearest place, the OSM elements there and the areas containing it |
| `list-object-categories` | `search?` | The categories of objects (POIs), with the filter `show-objects` takes |
| `show-objects` | `categories` | Shows objects of the given categories in the current view; zoom 8 or closer |

### Routes

| Command | Arguments | What it does |
| --- | --- | --- |
| `plan-route` | `points` (`{ lat, lon, shaping? }`, at least two), `transportType?`, `mode?` (`route`, `trip`; `trip` only with an `-osrm` transport) | Plans a route and draws it; answers with its distance, duration and alternatives |
| `get-route-itinerary` | | The turn-by-turn steps of the planned route |
| `get-route-elevation` | | The climb, drop and highest and lowest point of the planned route |

`transportType` is one of `hiking`, `foot`, `easyhike`, `bike`, `mtb`, `gravelbike`, `racingbike`, `ebike`, `car`, `carnotoll`, `car4wd`, `motorcycle`, `stroller`, `manual`, `foot-osrm`, `bike-osrm`, `car-osrm`.

### Drawing

| Command | Arguments | What it does |
| --- | --- | --- |
| `add-marker` | `lat`, `lon`, `label?`, `color?`, `markerType?` (`pin`, `square`, `ring`), `icon?` | Adds a marker |
| `draw-line` | `points` (`{ lat, lon }`), `label?`, `color?`, `width?` | Draws a line |
| `draw-area` | `points` (`{ lat, lon }`), `label?`, `color?`, `fillColor?` | Draws an area |
| `list-drawings` | | Everything drawn or loaded from a file, with its index |
| `remove-drawing` | `index` | Removes one drawing |

Colours are CSS hex colours, alpha allowed (`#ff0000`, `#ff000080`).

### Data and elevation

| Command | Arguments | What it does |
| --- | --- | --- |
| `get-map-features` | `deliver?` | Everything on the map as GeoJSON |
| `download-map-features` | `format` (`gpx`, `geojson`, `kml`), `elevation?`, `name?` | Downloads it as a file |
| `get-elevation` | `points` (`{ lat, lon }`) | The elevation of points |

### The visitor

| Command | Arguments | What it does |
| --- | --- | --- |
| `pick-location` | `prompt?` | Asks the visitor for a location |
| `clear-map` | | Removes everything put on the map |
| `set-language` | `language` (a code such as `en` or `sk`, or `auto` for the browser's) | Switches the map's language without reloading it; answers once it is shown |
| `get-app-state` | | The type of the selected feature, the language and whether the browser is online |
| `get-app-guide` | `section?` | Freemap's reference for AI assistants |
| `list-commands` | | Every command with its arguments |

`pick-location` shows the prompt above the map, or **Click the map to pick a location** without one, with a place search and **Cancel**. The visitor clicks the map or picks a found place, and the command answers with `{ lat, lon }`; it answers with `null` when the visitor cancels. A route to a fixed finish, from wherever the visitor starts:

```js
const start = await map.call('pick-location', { prompt: 'Where do you start?' });

if (start) {
  await map.call('plan-route', {
    points: [start, { lat: 48.1439, lon: 17.0999 }],
    transportType: 'foot',
  });
}
```

## Events

| Event | Data | When |
| --- | --- | --- |
| `ready` | `{ commands }` | The map is ready for commands |
| `viewChanged` | `{ center: { lat, lon }, zoom, bearing, pitch }` | The view moved, once it settles |
| `selected` | the selected feature (`{ type, … }`), or `null` | The visitor selected something, or nothing |
| `layersChanged` | `{ layers }`: the codes of the maps that are on | The maps changed, by the visitor's map switch or a command |
| `routeComputed` | `{ transportType, mode, distance, duration, alternatives, waypoints }`, or `null` | A route was computed, or the visitor switched to one of its alternatives; `null` when none was found |
