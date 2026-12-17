import { MaptilerAttribution } from '@app/components/MaptilerAttribution.js';
import { CookiesConsentText } from '@features/auth/components/CookiesConsentText.js';
import { CookieConsent } from '@features/cookieConsent/components/CookieConsent.js';
import { Attribution } from '@shared/components/Attribution.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import shared from './de-shared.js';
import { addError, type Messages } from './messagesInterface.js';

const masl = 'm\xa0ü.\xa0M.';

const getErrorMarkup = (ticketId?: string) => `<h1>Anwendungsfehler</h1>
<p>
  ${
    ticketId
      ? `Der Fehler wurde uns automatisch unter der ID <b>${ticketId}</b> gemeldet.`
      : ''
  }
  Sie können den Fehler ${
    ticketId ? 'auch ' : ''
  }auf <a href="https://github.com/FreemapSlovakia/freemap-v3-react/issues/new" target="_blank" rel="noopener noreferrer">GitHub</a> melden
  oder uns Details per E-Mail an <a href="mailto:freemap@freemap.sk?subject=Fehlermeldung%20auf%20www.freemap.sk">freemap@freemap.sk</a> senden.
</p>
<p>
  Vielen Dank.
</p>`;

const outdoorMap = 'Outdoor';

const messages: DeepPartialWithRequiredObjects<Messages> = {
  general: {
    cancelAutoClose: 'Automatisches Schließen abbrechen',
    iso: 'de_DE',
    elevationProfile: 'Höhenprofil',
    save: 'Speichern',
    cancel: 'Abbrechen',
    modify: 'Bearbeiten',
    delete: 'Löschen',
    remove: 'Entfernen',
    close: 'Schließen',
    collapse: 'Einklappen',
    expand: 'Ausklappen',
    showMore: 'Mehr anzeigen',
    apply: 'Anwenden',
    exitFullscreen: 'Vollbildmodus beenden',
    fullscreen: 'Vollbild',
    yes: 'Ja',
    no: 'Nein',
    masl,
    viewpoint: 'Standpunkt',
    eyeHeight: 'Augenhöhe',
    eyeHeightHint:
      'Wie hoch über dem Boden Sie stehen — ein Turm oder eine Drohne, nicht die Höhe über dem Meer.',
    maxVisibleDistance: 'Max. Sichtweite',
    info: 'Informationen',
    terrain: {
      bareEarth:
        'Das Geländemodell ist blanke Erde: Wälder und Gebäude fehlen darin, Gelände, das ein Wald verdecken würde, gilt also als frei. Das ist mit Abstand die größte Fehlerquelle.',
      coverage:
        'Die Genauigkeit hängt vom Land ab. Wo ein nationales Laserscan-Modell vorliegt, ist der Nahbereich scharf; sonst antwortet ein globales 30-m-Modell.',
    },
    copyCode: 'Code kopieren',
    markdown: {
      write: 'Schreiben',
      preview: 'Vorschau',
      hint: () => (
        <>
          Der Text kann mit{' '}
          <a
            href="https://commonmark.org/help/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Markdown
          </a>{' '}
          formatiert werden.
        </>
      ),
    },
    loading: 'Lade…',
    placeAway: ({ name, distance }) => `${name}, ${distance} entfernt`,
    ok: 'OK',
    preventShowingAgain: 'Nicht erneut anzeigen',
    closeWithoutSaving: 'Fenster mit ungespeicherten Änderungen schließen?',
    resetToDefaults: 'Auf Standard zurücksetzen',
    back: 'Zurück',
    valueRange: ({ min, max }) => (
      <>
        Geben Sie einen Wert zwischen {min} und {max} ein.
      </>
    ),
    valueAbove: ({ min }) => <>Geben Sie einen Wert größer als {min} ein.</>,
    invalidUrl:
      'Geben Sie eine URL ein, die mit http:// oder https:// beginnt.',
    internalError: ({ ticketId }) => (
      <span dangerouslySetInnerHTML={{ __html: getErrorMarkup(ticketId) }} />
    ),
    processorError: ({ err }) => addError(messages, 'Anwendungsfehler', err),
    seconds: 'Sekunden',
    minutes: 'Minuten',
    meters: 'Meter',
    createdAt: 'Erstellt am',
    modifiedAt: 'Geändert am',
    actions: 'Aktionen',
    add: 'Neu hinzufügen',
    clear: 'Löschen',
    convertToDrawing: 'In Zeichnung umwandeln',
    toggleObjectType: 'Klicken, um Objekte dieses Typs ein- oder auszublenden',
    copyToDrawing: 'In die Zeichnung kopieren',
    copyTo: ({ tool }) => <>Nach {tool} kopieren</>,
    convertAllToDrawing: 'Alles in Zeichnung umwandeln',
    openIn: ({ what }) => <>In {what} öffnen</>,
    panoramaFromHere: 'Panorama von hier',
    viewshedFromHere: 'Sichtbarkeit von hier',
    toposcopeFromHere: 'Panoramatafel von hier',
    lookAtInPanorama: 'Das im Panorama anschauen',
    locationActions: 'Aktionen für diesen Ort',
    convert: {
      geometry: 'Geometrie',
      pointOnly: 'Nur Punkt',
      fullGeometry: 'Eigene Geometrie',
      label: 'Beschriftung',
      labelHint:
        'Schreiben Sie {p:name}, um eine Eigenschaft namens name zu zeichnen.',
      labelMode: 'Beschriftung speichern als',
      preview: 'Vorschau',
      labelTemplate: 'Vorlage',
      labelResolved: 'Fester Text',
      properties: 'Zu übernehmende Eigenschaften',
      noProperties: 'Nichts zu übernehmen.',
      labelKeysKept:
        'Eine von der Beschriftung genutzte Eigenschaft wird immer übernommen.',
    },
    simplify: {
      title: 'Vereinfachen',
      deviation: 'Maximale Abweichung',
      none: 'keine',
      vertices: ({ from, to }) => (
        <>
          Punkte: {from} → {to}
        </>
      ),
    },
    copyUrl: 'URL kopieren',
    copyPageUrl: 'Seiten-URL kopieren',
    savingError: ({ err }) => addError(messages, 'Fehler beim Speichern', err),
    loadError: ({ err }) => addError(messages, 'Fehler beim Laden', err),
    deleteError: ({ err }) => addError(messages, 'Fehler beim Löschen', err),
    operationError: ({ err }) =>
      addError(messages, 'Fehler bei der Ausführung', err),
    deleted: 'Gelöscht.',
    saved: 'Gespeichert.',
    visual: 'Anzeige',
    drawingTool: 'Zeichenwerkzeug',
    noDrawingTool: 'Auswahl',
    copyOk: 'In Zwischenablage kopiert.',
    inAppBrowser:
      'Diese Seite ist im integrierten Browser einer anderen App geöffnet, ohne Ihre Freemap-Anmeldung und -Einstellungen. Öffnen Sie sie außerhalb, oder kopieren Sie den Link und fügen Sie ihn in das Suchfeld Ihrer installierten Freemap ein.',
    openInApp: 'In App öffnen',
    openInSafari: 'In Safari öffnen',
    copyLink: 'Link kopieren',
    noCookies: () => (
      <>
        Diese Funktion erfordert die{' '}
        <CookiesConsentText>Zustimmung zu Cookies</CookiesConsentText>.
      </>
    ),
    name: 'Name',
    icon: 'Symbol',
    iconChoose: 'Symbol auswählen…',
    iconNone: 'Kein Symbol',
    iconSearch: 'Symbole suchen',
    load: 'Laden',
    unknown: 'Unbekannt',
    enablePopup:
      'Bitte aktivieren Sie Pop-up-Fenster für diese Seite in Ihrem Browser.',
    broadcastChannelUnsupported:
      'Diese Aktion wird von Ihrem Browser nicht unterstützt (BroadcastChannel ist nicht verfügbar, z. B. im privaten Modus oder in einem In-App-Browser). Bitte verwenden Sie ein normales Fenster in einem modernen Browser.',
    componentLoadingError:
      'Fehler beim Laden der Komponente. Bitte überprüfen Sie Ihre Internetverbindung.',
    offline: 'Sie sind nicht mit dem Internet verbunden.',
    offlineUnavailable: 'Ohne Internetverbindung nicht verfügbar.',
    offlineToolUnavailable:
      'Dieses Werkzeug kann ohne Internetverbindung nichts laden.',
    offlineNotice:
      'Sie sind nicht mit dem Internet verbunden, daher kann hier nichts geladen oder gesendet werden.',
    connectionError: 'Fehler beim Verbinden mit dem Server.',
    experimentalFunction: 'Experimentelle Funktion',
    attribution: () => (
      <Attribution unknown="Kartenlizenz ist nicht angegeben" />
    ),
    unauthenticatedError:
      'Bitte melden Sie sich an, um auf diese Funktion zuzugreifen.',
    confirmation: 'Bestätigung',
    export: 'Exportieren',
    success: 'Fertig!',
    expiration: 'Ablaufdatum',
    privacyPolicy: 'Datenschutzrichtlinie',
    termsOfService: 'Nutzungsbedingungen',
    refundPolicy: 'Rückerstattungsrichtlinie',
    infoAndLegal: 'Karteninformationen und Rechtliches',
    newOptionText: '%value% hinzufügen',
    noOptionsText: 'Nichts gefunden für %value%',
    deleteButtonText: '%value% aus der Liste entfernen',
    accept: 'Akzeptieren',
    externalService: 'Fremder Dienst mit Nutzungsbeschränkungen',
  },

  generic: {
    color: 'Farbe',
    size: 'Größe',
    weight: 'Stärke',
    width: 'Breite',
  },

  theme: {
    light: 'Heller Modus',
    dark: 'Dunkler Modus',
    auto: 'Automatischer Modus',
  },

  cardinals: {
    n: 'N',
    ne: 'NO',
    e: 'O',
    se: 'SO',
    s: 'S',
    sw: 'SW',
    w: 'W',
    nw: 'NW',
  },

  mailWatch: {
    unwatch: 'E-Mail-Benachrichtigungen sind an — ausschalten',
    watch: 'E-Mail-Benachrichtigungen sind aus — einschalten',
    disabled: 'Diese E-Mails sind in Ihren Kontoeinstellungen ausgeschaltet',
    noEmail: 'Ihr Konto hat keine bestätigte E-Mail-Adresse',
    title: 'E-Mail-Benachrichtigungen',
    stopped: ({ kind, title }) =>
      `Sie erhalten keine E-Mails mehr zu ${{ event: 'der Veranstaltung', picture: 'dem Foto' }[kind]}${title ? ` „${title}“` : ''}.`,
    resumed: ({ kind, title }) =>
      `Sie erhalten wieder E-Mails zu ${{ event: 'der Veranstaltung', picture: 'dem Foto' }[kind]}${title ? ` „${title}“` : ''}.`,
    filterStopped: ({ title }) =>
      `Sie erhalten keine E-Mails mehr über neue Veranstaltungen zum gespeicherten Filter „${title}“.`,
    filterResumed: ({ title }) =>
      `Sie erhalten wieder E-Mails über neue Veranstaltungen zum gespeicherten Filter „${title}“.`,
    filterGone:
      'Diesen gespeicherten Filter gibt es nicht mehr, daher kommen dazu keine E-Mails mehr.',
    undo: 'Rückgängig',
    stop: 'E-Mails abbestellen',
    openEvent: 'Veranstaltung öffnen',
    openPhoto: 'Foto öffnen',
    settings: 'E-Mail-Einstellungen',
    invalid: 'Dieser Link ist ungültig.',
    gone: (kind) =>
      `${{ event: 'Diese Veranstaltung', picture: 'Dieses Foto' }[kind]} gibt es nicht mehr, daher kommen dazu keine E-Mails mehr.`,
  },

  comments: {
    none: 'Keine Kommentare',
    login: 'Melden Sie sich an, um an der Diskussion teilzunehmen.',
    placeholder: 'Neuer Kommentar',
    add: 'Hinzufügen',
    edited: 'bearbeitet',
    deleted: 'Kommentar gelöscht',
    removedByOwner: {
      event: 'Vom Veranstalter entfernt',
      picture: 'Vom Autor des Fotos entfernt',
    },
    removedByModerator: 'Von der Moderation entfernt',
    deleteTitle: 'Kommentar löschen',
    deleteMessage:
      'Diesen Kommentar löschen? Sein Text kann nicht wiederhergestellt werden.',
  },

  selections: {
    drawPoints: 'Punkt',
    drawLines: 'Linie',
    drawPolygons: 'Polygon',
    drawPolygonHole: 'Loch im Polygon',
    tracking: 'Verfolgung',
    linePoint: 'Linienpunkt',
    polygonPoint: 'Polygonpunkt',
    objects: 'Objekt (POI)',
    event: 'Veranstaltung',
  },

  tools: {
    none: 'Werkzeug schließen',
    routePlanner: 'Routenplaner',
    objects: 'Objekte (POIs)',
    photos: 'Fotos',
    drawPoints: 'Punkte zeichnen',
    drawLines: 'Linien zeichnen',
    drawPolygons: 'Polygone zeichnen',
    dataViewer: 'Tracks und Daten',
    changesets: 'Kartenänderungen',
    mapDetails: 'Kartendetails',
    tracking: 'Live-Tracking',
    myMaps: 'Meine Karten',
    myMap: 'Meine Karte',
    gpsRecorder: 'GPS-Recorder',
    toposcope: 'Panoramatafel',
    panorama: 'Panorama',
  },

  mainMenu: {
    title: 'Hauptmenü',
    logOut: 'Abmelden',
    logIn: 'Anmelden',
    account: 'Konto',
    mapFeaturesExport: 'Export der Kartendaten',
    gpsDevicesMapExports: 'Karten für GPS-Geräte',
    embedMap: 'Karte einbetten',
    offlineMapExport: 'Export von Offline-Karten',
    supportUs: 'Freemap unterstützen',
    help: ' Info & Hilfe',
    back: 'Zurück',
    mapLegend: 'Kartenlegende',
    contacts: 'Kontakt',
    facebook: 'Freemap auf Facebook',
    twitter: 'Freemap auf Twitter',
    youtube: 'Freemap auf YouTube',
    github: 'Freemap auf GitHub',
    mastodon: 'Freemap auf Mastodon',
    googlePlay: 'Freemap auf Google Play',
    appStore: 'Freemap im App Store',
    automaticLanguage: 'Automatisch',
    mapToDocumentExport: 'Export der Karte als Bild/Dokument',
    terrainModel: '3D-Geländemodell',
    osmWiki: 'OpenStreetMap-Dokumentation',
    wikiLink: 'https://wiki.openstreetmap.org/wiki/De:Main_Page',
    status: 'Dienststatus',
    language: 'Sprache',
    manual: 'Handbuch',
  },

  main: {
    infoBars: {},
    title: shared.title,
    description: shared.description,
    clearMap: 'Kartenelemente löschen',
    close: 'Schließen',
    closeTool: 'Werkzeug schließen',
    locateMe: 'Standort ermitteln',
    pickPlacePrompt: 'Klicken Sie auf die Karte, wo der Ort liegt',
    placeName: 'Name des Ortes',
    addPlace: 'Ort hinzufügen',
    locationError: 'Fehler beim Abrufen des Standorts.',
    locationNoSignal: 'Noch kein GPS-Signal.',
    headingSource: 'Richtungsanzeige',
    headingSources: {
      none: 'Ausgeblendet',
      gps: 'Bewegungsrichtung',
      compass: 'Gerätekompass',
    },
    headingSourceHelp:
      'Die Bewegungsrichtung stammt vom GPS und erscheint nur in Bewegung. Der Gerätekompass funktioniert auch im Stand, benötigt aber eine Berechtigung und kann ungenau sein.',
    bearingLine: 'Entfernung und Peilung',
    bearingLineHelp:
      'Zeichnet während der Ortung eine Linie zwischen Ihrer Position und einem Fadenkreuz in der Kartenmitte, beschriftet mit der Entfernung und der Peilung von Ihrer Position zum Fadenkreuz. Erscheint, sobald Sie die Karte von Ihrer Position wegschieben.',
    compassPermissionDenied: 'Zugriff auf den Kompass wurde verweigert.',
    compassUnavailable:
      'Keine Kompassdaten. Ihr Gerät hat möglicherweise keinen Kompass, oder der Zugriff darauf ist blockiert.',
    resetNorth: 'Nach Norden ausrichten',
    layFlat: 'Neigung aufheben',
    showIn3d: 'In 3D anzeigen',
    compassDrag: 'Ziehen, um die Karte zu drehen und zu neigen',
    zoomIn: 'Vergrößern',
    zoomOut: 'Verkleinern',
    devInfo: () => (
      <div>
        Dies ist eine Testversion von Freemap Slovakia. Für die
        Produktionsversion besuchen Sie bitte{' '}
        <a href="https://www.freemap.sk/">www.freemap.sk</a>.
      </div>
    ),
    copyright: 'Urheberrecht',
    cookieConsent: () => (
      <CookieConsent
        prompt="Einige Funktionen erfordern Cookies."
        local="Cookies für lokale Einstellungen und Anmeldung über soziale Netzwerke"
        analytics="Analytische Cookies"
      />
    ),
  },

  search: {
    showMore: 'Mehr anzeigen',
    recent: 'Letzte Suchen',
    places: 'Meine Orte',
    offlineHint:
      'Ohne Internetverbindung können nur Koordinaten, ein Begrenzungsrahmen, Kachelnummern (z/x/y) oder eingefügtes GeoJSON gefunden werden.',
    inProgress: 'Suche…',
    noResults: 'Keine Ergebnisse gefunden',
    prompt: 'Ort eingeben',
    routeFrom: 'Route von hier',
    routeTo: 'Route hierher',
    fetchingError: ({ err }) => addError(messages, 'Fehler bei der Suche', err),
    buttonTitle: 'Suchen',
    placeholder: 'Orte und Funktionen suchen',
    findPlace: 'Ort oder Adresse suchen',
    result: 'Fund',
    keepOnMap: 'Auf der Karte behalten',
    sources: {
      'nominatim-reverse': 'Reverse-Geokodierung',
      'overpass-nearby': 'Nahegelegene Objekte',
      'overpass-surrounding': 'Enthaltende Objekte',
      bbox: 'Begrenzungsrahmen',
      geojson: 'GeoJSON',
      tile: 'Kachel',
      coords: 'Koordinaten',
      place: 'Mein Ort',
      'nominatim-forward': 'Geokodierung',
      osm: 'OpenStreetMap',
      'wms:': 'WMS',
    },
    osmElementTypes: {
      node: 'Knoten',
      way: 'Weg',
      relation: 'Relation',
    },
    commands: {
      caption: 'Funktionen',
      keywords: {
        'tool-route-planner':
          'navigation, routenplaner, wegbeschreibung, tour, radtour',
        'tool-draw-points': 'zeichnen, markierung, stecknadel, notiz',
        'tool-draw-lines':
          'zeichnen, entfernung messen, länge, lineal, strecke',
        'tool-draw-polygons': 'zeichnen, fläche messen, gebiet',
        'tool-import-file':
          'gpx, kml, kmz, tcx, geojson, import, hochladen, datei öffnen',
        'tool-map-details': 'identifizieren, was ist hier, wms',
        'tool-changesets':
          'osm bearbeitungen, änderungssätze, mapper, beiträge',
        'tool-tracking': 'standort teilen, gerät verfolgen, live, tracking',
        'tool-toposcope': 'gipfel, berge, horizont, toposkop, toposcope',
        'tool-panorama': '360, aussicht, gipfel, horizont, gelände',
        'tool-gps-recorder': 'track aufzeichnen, logger, aufnahme',
        'modal-account': 'profil, mein konto, einstellungen, abmelden',
        'modal-login': 'anmelden, konto',
        'modal-my-maps': 'gespeicherte karten, karte speichern, karte teilen',
        'modal-map-features-export':
          'export, gpx, geojson, daten herunterladen, objekte speichern',
        'modal-map-to-document-export':
          'export, drucken, pdf, png, jpeg, webp, svg, bild, poster',
        'modal-terrain-model':
          '3d-druck, 3d druck, stl, drucker, relief, gelände, höhe, berge, modell',
        'modal-offline-map-export':
          'export, offline, kacheln herunterladen, mbtiles, sd-karte',
        'modal-embed': 'iframe, einbetten, webseite, html code',
        'modal-support-us': 'spenden, unterstützen, sponsor, geld',
        'modal-legend': 'zeichenerklärung, symbole, kartenlegende',
        'modal-manual': 'hilfe, anleitung, bedienungsanleitung, dokumentation',
        'modal-about':
          'kontakt, e-mail, feedback, melden, fehler, problem, bug, mobile app',
        'modal-map-manager':
          'installierte karten, verfügbare karten, kartenbibliothek, katalog, installieren, deinstallieren, karten hinzufügen, weitere karten, ebenenkonfiguration, ebenen, karten verwalten, symbolleiste, menü, deckkraft, tastenkürzel, benutzerdefinierte karten, eigene karte, wms, tms, kartenquelle hinzufügen',
        'modal-offline-maps': 'heruntergeladene karten, speicher',
        'modal-browse-cache': 'zwischenspeicher, cache, kacheln, speicher',
        'modal-map-preferences':
          'einstellungen, optionen, deckkraft der überlagerung, namen, fremdsprache, umschrift, transliteration',
        'modal-elevation-settings': 'höhenprofil, höhe, diagramm',
        'clear-map-features': 'alles entfernen, löschen, karte zurücksetzen',
        'weather-forecast':
          'prognose, meteo, temperatur, regen, schnee, wind, gewitter, forecast',
        'layer-X': 'wandern, radfahren, langlauf, reiten, freemap',
        'layer-XK': 'wanderwege, markierungen, kst',
        'layer-O': 'osm, mapnik, standard',
        'layer-S': 'satellit, orthofoto, luftbild',
        'layer-J1': 'satellit, orthofoto, luftbild',
        'layer-J2': 'satellit, orthofoto, luftbild',
        'layer-J3': 'satellit, orthofoto, luftbild',
        'layer-d': 'öpnv, nahverkehr, busse, züge, fahrpläne',
        'layer-I': 'bilder, galerie, fotos',
        'layer-A':
          'veranstaltungen, termine, ausflug, tour, treffen, kalender, events',
        'layer-w': 'wiki, artikel',
        'layer-n':
          'openstreetmap, notes, notizen, fehler, meldungen, kartierung',
        'layer-R': 'wetter, regen, niederschlag, gewitter, vorhersage',
        'layer-v':
          'sichtbarkeitsanalyse, sichtfeld, sichtlinie, aussicht, gelände',
        'layer-7': 'schummerung, relief, gelände, höhe, lidar',
        'layer-h':
          'schummerung, relief, gelände, höhe, hangneigung, exposition, inversion',
        'layer-c': 'farbe, leer, hintergrund, einfarbig, tönung, füllung',
        'layer-l1': 'waldwege, nlc',
        'layer-l2': 'waldwege, nlc',
        'layer-FL': 'vektor, openmaptiles, straßen',
        'layer-FP': 'vektor, openmaptiles, hell, grau, grundkarte',
        'layer-FD': 'vektor, openmaptiles, dunkel, nacht, schwarz',
        'layer-UC': 'vektor, shortbread, straßen',
        'layer-UG': 'vektor, shortbread, grau, hell, grundkarte',
        'layer-UD': 'vektor, shortbread, dunkel, nacht',
        'layer-VO': 'vektor',
        'layer-VS': 'vektor',
        'layer-VD': 'vektor',
        'layer-VT': 'vektor',
        'layer-WDZ': 'bäume, wald, baumarten',
        'layer-WLT': 'wald, waldtypen',
        'layer-WGE': 'geologie, gestein',
        'layer-WKA': 'parzellen, kataster, grundbuch',
        'layer-wka': 'parzellen, kataster, grundbuch',
        'layer-xs': 'sac, bergwandern, alpin, overlay',
        'layer-xq': 'smoothness, oberfläche, schlaglöcher, holprig, overlay',
        'layer-xm': 'mountainbike, singletrail, enduro, downhill, overlay',
        'layer-xh': 'wandern, routen, markierungen, wegweiser, overlay',
        'layer-xb': 'radfahren, fahrrad, mtb, routen, overlay',
        'layer-xl': 'ski, langlauf, loipe, routen, overlay',
        'layer-xr': 'reiten, pferd, routen, overlay',
        'layer-xa':
          'hybrid, satellit, luftbild, orthofoto, beschriftung, overlay',
        'layer-xc': 'höhenlinie, isohypsen, höhe, relief, contours, overlay',
        'layer-WHC': 'wasserchemie, hydrologie',
        'manual-getting-started':
          'grundlagen, einführung, erste schritte, hilfe, anleitung',
        'manual-shortcuts':
          'tastatur, tasten, tastenkürzel, tastenkombination, shortcuts',
        'manual-search':
          'hilfe, anleitung, suchen, finden, koordinaten, adresse, ort, auf der karte behalten',
        'manual-osm-notes':
          'hilfe, anleitung, hinweis, meldung, fehler, openstreetmap, josm, id',
        'manual-route-planner':
          'hilfe, anleitung, navigation, route, routenplanung, wegpunkte, zwischenziele',
        'manual-maps':
          'hilfe, anleitung, ebenen, layer, grundkarte, overlay, kartenverwaltung, bibliothek, installieren, voreinstellung, legende, deckkraft, transparenz',
        'manual-custom-maps':
          'hilfe, anleitung, eigene karte, wms, tms, kachel-url, karte hinzufügen',
        'manual-shading':
          'hilfe, anleitung, schummerung, relief, gelände, höhenmodell, lidar, dgm',
        'manual-weather-radar':
          'hilfe, anleitung, regen, niederschlag, wetter, vorhersage, gewitter, unwetter, animation',
        'manual-panorama':
          'hilfe, anleitung, 360, aussicht, gipfel, horizont, rundblick, geländeansicht',
        'manual-viewshed':
          'hilfe, anleitung, sichtbarkeit, sichtlinie, sichtfeld, aussicht, was ist von hier sichtbar',
        'manual-toposcope':
          'hilfe, anleitung, panoramatafel, orientierungstafel, gipfel, berge, toposkop, drucken',
        'manual-map-export':
          'hilfe, anleitung, drucken, pdf, png, svg, jpeg, webp, bild, poster, karte exportieren',
        'manual-objects':
          'hilfe, anleitung, poi, interessante orte, orte, kategorien, objekte, einrichtungen, osm',
        'manual-map-details':
          'hilfe, anleitung, was ist hier, details, elemente, osm-element, verlauf, wms',
        'manual-changesets':
          'hilfe, anleitung, osm-änderungen, änderungssätze, changesets, mapper, beiträge, letzte änderungen',
        'manual-my-maps':
          'hilfe, anleitung, gespeicherte karten, karte speichern, karte teilen, konto, nicht gespeichert',
        'manual-account':
          'hilfe, anleitung, anmelden, abmelden, login, profil, token, api-schlüssel, konto löschen',
        'manual-gps-recorder':
          'hilfe, anleitung, track aufzeichnen, aufzeichnung, logger, android, hintergrund',
        'manual-ai':
          'hilfe, anleitung, ki, künstliche intelligenz, ai, llm, chatgpt, claude, gemini, assistent, agent, webmcp, llms.txt',
        'manual-drawing':
          'hilfe, anleitung, messen, entfernung, distanz, fläche, linie, polygon, punkt',
        'manual-tracks':
          'hilfe, anleitung, gpx, kml, track, import, höhenprofil, einfärben, export',
        'manual-photos': 'hilfe, anleitung, fotos, bilder, galerie, hochladen',
        'manual-tracking':
          'hilfe, anleitung, live-tracking, standort teilen, position teilen, geräteeinrichtung, locus, osmand',
        'manual-offline':
          'hilfe, anleitung, karten herunterladen, ohne verbindung, offline, cache, zwischenspeicher',
        'manual-devices':
          'hilfe, anleitung, garmin, locus, oruxmaps, geocaching, einbetten, in app öffnen',
        'manual-premium':
          'hilfe, abo, abonnement, preis, zahlung, guthaben, credits, kaufen, werbung, kündigen, erstattung, premium',
        'manual-about':
          'openstreetmap, osm, verein, gemeinschaft, community, mitmachen, kartierung, lizenz, namensnennung, quellenangabe, copyright, kommerzielle nutzung',
        'manual-events':
          'hilfe, veranstaltung, event, ausflug, wanderung, tour, verein, kalender, interessiert, teilnahme, veranstalter',
        'manual-terrain-model':
          'hilfe, 3d-druck, drucken, drucker, stl, 3mf, relief, reliefmodell, bambu',
        'manual-weather-forecast':
          'hilfe, wetter, meteo, temperatur, schnee, wind, böen, bewölkung, gewitter, stündlich',
        'view-north':
          'kompass, drehen, drehung, ausrichtung, azimut, drehung aufheben, rotate',
        'view-flat': 'neigen, 2d, von oben, gerade, tilt',
        'view-3d':
          'neigung, perspektive, relief, gelände, berge, höhe, überhöhung, 3d-modell, tilt',
        'view-globe': 'erdkugel, globus, welt, projektion, flache karte, globe',
      },
    },
  },

  mapLayers: {
    lookupStyle: 'Stil des Fundes',
    resetApp: 'Anwendung zurücksetzen',
    resetAppConfirm:
      'Alle Anwendungseinstellungen auf die Standardwerte zurücksetzen und die Seite neu laden? Sie werden abgemeldet.',
    letters: {
      S: 'Luftbild',
      J1: 'Luftbild (2017-2019)',
      J2: 'Luftbild (2020-2022)',
      J3: 'Luftbild (2022-2023)',
      O: 'OpenStreetMap',
      d: 'Öffentlicher Verkehr (ÖPNV)',
      X: outdoorMap,
      XK: 'KST-Wanderwege',
      I: 'Fotos',
      l1: 'Forststraßen NLC (2017)',
      l2: 'Forststraßen NLC',
      w: 'Wikipedia',
      n: 'OSM-Hinweise',
      R: 'Wetterradar',
      v: 'Sichtbarkeit',
      '7': 'Detaillierte Geländeschattierung',
      VO: 'OpenStreetMap Vektor',
      VS: 'Straßen Vektor',
      VD: 'Dataviz Vektor',
      VT: 'Outdoor Vektor',
      h: 'Parametrische Geländeschattierung',
      c: 'Einfarbige Fläche',
      M: 'Wikimedia Commons Fotos',
      WDZ: 'Baumartenzusammensetzung',
      WLT: 'Waldtypen',
      WGE: 'Geologisch',
      WKA: 'Kataster',
      wka: 'Kataster',
      A: 'Veranstaltungen',
      xs: 'Wanderschwierigkeit',
      xq: 'Straßenzustand',
      xm: 'MTB-Schwierigkeit',
      xh: 'Wanderwege',
      xb: 'Radwege',
      xl: 'Skirouten',
      xr: 'Reitwege',
      xa: 'Outdoor-Karte ohne Hintergrund',
      xc: 'Höhenlinien',
      WHC: 'Hydrochemisch',
    },

    terrainModels: 'Geländemodelle',
    type: {
      map: 'Karte',
      data: 'Daten',
      photos: 'Bilder',
      routing: 'Routing',
    },

    attr: {
      osmData: '© OpenStreetMap-Mitwirkende',
      fixTheMap: 'Kartenfehler melden',
      maptiler: (
        <MaptilerAttribution
          tilesFrom="Vektorkacheln von"
          hostedBy="gehostet von"
        />
      ),
      photosCc: 'verschiedene Creative-Commons-Lizenzen',
    },

    showAll: 'Alle Karten anzeigen',
    filterMaps: 'Karten filtern',
    noMapsFound: 'Keine Karten gefunden',
    settings: 'Karten verwalten',
    layers: 'Karten',
    switch: 'Karten',
    photoFilterWarning: 'Fotofilter ist aktiv',
    eventFilterWarning: 'Veranstaltungsfilter ist aktiv',
    interactiveLayerWarning: 'Datenschicht ist ausgeblendet',
    minZoomWarning: (minZoom) => `Verfügbar ab Zoomstufe ${minZoom}`,
    outsideViewWarning:
      'Der aktuelle Kartenausschnitt liegt außerhalb dieser Karte',
    offlineWarning: 'Diese Karte ist nicht für die Offline-Nutzung gespeichert',
    customBase: 'Benutzerdefinierte Karte',
    newCustomMap: 'Neue benutzerdefinierte Karte',
    activate: 'Aktivieren',
    base: 'Grundlegende Ebenen',
    overlay: 'Überlagerungsebenen',
    url: 'URL-Vorlage',
    minZoom: 'Min. Zoomstufe',
    maxNativeZoom: 'Max. native Zoomstufe',
    extraScales: 'Zusätzliche Auflösungen',
    scaleWithDpi: 'Mit DPI skalieren',
    tiled: 'In Kacheln laden',
    tiledHelp:
      'Ein WMS wird standardmäßig als ein einziges Bild des gesamten Ausschnitts angefordert: eine Anfrage statt Dutzender, und Beschriftungen werden nicht an Kachelrändern abgeschnitten. Kacheln lohnen sich für einen Server, der die Bildgröße begrenzt oder Kacheln zwischenspeichert — um den Preis vieler Anfragen pro Ansicht.',
    preferences: 'Karteneinstellungen',
    brightness: 'Kartenhelligkeit',
    featuresOpacity: 'Deckkraft der Datenschicht',
    maxZoom: 'Maximale Zoomstufe',
    zoomSnap: 'Zoomschritt',
    zoomSnapFree: 'Stufenlos',
    terrain3dExaggeration: 'Überhöhung',
    terrain3dModel: '3D-Modell',
    terrain3dModelNone: 'Keines',
    terrain3dModelNoneHint: 'Kein Relief: Die geneigte Karte bleibt flach.',
    terrain3dModelTerrain: 'Gelände',
    terrain3dModelTerrainHint: 'Das bloße Gelände, überall.',
    terrain3dModelSurface: 'Oberfläche',
    terrain3dModelSurfaceHint:
      'Die Oberfläche mit Wald und Gebäuden in der Slowakei, anderswo das bloße Gelände.',
    globe: 'Globus',
    globeHelp:
      'Bei kleinen Zoomstufen wird die Welt als Globus gezeichnet; beim Hineinzoomen wird die Karte flach.',
    zoomSnapWhen:
      'Nur für Rasterkarten; Vektorkarten, 3D und der Globus zoomen stufenlos.',
    prefSections: {
      controls: 'Steuerung',
      display: 'Darstellung',
      labels: 'Beschriftungen der Vektorkarten',
      location: 'Standort',
    },
    dragRotation: 'Drehen mit der rechten Maustaste',
    dragRotationHints: {
      linear:
        'Ziehen nach rechts dreht die Ansicht nach rechts, egal wo der Mauszeiger ist.',
      circular:
        'Die Karte folgt dem Mauszeiger um die Bildschirmmitte, oberhalb der Mitte dreht sie sich also andersherum.',
      pointer:
        'Ziehen nach rechts dreht die Ansicht nach rechts, und die Stelle, an der das Ziehen begann, bleibt an ihrem Platz.',
    },
    dragRotations: {
      linear: 'Gleichmäßig',
      circular: 'Wie ein Rad',
      pointer: 'Um den Mauszeiger',
    },
    zoomSnapHelp:
      'Die kleinste Zoomänderung, auf der Mausrad-, Pinch- und Rahmenzoom stehen bleiben können: 1 hält ganze Stufen, Stufenlos hält überall. + und – gehen immer zur nächsten ganzen Stufe.',
    forcedScale: 'Erzwungene Auflösung',
    resolutionScale: 'Auflösungsskala',
    resolutionScaleAuto: 'Automatisch (Gerätestandard)',
    resolutionScaleHelp:
      'Simuliert die Pixeldichte des Displays. Beeinflusst, welche Kachelvariante geladen wird. Wenn eine Ebene die angeforderte Variante nicht anbietet, wird stattdessen die höchste verfügbare verwendet.',
    pixelExact: 'Pixelgenaue Kacheln',
    pixelExactHelp:
      'Legt jedes Kachelpixel auf genau ein Bildschirmpixel, sodass Kacheln auch bei einem gebrochenen Pixelverhältnis wie 1,25 oder 1,75 scharf bleiben. Die Karte wirkt dann etwas größer oder kleiner. Ersetzt die Auflösungsskala und ist auf den Zoomstufen exakt, auf denen der Zoomschritt landet.',
    featureScale: 'Objektgröße',
    featureScaleHelp:
      'Vergrößert gerenderte Beschriftungen und Linien. Hat keine Auswirkung auf Satelliten-, Schattierungs- oder WMS-Ebenen.',
    featureScaleVector: 'Vektorkarten:',
    featureScaleRaster: 'Rasterkarten:',
    background: 'Kartenhintergrund',
    backgroundHelp:
      'Erscheint überall, wo keine Ebene zeichnet: ohne Basiskarte, neben einer Basiskarte, die nur einen Teil der Welt abdeckt oder transparent ist, und wo Kacheln noch laden.',
    backgroundCheckerboard: 'Schachbrettmuster',
    labels: {
      language: 'Sprache',
      languageHelp:
        'Die Namen werden in der gewählten Sprache angezeigt, sofern sie in OpenStreetMap in dieser Sprache definiert sind.',
      app: 'Sprache der App',
      local: 'Lokale Namen',
      latin: 'Lateinische statt anderer Schrift',
      latinHelp: (
        <>
          Namen in lateinischer Schrift anzeigen, wenn sie in OpenStreetMap
          definiert sind, der Name in der gewählten Sprache fehlt und der lokale
          Name in einer Schrift steht, die die gewählte Sprache nicht verwendet.
          Zum Beispiel: <i>Agrinio</i> statt <i>Αγρίνιο</i>
        </>
      ),
      both: 'Auch lokale Namen',
      bothHelp: (
        <>
          Auch den lokalen Namen anzeigen, wenn er abweicht. Zum Beispiel:{' '}
          <i>Prag, Praha</i>
        </>
      ),
    },
    layer: {
      layer: 'Ebene',
      base: 'Basis',
      overlay: 'Overlay',
    },
    showMore: 'Mehr Karten anzeigen',
    mapManager: 'Kartenverwaltung',
    installedMaps: 'Installierte Karten',
    availableMaps: 'Verfügbare Karten',
    allMatchesInManager: 'Alle Treffer in der Kartenverwaltung',
    technologies: {
      tile: 'Bildkacheln (TMS, XYZ)',
      maplibre: 'Vektor (MapLibre)',
      wms: 'WMS',
      parametricShading: 'Parametrische Schattierung',
      color: 'Farbe',
    },
    technology: 'Typ',
    loadWmsLayers: 'Layer laden',
    serverNotResponding: ({ name }) => (
      <>
        Der Server der Karte <b>{name}</b> antwortet nicht.
      </>
    ),
    noWebGl:
      'Die Karte kann nicht angezeigt werden, weil WebGL2 in diesem Browser nicht verfügbar ist. Aktivieren Sie in den Browsereinstellungen die Grafikbeschleunigung (Hardwarebeschleunigung) oder aktualisieren Sie den Browser und laden Sie die Seite dann neu.',
    offlineMaps: 'Offline-Karten',
    browseCache: 'Zwischenspeichern beim Stöbern',
    legacy: 'veraltet',
    legacyMapWarning: ({ from, to }) => (
      <>
        Die angezeigte Karte <b>{messages.mapLayers.letters[from]}</b> ist
        veraltet. Zur modernen <b>{messages.mapLayers.letters[to]}</b>wechseln?
      </>
    ),
    layersPanel: 'Kartenebenen',
  },

  elevationChart: {
    distance: 'Entfernung [km]',
    ele: `Höhe [${masl}]`,
    fetchError: ({ err }) =>
      addError(messages, 'Fehler beim Abrufen des Höhenprofils', err),
    settings: 'Höheneinstellungen',
    settingsHelp:
      'Die ersten beiden Einstellungen korrigieren ein Geländemodell und gelten daher überall dort, wo die Höhe daraus gelesen wird: bei geplanten Routen, gezeichneten Linien und Messungen sowie bei importierten Tracks, deren Höhe Sie vom Server ersetzt haben. Aufgezeichnete Höhen — Live-Tracking oder ein Track, den Sie wie aufgezeichnet belassen haben — bleiben unangetastet. Exportierte Dateien behalten immer ihre eigene Höhe.',
    windowOff: 'aus',
    windowWholeLine: 'ganze Linie',
    despike: 'Spitzen entfernen',
    despikeHelp:
      'Wenn ein Weg einige Meter neben der Straße gezeichnet ist, die er beschreibt, liefert das Geländemodell die Böschung oder Felswand daneben. Spitzen, die schmaler als die Hälfte dieses Werts sind, werden entfernt und das Profil leicht geglättet; breitere bleiben erhalten, da sie echtes Gelände sind. Null schaltet die Funktion ab.',
    ditchFill: 'Gräben des Geländemodells auffüllen',
    ditchFillHelp:
      'Die detaillierten nationalen Geländemodelle, die in einigen Ländern verfügbar sind, sind meist hydrologisch angepasst: An jedem Durchlass graben sie einen Graben durch die Straße. Senken, die schmaler als dieser Wert sind, werden aufgefüllt; breitere bleiben erhalten, da sie echtes Gelände sind. Null schaltet die Funktion ab und ändert nichts, wo das globale Modell verwendet wird.',
    gradeWindow: 'Fenster für die Steigung',
    gradeWindowHelp:
      'Wenn Sie auf das Höhenprofil zeigen, wird die Stelle auf der Karte markiert und ihre Steigung angezeigt. Die Steigung wird über einen Abschnitt dieser Länge um den Punkt gemittelt, damit ein paar Meter GPS-Rauschen nicht wie eine Wand wirken. Null misst sie zwischen benachbarten Punkten des Profils.',
  },

  errorCatcher: {
    html: (ticketId) => `${getErrorMarkup(ticketId)}
    <p>
      Sie können Folgendes versuchen:
    </p>
    <ul>
      <li><a href="">Letzte Seite neu laden</a></li>
      <li><a href="/">Startseite laden</a></li>
      <li><a href="/#reset-local-storage">Lokale Daten löschen und Startseite laden</a></li>
    </ul>
  `,
  },

  mapCtxMenu: {
    centerMap: 'Karte hier zentrieren',
    measurePosition: 'Koordinaten und Höhe ermitteln',
    addPoint: 'Punkt hier hinzufügen',
    startLine: 'Linie oder Messung hier starten',
    queryFeatures: 'Objekte in der Nähe abfragen',
    showPhotos: 'Fotos in der Nähe anzeigen',
    weatherForecast: 'Wettervorhersage',
  },
  errorStatus: {
    100: 'Weiter',
    101: 'Protokollwechsel',
    102: 'Verarbeitung',
    103: 'Frühe Hinweise',
    200: 'OK',
    201: 'Erstellt',
    202: 'Akzeptiert',
    203: 'Nicht autorisierte Information',
    204: 'Kein Inhalt',
    205: 'Inhalt zurücksetzen',
    206: 'Teilweiser Inhalt',
    207: 'Multi-Status',
    208: 'Bereits gemeldet',
    226: 'IM verwendet',
    300: 'Mehrere Auswahlmöglichkeiten',
    301: 'Dauerhaft verschoben',
    302: 'Gefunden',
    303: 'Siehe andere',
    304: 'Nicht geändert',
    305: 'Proxy verwenden',
    306: 'Proxy wechseln',
    307: 'Temporäre Weiterleitung',
    308: 'Permanente Weiterleitung',
    400: 'Fehlerhafte Anfrage',
    401: 'Nicht autorisiert',
    402: 'Zahlung erforderlich',
    403: 'Verboten',
    404: 'Nicht gefunden',
    405: 'Methode nicht erlaubt',
    406: 'Nicht akzeptabel',
    407: 'Proxy-Authentifizierung erforderlich',
    408: 'Zeitüberschreitung der Anfrage',
    409: 'Konflikt',
    410: 'Gegangen',
    411: 'Länge erforderlich',
    412: 'Vorbedingung fehlgeschlagen',
    413: 'Zu große Nutzlast',
    414: 'URI zu lang',
    415: 'Medientyp nicht unterstützt',
    416: 'Bereich nicht erfüllbar',
    417: 'Erwartung fehlgeschlagen',
    418: 'Ich bin eine Teekanne',
    421: 'Falsch zugewiesene Anfrage',
    422: 'Nicht verarbeitbare Entität',
    423: 'Gesperrt',
    424: 'Abhängigkeit fehlgeschlagen',
    425: 'Zu früh',
    426: 'Upgrade erforderlich',
    428: 'Vorbedingung erforderlich',
    429: 'Zu viele Anfragen',
    431: 'Anforderungsheader zu groß',
    451: 'Aus rechtlichen Gründen nicht verfügbar',
    500: 'Interner Serverfehler',
    501: 'Nicht implementiert',
    502: 'Fehlerhaftes Gateway',
    503: 'Dienst nicht verfügbar',
    504: 'Gateway-Zeitüberschreitung',
    505: 'HTTP-Version nicht unterstützt',
    506: 'Variante verhandelt ebenfalls',
    507: 'Ungenügender Speicherplatz',
    508: 'Schleife entdeckt',
    510: 'Nicht erweitert',
    511: 'Netzwerkauthentifizierung erforderlich',
  },
  gpu: {
    lost: 'Das GPU-Gerät ging verloren: ',
    noAdapter: 'WebGPU-Adapter ist in diesem Browser nicht verfügbar.',
    notSupported: 'WebGPU wird in diesem Browser nicht unterstützt.',
    errorRequestingDevice: 'GPU-Gerät konnte nicht erstellt werden: ',
    other: 'Fehler beim Rendern: ',
  },
};

export default messages;
