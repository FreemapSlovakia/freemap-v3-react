import { MaptilerAttribution } from '@app/components/MaptilerAttribution.js';
import { CookiesConsentText } from '@features/auth/components/CookiesConsentText.js';
import { CookieConsent } from '@features/cookieConsent/components/CookieConsent.js';
import { Attribution } from '@shared/components/Attribution.js';
import shared from './en-shared.js';
import { addError, type Messages } from './messagesInterface.js';

const masl = 'm\xa0a.s.l.';

const getErrorMarkup = (ticketId?: string) => `
<h1>Application error!</h1>
<p>
  ${
    ticketId
      ? `The error has been automatically reported under Ticket ID <b>${ticketId}</b>.`
      : ''
  }
  You can report the problem at <a href="https://github.com/FreemapSlovakia/freemap-v3-react/issues/new" target="_blank" rel="noopener noreferrer">GitHub</a>,
  or eventually email us the details at <a href="mailto:freemap@freemap.sk?subject=Nahlásenie%20chyby%20na%20www.freemap.sk">freemap@freemap.sk</a>.
</p>
<p>
  Thank you.
</p>`;

const outdoorMap = 'Outdoor';

const messages: Messages = {
  general: {
    iso: 'en_US',
    elevationProfile: 'Elevation profile',
    save: 'Save',
    cancel: 'Cancel',
    modify: 'Modify',
    delete: 'Delete',
    remove: 'Remove',
    close: 'Close',
    cancelAutoClose: 'Cancel auto-close',
    collapse: 'Collapse',
    expand: 'Expand',
    showMore: 'Show more',
    apply: 'Apply',
    exitFullscreen: 'Exit fullscreen mode',
    fullscreen: 'Fullscreen',
    yes: 'Yes',
    no: 'No',
    masl,
    viewpoint: 'Viewpoint',
    eyeHeight: 'Eye height',
    eyeHeightHint:
      'How high above the ground you are standing — a tower or a drone, not the elevation itself.',
    maxVisibleDistance: 'Max. visible distance',
    info: 'Information',
    terrain: {
      bareEarth:
        'The terrain model is bare earth: forests and buildings are invisible, so ground a forest would hide is treated as open. This is by far the largest source of error.',
      coverage:
        'Detail varies by country. Where a national laser-scanned model exists the near field is sharp; elsewhere a global 30 m model answers.',
    },
    copyCode: 'Copy code',
    markdown: {
      write: 'Write',
      preview: 'Preview',
      hint: () => (
        <>
          Text can be formatted with{' '}
          <a
            href="https://commonmark.org/help/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Markdown
          </a>
          .
        </>
      ),
    },
    loading: 'Loading…',
    placeAway: ({ name, distance }) => `${name}, ${distance} away`,
    ok: 'OK',
    preventShowingAgain: "Don't show next time",
    closeWithoutSaving: 'Close the window with unsaved changes?',
    resetToDefaults: 'Reset to default',
    back: 'Back',
    valueRange: ({ min, max }) => (
      <>
        Enter a value between {min} and {max}.
      </>
    ),
    valueAbove: ({ min }) => <>Enter a value above {min}.</>,
    invalidUrl: 'Enter a URL starting with http:// or https://.',
    internalError: ({ ticketId }) => (
      <span dangerouslySetInnerHTML={{ __html: getErrorMarkup(ticketId) }} />
    ),
    processorError: ({ err }) => addError(messages, 'Application error', err),
    seconds: 'seconds',
    minutes: 'minutes',
    meters: 'meters',
    createdAt: 'Created At',
    modifiedAt: 'Modified At',
    actions: 'Actions',
    add: 'Add new',
    clear: 'Clear',
    convertToDrawing: 'Convert to drawing',
    toggleObjectType: 'Click to show or hide objects of this type',
    copyToDrawing: 'Copy to drawing',
    copyTo: ({ tool }) => <>Copy to {tool}</>,
    convertAllToDrawing: 'Convert all to drawing',
    openIn: ({ what }) => <>Open in {what}</>,
    panoramaFromHere: 'Panorama from here',
    viewshedFromHere: 'Viewshed from here',
    toposcopeFromHere: 'Toposcope from here',
    lookAtInPanorama: 'Look at this in the panorama',
    locationActions: 'Location actions',
    convert: {
      geometry: 'Geometry',
      pointOnly: 'Point only',
      fullGeometry: 'Own geometry',
      label: 'Label',
      labelHint: 'Write {p:name} to draw a property called name.',
      labelMode: 'Store label as',
      preview: 'Preview',
      labelTemplate: 'Template',
      labelResolved: 'Plain text',
      properties: 'Properties to transfer',
      noProperties: 'No properties to transfer.',
      labelKeysKept: 'A property the label uses is always transferred.',
    },
    simplify: {
      title: 'Simplify',
      deviation: 'Maximum deviation',
      none: 'none',
      vertices: ({ from, to }) => (
        <>
          Points: {from} → {to}
        </>
      ),
    },
    copyUrl: 'Copy URL',
    copyPageUrl: 'Copy page URL',
    savingError: ({ err }) => addError(messages, 'Save error', err),
    loadError: ({ err }) => addError(messages, 'Loading error', err),
    deleteError: ({ err }) => addError(messages, 'Deleting error', err),
    operationError: ({ err }) => addError(messages, 'Operation error', err),
    deleted: 'Deleted.',
    saved: 'Saved.',
    visual: 'Display',
    drawingTool: 'Drawing tool',
    noDrawingTool: 'Select',
    copyOk: 'Copied to clipboard.',
    inAppBrowser:
      'This page is open in another app’s built-in browser, without your Freemap login and settings. Open it outside, or copy the link and paste it into the search box of your installed Freemap.',
    openInApp: 'Open in app',
    openInSafari: 'Open in Safari',
    copyLink: 'Copy link',
    noCookies: () => (
      <>
        This functionality requires accepting the{' '}
        <CookiesConsentText>cookies consent</CookiesConsentText>.
      </>
    ),
    name: 'Name',
    icon: 'Icon',
    iconChoose: 'Choose icon…',
    iconNone: 'No icon',
    iconSearch: 'Search icons',
    load: 'Load',
    unknown: 'Unknown',
    enablePopup: 'Please enable pop-up windows for this site in you browser.',
    broadcastChannelUnsupported:
      'This action isn’t supported in your browser (BroadcastChannel is unavailable, e.g. in private mode or an in-app browser). Please use a standard window in a modern browser.',
    componentLoadingError:
      'Component loading error. Please check your internet connection.',
    offline: 'You are not connected to the internet.',
    offlineUnavailable: 'Unavailable without an internet connection.',
    offlineToolUnavailable:
      'This tool can’t load anything without an internet connection.',
    offlineNotice:
      'You are not connected to the internet, so nothing here can be loaded or sent.',
    connectionError: 'Error connecting the server.',
    experimentalFunction: 'Experimental function',
    externalService: 'Someone else’s service, with usage restrictions',
    attribution: () => <Attribution unknown="Map licence is not specified" />,
    unauthenticatedError: 'Please log-in to access this feature.',
    confirmation: 'Confirmation',
    export: 'Export',
    success: 'Success!',
    expiration: 'Expiration',
    privacyPolicy: 'Privacy policy',
    termsOfService: 'Terms of service',
    refundPolicy: 'Refund policy',
    infoAndLegal: 'Map information and legal',
    newOptionText: 'Add %value%',
    noOptionsText: 'Nothing found for %value%',
    deleteButtonText: 'Remove %value% from the list',
    accept: 'Accept',
  },

  generic: {
    color: 'Color',
    size: 'Size',
    weight: 'Weight',
    width: 'Width',
  },

  theme: {
    light: 'Light mode',
    dark: 'Dark mode',
    auto: 'Automatic mode',
  },

  cardinals: {
    n: 'N',
    ne: 'NE',
    e: 'E',
    se: 'SE',
    s: 'S',
    sw: 'SW',
    w: 'W',
    nw: 'NW',
  },

  mailWatch: {
    unwatch: 'Email notifications are on — turn off',
    watch: 'Email notifications are off — turn on',
    disabled: 'These emails are off in your account settings',
    noEmail: 'Your account has no confirmed email address',
    title: 'Email notifications',
    stopped: ({ kind, title }) =>
      `You will no longer get emails about the ${{ event: 'event', picture: 'photo' }[kind]}${title ? ` "${title}"` : ''}.`,
    resumed: ({ kind, title }) =>
      `You will get emails about the ${{ event: 'event', picture: 'photo' }[kind]}${title ? ` "${title}"` : ''} again.`,
    filterStopped: ({ title }) =>
      `You will no longer get emails about new events for the saved filter "${title}".`,
    filterResumed: ({ title }) =>
      `You will get emails about new events for the saved filter "${title}" again.`,
    filterGone:
      'This saved filter no longer exists, so no more emails come for it.',
    undo: 'Undo',
    stop: 'Stop the emails',
    openEvent: 'Open the event',
    openPhoto: 'Open the photo',
    settings: 'Email settings',
    invalid: 'This link is not valid.',
    gone: (kind) =>
      `This ${{ event: 'event', picture: 'photo' }[kind]} no longer exists, so no more emails come about it.`,
  },

  comments: {
    none: 'No comments',
    login: 'Log in to join the discussion.',
    placeholder: 'New comment',
    add: 'Add',
    edited: 'edited',
    deleted: 'Comment deleted',
    removedByOwner: {
      event: 'Removed by the organizer',
      picture: "Removed by the photo's author",
    },
    removedByModerator: 'Removed by a moderator',
    deleteTitle: 'Delete comment',
    deleteMessage: 'Delete this comment? Its text cannot be restored.',
  },

  selections: {
    drawPoints: 'Point',
    drawLines: 'Line',
    drawPolygons: 'Polygon',
    drawPolygonHole: 'Hole in polygon',
    tracking: 'Tracking',
    linePoint: 'Line point',
    polygonPoint: 'Polygon point',
    objects: 'Object (POI)',
    event: 'Event',
  },

  tools: {
    none: 'Close tool',
    routePlanner: 'Route finder',
    objects: 'Objects (POIs)',
    photos: 'Photos',
    drawPoints: 'Point drawing',
    drawLines: 'Line drawing',
    drawPolygons: 'Polygon drawing',
    dataViewer: 'Drawing and data',
    changesets: 'Map changes',
    mapDetails: 'Map details',
    tracking: 'Live tracking',
    gpsRecorder: 'GPS recorder',
    toposcope: 'Toposcope',
    panorama: 'Panorama',
    myMaps: 'My maps',
    myMap: 'My map',
  },

  mainMenu: {
    title: 'Main menu',
    logOut: 'Log out',
    logIn: 'Log in',
    account: 'Account',
    mapFeaturesExport: 'Map data export',
    gpsDevicesMapExports: 'Maps for GPS devices',
    embedMap: 'Embed map',
    offlineMapExport: 'Offline maps export',
    supportUs: 'Support Freemap',
    help: 'Info & help',
    back: 'Back',
    mapLegend: 'Map legend',
    contacts: 'Contacts',
    feedback: 'Feedback',
    translationFeedback: 'Translation feedback',
    facebook: 'Freemap on Facebook',
    twitter: 'Freemap on Twitter',
    youtube: 'Freemap on YouTube',
    github: 'Freemap on GitHub',
    mastodon: 'Freemap on Mastodon',
    googlePlay: 'Freemap on Google Play',
    appStore: 'Freemap on App Store',
    automaticLanguage: 'Automatic',
    mapToDocumentExport: 'Map export to image/document',
    terrainModel: '3D terrain model',
    osmWiki: 'OpenStreetMap documentation',
    wikiLink: 'https://wiki.openstreetmap.org/wiki/Main_Page',
    status: 'Services status',
    language: 'Language',
    manual: 'Manual',
  },

  main: {
    title: shared.title,
    description: shared.description,
    clearMap: 'Clear map elements',
    close: 'Close',
    closeTool: 'Close tool',
    locateMe: 'Locate me',
    pickPlacePrompt: 'Click the map where the place is',
    placeName: 'Place name',
    addPlace: 'Add place',
    locationError: 'Error getting location.',
    locationNoSignal: 'No GPS signal yet.',
    headingSource: 'Direction indicator',
    headingSources: {
      none: 'Hidden',
      gps: 'Direction of travel',
      compass: 'Device compass',
    },
    headingSourceHelp:
      'Direction of travel comes from the GPS and only shows while you are moving. The device compass works while standing still too, but needs permission and can be inaccurate.',
    bearingLine: 'Distance and bearing',
    bearingLineHelp:
      'While locating, draws a line between your position and a crosshair in the middle of the map, labelled with the distance and the bearing from your position to the crosshair. Appears once you pan the map away from your position.',
    compassPermissionDenied: 'Access to the compass was denied.',
    compassUnavailable:
      'No compass data. Your device may have no compass, or access to it is blocked.',
    resetNorth: 'Point north',
    layFlat: 'Lay flat',
    tilt: 'Tilt the map',
    compassDrag: 'Drag to turn and tilt the map',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    devInfo: () => (
      <div>
        This is a testing version of Freemap Slovakia. For production version
        navigate to <a href="https://www.freemap.sk/">www.freemap.sk</a>.
      </div>
    ),
    copyright: 'Copyright',
    cookieConsent: () => (
      <CookieConsent
        prompt="Some features may require cookies."
        local="Cookies of local settings and login via social networks"
        analytics="Analytics cookies"
      />
    ),
    infoBars: {},
  },

  search: {
    inProgress: 'Searching…',
    noResults: 'No results found',
    prompt: 'Enter the place',
    routeFrom: 'Route from here',
    routeTo: 'Route to here',
    fetchingError: ({ err }) => addError(messages, 'Searching error', err),
    buttonTitle: 'Search',
    placeholder: 'Search places and functions',
    findPlace: 'Find a place or address',
    result: 'Lookup',
    showMore: 'Show more',
    recent: 'Recent searches',
    places: 'My places',
    keepOnMap: 'Keep on the map',
    offlineHint:
      'Without an internet connection only coordinates, a bounding box, tile numbers (z/x/y) or pasted GeoJSON can be found.',
    sources: {
      bbox: 'Bounding Box',
      geojson: 'GeoJSON',
      tile: 'Tile',
      coords: 'Coordinates',
      place: 'My place',
      'overpass-nearby': 'Nearby',
      'overpass-surrounding': 'Containing features',
      'nominatim-forward': 'Forward geocoding',
      'nominatim-reverse': 'Reverse geocoding',
      osm: 'OpenStreetMap',
      'wms:': 'WMS',
    },
    osmElementTypes: {
      node: 'Node',
      way: 'Way',
      relation: 'Relation',
    },
    commands: {
      caption: 'Functions',
      keywords: {
        'tool-route-planner':
          'navigation, directions, itinerary, trip, plan a route',
        'tool-draw-points': 'drawing, marker, pin, annotate, note',
        'tool-draw-lines': 'drawing, measure distance, length, ruler, path',
        'tool-draw-polygons': 'drawing, measure area, region',
        'tool-import-file':
          'tracks, gpx, kml, kmz, tcx, geojson, import, upload, open',
        'tool-map-details': 'identify, inspect, what is here, wms',
        'tool-changesets': 'osm edits, editors, contributions, mappers',
        'tool-tracking': 'share position, watch device, real time, locator',
        'tool-toposcope': 'peaks, summits, horizon, view board',
        'tool-panorama': '360, terrain view, peaks, horizon',
        'tool-gps-recorder': 'record track, logger, recording',
        'modal-account':
          'profile, my account, settings, log out, app token, api key',
        'modal-login': 'sign in, account',
        'modal-my-maps': 'saved maps, save map, share map',
        'modal-map-features-export':
          'export, gpx, geojson, download data, save features',
        'modal-map-to-document-export':
          'export, print, pdf, png, jpeg, webp, svg, image, poster',
        'modal-terrain-model':
          '3d print, stl, printer, relief, terrain, elevation, mountains',
        'modal-offline-map-export':
          'export, offline, download tiles, mbtiles, sd card',
        'modal-embed': 'iframe, website, html code',
        'modal-support-us': 'donate, contribute, sponsor, money',
        'modal-legend': 'symbols, map key',
        'modal-manual': 'help, guide, documentation, how to, tutorial',
        'manual-getting-started': 'basics, introduction, first steps, help',
        'manual-shortcuts': 'keyboard, keys, hotkeys, chords',
        'manual-search':
          'help, find, lookup, geocoding, coordinates, address, place, keep on the map',
        'manual-osm-notes':
          'help, report, bug, error, mistake, openstreetmap, josm, id',
        'manual-events':
          'help, trip, hike, outing, club, calendar, interested, going, organizer',
        'manual-terrain-model':
          'help, 3d print, printing, printer, stl, 3mf, relief, bambu',
        'manual-route-planner':
          'help, navigation, directions, waypoints, plan a route, how to',
        'manual-maps':
          'help, layers, base map, overlay, map manager, library, install, preset, legend, opacity',
        'manual-custom-maps':
          'help, own map, wms, tms, tiles url, add map source',
        'manual-shading':
          'help, hillshade, relief, terrain, sky view, openness, lidar, dem',
        'manual-weather-radar':
          'help, rain, precipitation, weather, forecast, storm, animation',
        'manual-weather-forecast':
          'help, meteo, temperature, snow, wind, gusts, clouds, thunderstorm, hourly',
        'manual-panorama': 'help, 360, view, peaks, horizon, terrain render',
        'manual-viewshed':
          'help, visibility, line of sight, what can be seen, view from',
        'manual-toposcope':
          'help, direction dial, peaks, summits, orientation table, print',
        'manual-map-export':
          'help, print, pdf, png, svg, jpeg, webp, image, poster, export map',
        'manual-objects':
          'help, poi, points of interest, places, categories, amenities, osm',
        'manual-map-details':
          'help, identify, what is here, features, osm element, history, wms',
        'manual-changesets':
          'help, osm edits, changesets, mappers, contributions, recent changes',
        'manual-my-maps':
          'help, saved maps, save map, share map, account, unsaved',
        'manual-account':
          'help, login, sign in, log out, profile, app token, api key, delete account',
        'manual-gps-recorder':
          'help, record track, recording, logger, android, background',
        'manual-ai':
          'help, ai, llm, chatgpt, claude, gemini, assistant, agent, webmcp, llms.txt',
        'manual-drawing': 'help, measure, distance, area, line, polygon, point',
        'manual-tracks':
          'help, gpx, kml, track, import, elevation profile, colorize, export',
        'manual-photos': 'help, gallery, upload, pictures, how to',
        'manual-tracking':
          'help, live tracking, share position, device setup, locus, osmand',
        'manual-offline': 'help, download maps, no connection, cache, offline',
        'manual-devices':
          'help, garmin, locus, oruxmaps, geocaching, embed, open in app',
        'manual-embed':
          'help, embed, iframe, web page, website, api, javascript, developer',
        'manual-links':
          'help, link, url, address, parameters, deep link, share, hash',
        'manual-premium':
          'help, subscription, price, payment, credits, buy, ads, cancel, refund',
        'manual-about':
          'openstreetmap, osm, association, community, contribute, mapping, license, licence, attribution, copyright, commercial use',
        'modal-about': 'contact, e-mail, mobile app',
        'modal-feedback':
          'report, bug, error, problem, issue, screenshot, wrong map, missing, idea, suggestion, improvement, feature request, wish, translation, contact',
        'modal-map-manager':
          'installed maps, available maps, map library, catalog, catalogue, install, uninstall, add maps, more maps, layers configuration, layers, manage maps, toolbar, menu, opacity, shortcut, custom maps, own map, wms, tms, add map source',
        'modal-offline-maps': 'downloaded maps, storage',
        'modal-browse-cache': 'cached tiles, storage',
        'modal-map-preferences':
          'settings, options, overlay opacity, label language, names in another language, transliteration',
        'modal-elevation-settings': 'altitude, profile, chart settings',
        'clear-map-features': 'remove all, erase, reset map',
        'weather-forecast':
          'meteo, temperature, rain, snow, wind, storm, outlook',
        'view-north':
          'compass, rotate, turn, bearing, north up, reset rotation',
        'view-flat': 'tilt, pitch, 2d, top down, untilt, reset tilt',
        'view-tilt':
          'tilt, pitch, perspective, relief, terrain, mountains, elevation, exaggeration, 3d model',
        'view-globe': 'earth, sphere, world, projection, flat map',
        'layer-X': 'hiking, cycling, skiing, riding, freemap',
        'layer-XK': 'hiking trails, markers, kst',
        'layer-O': 'osm, mapnik, standard',
        'layer-S': 'satellite, orthophoto, imagery',
        'layer-J1': 'satellite, orthophoto, imagery',
        'layer-J2': 'satellite, orthophoto, imagery',
        'layer-J3': 'satellite, orthophoto, imagery',
        'layer-d': 'transit, buses, trains, timetables',
        'layer-I': 'pictures, gallery, photographs',
        'layer-A': 'trips, outings, meetups, calendar',
        'layer-w': 'wiki, articles',
        'layer-n': 'openstreetmap, bugs, errors, issues, reports, mapping',
        'layer-R': 'weather, rain, precipitation, storm, forecast',
        'layer-v': 'visibility, line of sight, seen from, panorama, terrain',
        'layer-7': 'hillshade, relief, terrain, elevation, lidar',
        'layer-h':
          'hillshade, relief, terrain, elevation, slope, aspect, custom shading',
        'layer-c': 'color, blank, background, plain, tint, fill',
        'layer-l1': 'forest roads, nlc',
        'layer-l2': 'forest roads, nlc',
        'layer-FL': 'vector, openmaptiles, streets',
        'layer-FP': 'vector, openmaptiles, light, grey, basemap',
        'layer-FD': 'vector, openmaptiles, dark, night, black',
        'layer-UC': 'vector, shortbread, streets',
        'layer-UG': 'vector, shortbread, grey, light, basemap',
        'layer-UD': 'vector, shortbread, dark, night',
        'layer-VO': 'vector',
        'layer-VS': 'vector',
        'layer-VD': 'vector',
        'layer-VT': 'vector',
        'layer-WDZ': 'trees, forest, species',
        'layer-WLT': 'forest, woods',
        'layer-WGE': 'geology, rocks',
        'layer-WKA': 'parcels, land registry',
        'layer-wka': 'parcels, land registry',
        'layer-xs': 'sac scale, grade, alpine, scrambling, overlay',
        'layer-xq': 'surface, road condition, rough, bumpy, potholes, overlay',
        'layer-xm': 'mountain bike, singletrack, enduro, downhill, overlay',
        'layer-xh': 'routes, waymarks, guideposts, signposts, overlay',
        'layer-xb': 'cycling, bike, mtb, routes, overlay',
        'layer-xl': 'skiing, cross-country, routes, overlay',
        'layer-xr': 'riding, equestrian, bridleway, routes, overlay',
        'layer-xa': 'hybrid, aerial, satellite, orthophoto, labels, overlay',
        'layer-xc': 'contours, isolines, elevation, altitude, relief, overlay',
        'layer-WHC': 'water chemistry, hydrology',
      },
    },
  },

  mapLayers: {
    showMore: 'Show more maps',
    showAll: 'Show all maps',
    filterMaps: 'Filter maps',
    noMapsFound: 'No maps found',
    settings: 'Manage maps',
    layers: 'Maps',
    switch: 'Maps',
    photoFilterWarning: 'Photo filtering is active',
    eventFilterWarning: 'Event filtering is active',
    interactiveLayerWarning: 'Data layer is hidden',
    hiddenLayersWarning: 'Some layers are hidden',
    minZoomWarning: (minZoom) => `Accessible from zoom ${minZoom}`,
    outsideViewWarning: 'The current view is outside this map',
    offlineWarning: 'This map is not saved for offline use',
    letters: {
      S: 'Aerial',
      J1: 'Aerial (2017-2019)',
      J2: 'Aerial (2020-2022)',
      J3: 'Aerial (2022-2023)',
      O: 'OpenStreetMap',
      d: 'Public transport (ÖPNV)',
      X: outdoorMap,
      XK: 'KST Hiking Trails',
      I: 'Photos',
      A: 'Events',
      l1: 'Forest tracks NLC (2017)',
      l2: 'Forest tracks NLC',
      w: 'Wikipedia',
      n: 'OSM notes',
      R: 'Weather radar',
      v: 'Viewshed',
      M: 'Wikimedia Commons photos',
      '7': 'Detailed terrain shading',
      FL: 'OpenFreeMap Liberty',
      FP: 'OpenFreeMap Positron',
      FD: 'OpenFreeMap Dark',
      UC: 'VersaTiles Colorful',
      UG: 'VersaTiles Gray',
      UD: 'VersaTiles Dark',
      VO: 'OpenStreetMap Vector',
      VS: 'Streets Vector',
      VD: 'Dataviz Vector',
      VT: 'Outdoor Vector',
      h: 'Parametric terrain shading',
      c: 'Solid colour',
      WDZ: 'Tree Composition',
      WLT: 'Forest Types',
      WGE: 'Geological',
      WKA: 'Cadastre',
      wka: 'Cadastre',
      WHC: 'Hydrochemic',
      xs: 'Hiking difficulty',
      xq: 'Road smoothness',
      xm: 'MTB difficulty',
      xh: 'Hiking trails',
      xb: 'Bicycle trails',
      xl: 'Ski trails',
      xr: 'Horse trails',
      xa: 'Outdoor map without base',
      xc: 'Contour lines',
    },
    customBase: 'Custom map',
    terrainModels: 'terrain models',
    type: {
      map: 'map',
      data: 'data',
      photos: 'pictures',
      routing: 'routing',
    },
    attr: {
      osmData: '©\xa0OpenStreetMap contributors',
      fixTheMap: 'report a map error',
      maptiler: (
        <MaptilerAttribution
          tilesFrom="Vector tiles from"
          hostedBy="hosted by"
        />
      ),
      photosCc: 'various Creative Commons licenses',
    },
    mapManager: 'Map manager',
    installedMaps: 'Installed maps',
    availableMaps: 'Available maps',
    allMatchesInManager: 'All matches in the map manager',
    newCustomMap: 'New custom map',
    activate: 'Activate',
    layersPanel: 'Map layers',
    base: 'Base layers',
    overlay: 'Overlay layers',
    technology: 'Type',
    technologies: {
      tile: 'Image tiles (TMS, XYZ)',
      maplibre: 'Vector (MapLibre)',
      wms: 'WMS',
      parametricShading: 'Parametric shading',
      color: 'Color',
    },
    url: 'URL',
    minZoom: 'Min Zoom',
    maxNativeZoom: 'Max Native Zoom',
    extraScales: 'Extra resolutions',
    scaleWithDpi: 'Scale with DPI',
    tiled: 'Load in tiles',
    tiledHelp:
      'A WMS is asked for a single image of the whole view by default: one request instead of dozens, and labels placed without being cut at tile edges. Switch to tiles for a server that limits the image size or that caches tiles, at the cost of a burst of requests per view.',
    layer: {
      layer: 'Layer',
      base: 'Base',
      overlay: 'Overlay',
    },
    preferences: 'Map preferences',
    brightness: 'Map brightness',
    showFeatures: 'Show data layer',
    maxZoom: 'Max zoom',
    zoomSnap: 'Zoom step',
    zoomSnapFree: 'Free',
    prefSections: {
      controls: 'Controls',
      display: 'Display',
      labels: 'Vector map labels',
      location: 'Location',
    },
    dragRotation: 'Turning with the right mouse button',
    dragRotationHints: {
      linear: 'Dragging right turns the view right, wherever the pointer is.',
      circular:
        'The map follows the pointer around the center of the screen, so above the center it turns the other way.',
      pointer:
        'Dragging right turns the view right, and the place where the drag started stays put.',
    },
    dragRotations: {
      linear: 'Evenly',
      circular: 'Like a wheel',
      pointer: 'Around the pointer',
    },
    zoomSnapHelp:
      'The smallest zoom change scroll-wheel and box zoom can stop on: 1 keeps whole levels, Free stops anywhere. A pinch on a touch screen stops where the fingers leave it. + and – always go to the next whole level.',
    zoomSnapWhen: 'Only for raster maps; vector maps and 3D zoom freely.',
    pixelExact: 'Pixel-exact tiles',
    pixelExactHelp:
      'Puts each tile pixel on exactly one screen pixel, so tiles stay sharp on a display with a fractional pixel ratio such as 1.25 or 1.75. The map then looks slightly larger or smaller. It is exact on the zoom levels the zoom step lands on.',
    terrain3dModel: '3D model',
    terrain3dModelNone: 'None',
    terrain3dModelNoneHint: 'No relief: the tilted map stays flat.',
    terrain3dModelTerrain: 'Terrain',
    terrain3dModelTerrainHint: 'The bare ground, everywhere.',
    terrain3dModelSurface: 'Surface',
    terrain3dModelSurfaceHint:
      'The surface with forest and buildings in Slovakia, the bare ground elsewhere.',
    terrain3dExaggeration: 'Height exaggeration',
    globe: 'Globe',
    featureScale: 'Feature size',
    featureScaleHelp:
      'Enlarges rendered labels and lines. Raster maps may get less sharp. Has no effect on satellite, shading, or WMS layers. With pixel-exact tiles on, raster maps take only some of the sizes.',
    featureScaleVector: 'Vector maps:',
    featureScaleRaster: 'Raster maps:',
    background: 'Map background',
    backgroundHelp:
      'Shows wherever no layer draws: with no base map on, beside a base map that covers only part of the world or is transparent, and where tiles are still loading.',
    backgroundCheckerboard: 'Checkerboard',
    labels: {
      language: 'Language',
      languageHelp:
        'Names will be shown in the chosen language if they are defined in it in OpenStreetMap.',
      app: 'Language of the app',
      local: 'Local names',
      latin: 'Latin script instead of other scripts',
      latinHelp: (
        <>
          Show names in Latin script if they are defined in OpenStreetMap, the
          name in the chosen language is missing and the local name is in a
          script the chosen language does not use. For example: <i>Agrinio</i>{' '}
          instead of <i>Αγρίνιο</i>
        </>
      ),
      both: 'Local names too',
      bothHelp: (
        <>
          Show the local name too if it differs. For example:{' '}
          <i>Vienna, Wien</i>
        </>
      ),
    },
    lookupStyle: 'Lookup style',
    resetApp: 'Reset application',
    resetAppConfirm:
      'Reset all application settings to their defaults and reload the page? You will be signed out.',
    loadWmsLayers: 'Load layers',
    serverNotResponding: ({ name }) => (
      <>
        No answer from the server of the map <b>{name}</b>.
      </>
    ),
    noWebGl:
      'The map can’t be displayed because WebGL2 is not available in this browser. Turn on graphics (hardware) acceleration in the browser’s settings, or update the browser, then reload the page.',
    offlineMaps: 'Offline maps',
    browseCache: 'Caching while browsing',
    legacy: 'legacy',
    legacyMapWarning: ({ from, to }) => (
      <>
        Displayed map <b>{messages.mapLayers.letters[from]}</b> is a legacy one.
        Switch to modern <b>{messages.mapLayers.letters[to]}</b>?
      </>
    ),
  },

  elevationChart: {
    distance: 'Distance [km]',
    ele: `Elevation [${masl}]`,
    fetchError: ({ err }) =>
      addError(messages, 'Error fetching elevation profile data', err),
    settings: 'Elevation preferences',
    settingsHelp:
      'The first two correct a terrain model, so they apply wherever elevation is read from one: planned routes, drawn lines and measurements, and imported tracks whose elevation you replaced from the server. Recorded altitude — live tracking, or a track you kept as recorded — is left untouched. Exported files always keep their own elevation.',
    windowOff: 'off',
    windowWholeLine: 'whole line',
    despike: 'Remove spikes',
    despikeHelp:
      'Where a way is drawn a few metres off the road it describes, the terrain model answers with the bank or rock face beside it. Spikes narrower than half of this are dropped and the profile is lightly rounded; anything wider is kept, being real terrain. Zero switches it off.',
    ditchFill: 'Fill terrain-model ditches',
    ditchFillHelp:
      'The detailed national terrain models, available in some countries, are usually adjusted for hydrology: they dig a ditch through the road at every culvert. Dips narrower than this are filled; wider ones are kept, being real terrain. Zero switches it off, and it changes nothing where the global model is used.',
    gradeWindow: 'Steepness window',
    gradeWindowHelp:
      'Pointing at the elevation profile marks the spot on the map and reports how steep it is there. The steepness is averaged over a stretch this long around that point, so that a couple of metres of GPS noise don’t read as a wall. Zero measures it across just the segment that point stands on; the far end of the scale measures across the whole line at once, reporting its rise over its whole length — on a straight measuring line, the angle one end is seen at from the other.',
  },

  errorCatcher: {
    html: getErrorMarkup,
    reload: 'Reload page',
    loadInitialPage: 'Load initial page',
    resetLocalData: 'Clear local data and load initial page',
  },

  mapCtxMenu: {
    centerMap: 'Center a map here',
    measurePosition: 'Find coordinates and elevation',
    addPoint: 'Add here a point',
    startLine: 'Start here drawing a line or measurement',
    startArea: 'Start here drawing a polygon or measuring an area',
    queryFeatures: 'Query nearby features',
    showPhotos: 'Show nearby photos',
    weatherForecast: 'Weather forecast',
    thisPlace: 'This place',
    about: {
      drawnLine: 'Drawn line',
      drawnPolygon: 'Drawn polygon',
      selectedLine: 'Selected line',
      line: 'This line',
      polygon: 'This polygon',
      hole: 'This hole',
      point: 'This point',
      route: 'This route',
      result: 'This result',
      object: 'This object',
      device: 'This device',
    },
    removeFromMap: 'Remove from map',
  },

  errorStatus: {
    100: 'Continue',
    101: 'Switching Protocols',
    102: 'Processing',
    103: 'Early Hints',
    200: 'OK',
    201: 'Created',
    202: 'Accepted',
    203: 'Non-Authoritative Information',
    204: 'No Content',
    205: 'Reset Content',
    206: 'Partial Content',
    207: 'Multi-Status',
    208: 'Already Reported',
    226: 'IM Used',
    300: 'Multiple Choices',
    301: 'Moved Permanently',
    302: 'Found',
    303: 'See Other',
    304: 'Not Modified',
    305: 'Use Proxy',
    306: 'Switch Proxy',
    307: 'Temporary Redirect',
    308: 'Permanent Redirect',
    400: 'Bad Request',
    401: 'Unauthorized',
    402: 'Payment Required',
    403: 'Forbidden',
    404: 'Not Found',
    405: 'Method Not Allowed',
    406: 'Not Acceptable',
    407: 'Proxy Authentication Required',
    408: 'Request Timeout',
    409: 'Conflict',
    410: 'Gone',
    411: 'Length Required',
    412: 'Precondition Failed',
    413: 'Payload Too Large',
    414: 'URI Too Long',
    415: 'Unsupported Media Type',
    416: 'Range Not Satisfiable',
    417: 'Expectation Failed',
    418: "I'm a teapot",
    421: 'Misdirected Request',
    422: 'Unprocessable Entity',
    423: 'Locked',
    424: 'Failed Dependency',
    425: 'Too Early',
    426: 'Upgrade Required',
    428: 'Precondition Required',
    429: 'Too Many Requests',
    431: 'Request Header Fields Too Large',
    451: 'Unavailable For Legal Reasons',
    500: 'Internal Server Error',
    501: 'Not Implemented',
    502: 'Bad Gateway',
    503: 'Service Unavailable',
    504: 'Gateway Timeout',
    505: 'HTTP Version Not Supported',
    506: 'Variant Also Negotiates',
    507: 'Insufficient Storage',
    508: 'Loop Detected',
    510: 'Not Extended',
    511: 'Network Authentication Required',
  },
};

export default messages;
