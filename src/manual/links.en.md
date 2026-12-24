---
title: Links to the map
icon: FaLink
order: 950
---

Every Freemap address says what the map shows: the view, the maps, a route, markers, a found place. Anyone opening the link sees the same map, so a link is a way to show something on Freemap from your own web page, an e-mail or a chat — and the same address, framed, is an [embedded map](#show=manual/embed).

## Making a link

The easiest way is to set the map up in Freemap and copy the address from the browser, or with :FaExternalLinkAlt: **Share / Open in external app** → :FaClipboard: **Copy page URL** in the main menu (<kbd>j</kbd> <kbd>c</kbd>). To write or adjust one by hand, this chapter describes the parts.

An address looks like this:

```
https://www.freemap.sk/#map=13/48.4588/18.8931&layers=X~I&q=Sitno
```

- The parts follow `#`, as `name=value`, joined by `&`. `?` in place of `#` works too.
- `www.freemap.sk` and `www.freemap.eu` take the same parts; they differ in the language and the area they start with.
- Coordinates are WGS 84 degrees, latitude first, written as `latitude/longitude` (`48.4588/18.8931`).
- A value with characters that have a meaning in an address — `#`, `&`, spaces, `%` — is percent-encoded: `%23` for `#`, `%20` for a space.
- Some parts are acted on once and then disappear from the address, such as a file to import; the map keeps what they showed.

## The view and the maps

| Part | Value | Example |
| --- | --- | --- |
| `map` | `zoom/latitude/longitude`, optionally `/bearing/tilt` in degrees | `map=13/49.17/20.09/30/60` |
| `geo` | a geo URI, in place of `map` | `geo=geo:48.4588,18.8931?z=14` |
| `layers` | map codes, `~`-separated: one base map, then overlays | `layers=S~xh` |
| `lang` | the language: `en`, `sk`, `cs`, `de`, `hu`, `it`, `pl`, `es`, `fr`, `sl` | `lang=de` |

Some map codes:

| Code | Map | Code | Map |
| --- | --- | --- | --- |
| `X` | Outdoor | `I` | Photos |
| `S` | Aerial | `w` | Wikipedia |
| `O` | OpenStreetMap | `R` | Weather radar |
| `FL` | OpenFreeMap Liberty | `xh` | Hiking trails |
| `h` | Parametric terrain shading | `xb` | Bicycle trails |

Any other map shows its code in the address once it is switched on.

## Places and objects

| Part | Value | Example |
| --- | --- | --- |
| `q` | a search; `@latitude,longitude` looks up what is at that point | `q=Sitno`, `q=%4048.4026%2C18.8775` |
| `objects` | categories of objects (POIs), `;`-separated, as OSM tags | `objects=amenity%3Drestaurant;amenity%3Dcafe` |
| `osm-node`, `osm-way`, `osm-relation` | an OpenStreetMap element by its id, kept on the map; repeatable | `osm-way=123456` |

## Markers, lines and areas

| Part | Value |
| --- | --- |
| `point` | a marker: `latitude/longitude`, then style fields; one `point` per marker |
| `line` | a line: its points, `,`-separated, then style fields |
| `polygon` | an area: its points, `,`-separated, then style fields |

Style fields follow the coordinates, each starting with `%1E` and a letter:

| Field | Meaning | Example |
| --- | --- | --- |
| `L` | the label | `%1ELMeeting point` |
| `C` | colour, hex, with optional opacity | `%1EC%23d32f2f` |
| `F` | fill colour of an area | `%1EF%23d32f2f33` |
| `W` | line width | `%1EW5` |
| `D` | dashes, lengths `,`-separated | `%1ED4,4` |
| `S` | marker shape: `p` pin, `s` square, `r` ring | `%1ESr` |
| `I` | marker icon: `poi:<name>` or `fa:<name>` | `%1EIpoi%3Aviewpoint` |
| `P` | properties: names and values joined by `%1F` | `%1EPname%1FSitno%1Fele%1F1009` |

A red marker labelled Sitno and a blue dashed line:

```
#map=14/48.398/18.876&point=48.402649/18.877483%1EC%23d32f2f%1ELSitno&line=48.3934/18.8722,48.3975/18.8739,48.4026/18.8775%1EC%231976d2%1EW4%1ED6,4
```

A label can be written from the properties: `{p:name}` stands for the value of `name`, and a part in square brackets is shown only where all its values exist. `{p:name}[ ({p:ele} m)]` labels a summit "Sitno (1009 m)" and a saddle without an elevation just with its name.

## Routes

| Part | Value | Example |
| --- | --- | --- |
| `points` | the start, waypoints and finish, `,`-separated | `points=48.4588/18.8931,48.4022/18.8781` |
| `transport` | how the route is travelled; without it, `points` is ignored | `transport=hiking` |
| `route-mode` | `roundtrip`, `trip` or `isochrone`, below; a plain route without it | `route-mode=roundtrip` |
| `trip-distance` | the length of a generated loop, metres | `trip-distance=20000` |
| `iso-time-limit`, `iso-distance-limit` | how far the isochrone reaches, seconds or metres | `iso-time-limit=1800` |
| `departure` | when the route sets off, UTC | `departure=2026-12-24T08:00Z` |
| `route-colorize-by` | what the route is coloured by, such as `elevation`, `steepness` or `surface` | `route-colorize-by=elevation` |
| `route-colorize-legend` | the colour legend beside `route-colorize-by`, `1` shown, `0` hidden | `route-colorize-legend=1` |

`transport` is one of `hiking`, `foot`, `easyhike`, `bike`, `mtb`, `gravelbike`, `racingbike`, `ebike`, `car`, `carnotoll`, `car4wd`, `motorcycle`, `stroller`, `manual`, `foot-osrm`, `bike-osrm`, `car-osrm`.

What `route-mode` does depends on the transport:

- With the `-osrm` transports, `trip` keeps the start and finish and puts the points between them in the shortest order, and `roundtrip` goes through all the points and back to the start.
- With the others, `roundtrip` is a loop generated from the start, `trip-distance` long, and `isochrone` shows how far one gets from the start; `trip` makes a plain route.

## Tracks and files

| Part | Value | Example |
| --- | --- | --- |
| `import-url` | the address of a GPX, KML, KMZ, TCX, GeoJSON or zipped shapefile to show, percent-encoded | `import-url=https%3A%2F%2Fexample.com%2Ftrip.gpx` |
| `track-colorize-by` | what tracks are coloured by: `elevation`, `steepness`, `time`, `speed`, `heartRate` and more | `track-colorize-by=speed` |
| `track-style` | the style of what the file doesn't style itself, as the style fields above | `track-style=C%23ff000080%1EW8` |

The file must be reachable from the visitor's browser: the server holding it has to allow it (CORS). The map doesn't move to the file by itself, so give a `map` too.

## Live tracking

| Part | Value | Example |
| --- | --- | --- |
| `track` | a device's watch token, then `/l:` and a label | `track=abc123/l:Our%20bus` |
| `follow` | the device the map follows | `follow=abc123` |

Tokens are made in [Live tracking](#show=manual/tracking).

## Dialogs and tools

| Part | Value | Example |
| --- | --- | --- |
| `show` | a dialog to open, such as a manual chapter or a photo | `show=manual/route-planner`, `show=gallery-viewer/123` |
| `tools` | tools to open, `,`-separated | `tools=route-planner` |

## Embedded maps

An embedded map reads two more parts, described in [The map on your web page](#show=manual/embed): `embed-ui` (the controls visitors get) and `embed-maps` (the maps of its map switch). **Embed map** in the main menu writes them.
