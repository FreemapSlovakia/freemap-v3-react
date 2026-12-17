import { MaptilerAttribution } from '@app/components/MaptilerAttribution.js';
import { CookiesConsentText } from '@features/auth/components/CookiesConsentText.js';
import { CookieConsent } from '@features/cookieConsent/components/CookieConsent.js';
import { Attribution } from '@shared/components/Attribution.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError, type Messages } from './messagesInterface.js';
import shared from './sl-shared.js';

const masl = 'm\xa0n.\xa0v.';

const getErrorMarkup = (ticketId?: string) => `<h1>Napaka aplikacije</h1>
<p>
  ${
    ticketId
      ? `Napaka nam je bila samodejno prijavljena pod ID <b>${ticketId}</b>.`
      : ''
  }
  Napako lahko prijavite ${
    ticketId ? 'tudi ' : ''
  }na <a href="https://github.com/FreemapSlovakia/freemap-v3-react/issues/new" target="_blank" rel="noopener noreferrer">GitHubu</a>,
  lahko pa nam podrobnosti pošljete na <a href="mailto:freemap@freemap.sk?subject=Nahlásenie%20chyby%20na%20www.freemap.sk">freemap@freemap.sk</a>.
</p>
<p>
  Hvala.
</p>`;

const outdoorMap = 'Outdoor';

const messages: DeepPartialWithRequiredObjects<Messages> = {
  general: {
    cancelAutoClose: 'Prekliči samodejno zapiranje',
    iso: 'sl_SI',
    elevationProfile: 'Višinski profil',
    save: 'Shrani',
    cancel: 'Prekliči',
    modify: 'Uredi',
    delete: 'Izbriši',
    remove: 'Odstrani',
    close: 'Zapri',
    collapse: 'Strni',
    expand: 'Razširi',
    showMore: 'Prikaži več',
    apply: 'Uporabi',
    exitFullscreen: 'Izhod iz celozaslonskega načina',
    fullscreen: 'Celozaslonski način',
    yes: 'Da',
    no: 'Ne',
    masl,
    viewpoint: 'Opazovališče',
    eyeHeight: 'Višina oči',
    eyeHeightHint:
      'Kako visoko nad tlemi stojite — razgledni stolp ali dron, ne nadmorska višina.',
    maxVisibleDistance: 'Največja vidna razdalja',
    info: 'Informacije',
    terrain: {
      bareEarth:
        'Model površja je gola zemlja: gozdov in stavb v njem ni, zato se površje, ki bi ga zakril gozd, šteje za odprto. To je daleč največji vir odstopanj.',
      coverage:
        'Podrobnost se razlikuje po državah. Kjer obstaja državni lasersko skenirani model, je bližnja okolica ostra; drugod odgovarja globalni 30-metrski model.',
    },
    copyCode: 'Kopiraj kodo',
    markdown: {
      write: 'Pisanje',
      preview: 'Predogled',
      hint: () => (
        <>
          Besedilo lahko oblikujete z{' '}
          <a
            href="https://commonmark.org/help/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Markdownom
          </a>
          .
        </>
      ),
    },
    loading: 'Nalaganje…',
    placeAway: ({ name, distance }) => `${name}, ${distance} stran`,
    ok: 'V redu',
    preventShowingAgain: 'Ne prikaži več',
    closeWithoutSaving: 'Zaprem okno brez shranjevanja sprememb?',
    resetToDefaults: 'Ponastavi na privzeto',
    back: 'Nazaj',
    valueRange: ({ min, max }) => (
      <>
        Vnesite vrednost med {min} in {max}.
      </>
    ),
    valueAbove: ({ min }) => <>Vnesite vrednost, večjo od {min}.</>,
    invalidUrl: 'Vnesite URL, ki se začne s http:// ali https://.',
    internalError: ({ ticketId }) => (
      <span dangerouslySetInnerHTML={{ __html: getErrorMarkup(ticketId) }} />
    ),
    processorError: ({ err }) => addError(messages, 'Napaka aplikacije', err),
    seconds: 'sekunde',
    minutes: 'minute',
    meters: 'metri',
    createdAt: 'Ustvarjeno',
    modifiedAt: 'Spremenjeno',
    actions: 'Dejanja',
    add: 'Dodaj novo',
    clear: 'Počisti',
    convertToDrawing: 'Pretvori v risbo',
    toggleObjectType: 'Kliknite za prikaz ali skritje objektov te vrste',
    copyToDrawing: 'Kopiraj v risbo',
    copyTo: ({ tool }) => <>Kopiraj v {tool}</>,
    convertAllToDrawing: 'Pretvori vse v risbo',
    openIn: ({ what }) => <>Odpri v {what}</>,
    panoramaFromHere: 'Panorama od tu',
    viewshedFromHere: 'Vidnost od tu',
    toposcopeFromHere: 'Panoramska tabla od tu',
    lookAtInPanorama: 'Poglej to v panorami',
    locationActions: 'Dejanja za ta kraj',
    convert: {
      geometry: 'Geometrija',
      pointOnly: 'Samo točka',
      fullGeometry: 'Lastna geometrija',
      label: 'Oznaka',
      labelHint: 'Napišite {p:name} za izris lastnosti z imenom name.',
      labelMode: 'Oznako shrani kot',
      preview: 'Predogled',
      labelTemplate: 'Predloga',
      labelResolved: 'Navadno besedilo',
      properties: 'Lastnosti za prenos',
      noProperties: 'Ni česa prenesti.',
      labelKeysKept: 'Lastnost, ki jo uporablja oznaka, se vedno prenese.',
    },
    simplify: {
      title: 'Poenostavi',
      deviation: 'Največji odklon',
      none: 'brez',
      vertices: ({ from, to }) => (
        <>
          Točke: {from} → {to}
        </>
      ),
    },
    copyUrl: 'Kopiraj URL',
    copyPageUrl: 'Kopiraj URL strani',
    savingError: ({ err }) =>
      addError(messages, 'Napaka pri shranjevanju', err),
    loadError: ({ err }) => addError(messages, 'Napaka pri nalaganju', err),
    deleteError: ({ err }) => addError(messages, 'Napaka pri brisanju', err),
    operationError: ({ err }) =>
      addError(messages, 'Napaka pri operaciji', err),
    deleted: 'Izbrisano.',
    saved: 'Shranjeno.',
    visual: 'Prikaz',
    drawingTool: 'Orodje za risanje',
    copyOk: 'Kopirano v odložišče.',
    inAppBrowser:
      'Ta stran je odprta v vgrajenem brskalniku druge aplikacije, brez vaše prijave in nastavitev Freemapa. Odprite jo zunaj njega ali kopirajte povezavo in jo prilepite v iskalno polje nameščenega Freemapa.',
    openInApp: 'Odpri v aplikaciji',
    openInSafari: 'Odpri v Safariju',
    copyLink: 'Kopiraj povezavo',
    noCookies: () => (
      <>
        Ta funkcionalnost zahteva sprejem{' '}
        <CookiesConsentText>soglasja za piškotke</CookiesConsentText>.
      </>
    ),
    name: 'Ime',
    icon: 'Ikona',
    iconChoose: 'Izberi ikono…',
    iconNone: 'Brez ikone',
    iconSearch: 'Iskanje ikon',
    load: 'Naloži',
    unknown: 'Neznano',
    enablePopup:
      'V brskalniku omogočite pojavna (pop-up) okna za to spletno mesto.',
    broadcastChannelUnsupported:
      'To dejanje v vašem brskalniku ni podprto (BroadcastChannel ni na voljo, npr. v zasebnem načinu ali v brskalniku, vgrajenem v aplikacijo). Uporabite standardno okno v sodobnem brskalniku.',
    componentLoadingError:
      'Komponente ni bilo mogoče naložiti. Preverite svojo internetno povezavo.',
    offline: 'Niste povezani z internetom.',
    offlineUnavailable: 'Ni na voljo brez internetne povezave.',
    offlineToolUnavailable:
      'To orodje brez internetne povezave ne more ničesar naložiti.',
    offlineNotice:
      'Niste povezani z internetom, zato tukaj ni mogoče ničesar naložiti ali poslati.',
    connectionError: 'Napaka pri povezovanju s strežnikom.',
    experimentalFunction: 'Poskusna funkcija',
    attribution: () => <Attribution unknown="Licenca zemljevida ni določena" />,
    unauthenticatedError: 'Za dostop do te funkcije se najprej prijavite.',
    confirmation: 'Potrditev',
    export: 'Izvozi',
    success: 'Opravljeno!',
    expiration: 'Potek veljavnosti',
    privacyPolicy: 'Pravilnik o zasebnosti',
    termsOfService: 'Pogoji uporabe',
    refundPolicy: 'Pravilnik o vračilu denarja',
    infoAndLegal: 'Informacije o zemljevidu in pravni pogoji',
    newOptionText: 'Dodaj %value%',
    noOptionsText: 'Za %value% ni zadetkov',
    deleteButtonText: 'Odstrani %value% s seznama',
    accept: 'Sprejmi',
    externalService: 'Storitev tretje osebe z omejitvami uporabe',
    noDrawingTool: 'Izbira',
  },

  generic: {
    color: 'Barva',
    size: 'Velikost',
    weight: 'Debelina',
    width: 'Širina',
  },

  theme: {
    light: 'Svetli način',
    dark: 'Temni način',
    auto: 'Samodejni način',
  },

  cardinals: {
    n: 'S',
    ne: 'SV',
    e: 'V',
    se: 'JV',
    s: 'J',
    sw: 'JZ',
    w: 'Z',
    nw: 'SZ',
  },

  mailWatch: {
    unwatch: 'E-poštna obvestila so vklopljena — izklopi',
    watch: 'E-poštna obvestila so izklopljena — vklopi',
    disabled: 'Ta e-pošta je izklopljena v nastavitvah vašega računa',
    noEmail: 'Vaš račun nima potrjenega e-poštnega naslova',
    title: 'E-poštna obvestila',
    stopped: ({ kind, title }) =>
      `E-pošte o ${{ event: 'dogodku', picture: 'fotografiji' }[kind]}${title ? ` »${title}«` : ''} ne boste več prejemali.`,
    resumed: ({ kind, title }) =>
      `E-pošto o ${{ event: 'dogodku', picture: 'fotografiji' }[kind]}${title ? ` »${title}«` : ''} boste spet prejemali.`,
    filterStopped: ({ title }) =>
      `E-pošte o novih dogodkih za shranjeni filter »${title}« ne boste več prejemali.`,
    filterResumed: ({ title }) =>
      `E-pošto o novih dogodkih za shranjeni filter »${title}« boste spet prejemali.`,
    filterGone:
      'Ta shranjeni filter ne obstaja več, zato e-pošta zanj ne bo več prihajala.',
    undo: 'Razveljavi',
    stop: 'Izklopi e-pošto',
    openEvent: 'Odpri dogodek',
    openPhoto: 'Odpri fotografijo',
    settings: 'Nastavitve e-pošte',
    invalid: 'Ta povezava ni veljavna.',
    gone: (kind) =>
      ({
        event:
          'Ta dogodek ne obstaja več, zato o njem ne boste več prejemali e-pošte.',
        picture:
          'Ta fotografija ne obstaja več, zato o njej ne boste več prejemali e-pošte.',
      })[kind],
  },

  comments: {
    none: 'Ni komentarjev',
    login: 'Če želite sodelovati v razpravi, se prijavite.',
    placeholder: 'Nov komentar',
    add: 'Dodaj',
    edited: 'urejeno',
    deleted: 'Komentar je izbrisan',
    removedByOwner: {
      event: 'Odstranjeno s strani organizatorja',
      picture: 'Odstranjeno s strani avtorja fotografije',
    },
    removedByModerator: 'Odstranjeno s strani moderatorja',
    deleteTitle: 'Izbriši komentar',
    deleteMessage:
      'Želite izbrisati ta komentar? Njegovega besedila ni mogoče obnoviti.',
  },

  selections: {
    drawPoints: 'Točka',
    drawLines: 'Črta',
    drawPolygons: 'Poligon',
    drawPolygonHole: 'Luknja v poligonu',
    tracking: 'Sledenje',
    linePoint: 'Točka črte',
    polygonPoint: 'Točka poligona',
    objects: 'Objekt (POI)',
    event: 'Dogodek',
  },

  tools: {
    none: 'Zapri orodje',
    routePlanner: 'Iskalnik poti',
    objects: 'Objekti (POI)',
    photos: 'Fotografije',
    drawPoints: 'Risanje točk',
    drawLines: 'Risanje črt',
    drawPolygons: 'Risanje poligonov',
    dataViewer: 'Sledi in podatki',
    changesets: 'Spremembe v zemljevidu',
    mapDetails: 'Podrobnosti zemljevida',
    tracking: 'Sledenje v živo',
    myMaps: 'Moji zemljevidi',
    myMap: 'Moj zemljevid',
    gpsRecorder: 'GPS snemalnik',
    toposcope: 'Panoramska tabla',
    panorama: 'Panorama',
  },

  mainMenu: {
    title: 'Glavni meni',
    logOut: 'Odjava',
    logIn: 'Prijava',
    account: 'Račun',
    mapFeaturesExport: 'Izvoz podatkov zemljevida',
    gpsDevicesMapExports: 'Zemljevidi za naprave GPS',
    embedMap: 'Vgradi zemljevid',
    offlineMapExport: 'Izvoz zemljevidov brez povezave',
    supportUs: 'Podprite Freemap',
    help: 'Informacije in pomoč',
    back: 'Nazaj',
    mapLegend: 'Legenda zemljevida',
    contacts: 'Kontakti',
    facebook: 'Freemap na Facebooku',
    twitter: 'Freemap na Twitterju',
    youtube: 'Freemap na YouTube',
    github: 'Freemap na GitHubu',
    mastodon: 'Freemap na Mastodonu',
    googlePlay: 'Freemap na Google Play',
    appStore: 'Freemap na App Store',
    automaticLanguage: 'Samodejno',
    mapToDocumentExport: 'Izvoz zemljevida v sliko/dokument',
    terrainModel: '3D model terena',
    osmWiki: 'Dokumentacija OpenStreetMap',
    wikiLink: 'https://wiki.openstreetmap.org/wiki/Main_Page',
    status: 'Stanje storitev',
    language: 'Jezik',
    manual: 'Priročnik',
  },

  main: {
    title: shared.title,
    description: shared.description,
    clearMap: 'Počisti elemente zemljevida',
    close: 'Zapri',
    closeTool: 'Zapri orodje',
    locateMe: 'Kje sem?',
    pickPlacePrompt: 'Kliknite na zemljevid tja, kjer je kraj',
    placeName: 'Ime kraja',
    addPlace: 'Dodaj kraj',
    locationError: 'Napaka pri pridobivanju lokacije.',
    locationNoSignal: 'Signala GPS še ni.',
    headingSource: 'Kazalnik smeri',
    headingSources: {
      none: 'Skrit',
      gps: 'Smer gibanja',
      compass: 'Kompas naprave',
    },
    headingSourceHelp:
      'Smer gibanja izhaja iz GPS in je vidna le med gibanjem. Kompas naprave deluje tudi na mestu, a zahteva dovoljenje in je lahko nenatančen.',
    bearingLine: 'Razdalja in azimut',
    bearingLineHelp:
      'Med lociranjem nariše črto med vašim položajem in merkom na sredini zemljevida, z oznako razdalje in azimuta od vašega položaja do merka. Prikaže se, ko zemljevid premaknete stran od svojega položaja.',
    compassPermissionDenied: 'Dostop do kompasa je bil zavrnjen.',
    compassUnavailable:
      'Ni podatkov kompasa. Vaša naprava ga morda nima ali pa je dostop do njega blokiran.',
    resetNorth: 'Obrni proti severu',
    layFlat: 'Odpravi nagib',
    showIn3d: 'Prikaži v 3D',
    compassDrag: 'Povlecite, da zasukate in nagnete zemljevid',
    zoomIn: 'Približaj',
    zoomOut: 'Oddalji',
    devInfo: () => (
      <div>
        To je preizkusna različica Freemap Slovakia. Za produkcijsko različico
        obiščite <a href="https://www.freemap.sk/">www.freemap.sk</a>.
      </div>
    ),
    copyright: 'Licenca zemljevida',
    cookieConsent: () => (
      <CookieConsent
        prompt="Nekatere funkcije lahko zahtevajo piškotke."
        local="Piškotki lokalnih nastavitev in prijave prek družbenih omrežij"
        analytics="Analitični piškotki"
      />
    ),
    infoBars: {},
  },

  search: {
    showMore: 'Prikaži več',
    recent: 'Nedavna iskanja',
    places: 'Moji kraji',
    offlineHint:
      'Brez internetne povezave je mogoče najti samo koordinate, omejevalni okvir, številke ploščic (z/x/y) ali prilepljen GeoJSON.',
    inProgress: 'Iščem…',
    noResults: 'Ni najdenih rezultatov',
    prompt: 'Vnesite kraj',
    routeFrom: 'Pot od tukaj',
    routeTo: 'Pot do sem',
    fetchingError: ({ err }) => addError(messages, 'Napaka pri iskanju', err),
    buttonTitle: 'Išči',
    placeholder: 'Iskanje krajev in funkcij',
    findPlace: 'Iskanje kraja ali naslova',
    result: 'Zadetek',
    keepOnMap: 'Ohrani na zemljevidu',
    sources: {
      bbox: 'Omejevalni okvir',
      geojson: 'GeoJSON',
      tile: 'Ploščica',
      coords: 'Koordinate',
      place: 'Moj kraj',
      'overpass-nearby': 'Bližnji objekti',
      'overpass-surrounding': 'Objekti, ki vsebujejo',
      'nominatim-forward': 'Geokodiranje',
      'nominatim-reverse': 'Obratno geokodiranje',
      osm: 'OpenStreetMap',
      'wms:': 'WMS',
    },
    osmElementTypes: {
      node: 'Vozlišče',
      way: 'Pot',
      relation: 'Relacija',
    },
    commands: {
      caption: 'Funkcije',
      keywords: {
        'tool-route-planner': 'navigacija, načrtovalnik poti, pot, izlet, kolo',
        'tool-draw-points': 'risanje, oznaka, bucika, opomba',
        'tool-draw-lines': 'risanje, merjenje razdalje, dolžina, ravnilo',
        'tool-draw-polygons': 'risanje, merjenje površine, območje',
        'tool-import-file':
          'gpx, kml, kmz, tcx, geojson, uvoz, nalaganje, odpri datoteko',
        'tool-map-details': 'identificiraj, kaj je tukaj, wms',
        'tool-changesets': 'osm urejanja, nizi sprememb, uredniki, prispevki',
        'tool-tracking':
          'deljenje lokacije, sledenje napravi, v živo, tracking',
        'tool-toposcope': 'vrhovi, gore, obzorje, toposkop, toposcope',
        'tool-panorama': '360, pogled, vrhovi, obzorje, teren',
        'tool-gps-recorder': 'snemanje sledi, zapisovalnik, snemanje',
        'modal-account': 'profil, moj račun, nastavitve, odjava',
        'modal-login': 'prijava, račun',
        'modal-my-maps': 'shranjene karte, shrani karto, deli karto',
        'modal-map-features-export': 'izvoz, gpx, geojson, prenos podatkov',
        'modal-map-to-document-export':
          'izvoz, tiskanje, pdf, png, jpeg, webp, svg, slika, plakat',
        'modal-terrain-model':
          '3d tisk, stl, tiskalnik, relief, maketa, višina, gore',
        'modal-offline-map-export':
          'izvoz, brez povezave, prenos ploščic, mbtiles, sd kartica',
        'modal-embed': 'iframe, vgradnja, spletna stran, html koda',
        'modal-support-us': 'donacija, podpri, prispevaj, denar',
        'modal-legend': 'simboli, legenda karte',
        'modal-manual': 'pomoč, navodila, dokumentacija, vodič, help',
        'modal-about':
          'kontakt, e-pošta, povratne informacije, prijava, napaka, težava, bug, mobilna aplikacija',
        'modal-map-manager':
          'nameščene karte, razpoložljive karte, knjižnica kart, katalog, namesti, odstrani, zemljevid, dodaj karte, več kart, nastavitev slojev, sloji, upravljanje kart, orodna vrstica, meni, prosojnost, bližnjica, karte po meri, lastna karta, wms, tms, dodaj vir karte',
        'modal-offline-maps': 'prenesene karte, shramba',
        'modal-browse-cache': 'predpomnilnik, ploščice, shramba',
        'modal-map-preferences':
          'nastavitve, možnosti, prosojnost prekrivnih slojev, jezik imen, tuja imena, prečrkovanje',
        'modal-elevation-settings': 'višinski profil, nadmorska višina, graf',
        'clear-map-features': 'odstrani vse, izbriši, ponastavi karto',
        'weather-forecast':
          'meteo, temperatura, dež, sneg, veter, nevihta, forecast',
        'layer-X': 'pohodništvo, kolesarjenje, smučanje, jahanje, freemap',
        'layer-XK': 'planinske poti, markacije, kst',
        'layer-O': 'osm, mapnik, standardna',
        'layer-S': 'satelitska, ortofoto, letalski posnetki',
        'layer-J1': 'satelitska, ortofoto, letalski posnetki',
        'layer-J2': 'satelitska, ortofoto, letalski posnetki',
        'layer-J3': 'satelitska, ortofoto, letalski posnetki',
        'layer-d': 'javni prevoz, avtobusi, vlaki, vozni redi',
        'layer-I': 'slike, galerija, fotografije',
        'layer-A': 'dogodki, izlet, pohod, srečanje, koledar, events',
        'layer-w': 'wiki, članki',
        'layer-n': 'openstreetmap, notes, napake, prijave, kartiranje, opomba',
        'layer-R': 'vreme, dež, padavine, nevihta, napoved',
        'layer-v': 'analiza vidnosti, razgled, vidno polje, teren',
        'layer-7': 'senčenje, relief, teren, višina, lidar',
        'layer-h':
          'senčenje, relief, teren, višina, naklon, ekspozicija, inverzija',
        'layer-c': 'barva, prazna, ozadje, enobarvna, obarvanje, polnilo',
        'layer-l1': 'gozdne ceste, nlc',
        'layer-l2': 'gozdne ceste, nlc',
        'layer-FL': 'vektorska, openmaptiles, ulice',
        'layer-FP': 'vektorska, openmaptiles, svetla, siva, podlaga',
        'layer-FD': 'vektorska, openmaptiles, temna, nočna, črna',
        'layer-UC': 'vektorska, shortbread, ulice',
        'layer-UG': 'vektorska, shortbread, siva, svetla, podlaga',
        'layer-UD': 'vektorska, shortbread, temna, nočna',
        'layer-VO': 'vektorska',
        'layer-VS': 'vektorska',
        'layer-VD': 'vektorska',
        'layer-VT': 'vektorska',
        'layer-WDZ': 'drevesa, gozd, vrste',
        'layer-WLT': 'gozd, gozdni tipi',
        'layer-WGE': 'geologija, kamnine',
        'layer-WKA': 'parcele, kataster',
        'layer-wka': 'parcele, kataster',
        'layer-xs': 'sac, težavnost, alpinizem, prekrivanje',
        'layer-xq': 'smoothness, površina, luknje, grbina, prekrivanje',
        'layer-xm': 'gorsko kolo, singletrack, enduro, spust, prekrivanje',
        'layer-xh': 'pohodništvo, markacije, smerokazi, prekrivanje',
        'layer-xb': 'kolo, kolesarjenje, mtb, prekrivanje',
        'layer-xl': 'smučanje, tek na smučeh, prekrivanje',
        'layer-xr': 'jahanje, konji, prekrivanje',
        'layer-xa': 'hibrid, letalski, satelit, ortofoto, napisi, prekrivanje',
        'layer-xc':
          'plastnica, izohipse, višina, nadmorska višina, relief, contours, prekrivanje',
        'layer-WHC': 'kemija vode, hidrologija',
        'manual-getting-started': 'osnove, uvod, prvi koraki, pomoč',
        'manual-shortcuts': 'tipkovnica, tipke, bližnjice',
        'manual-search':
          'pomoč, navodila, iskanje, najti, koordinate, naslov, kraj, obdrži na zemljevidu',
        'manual-osm-notes':
          'pomoč, navodila, opomba, prijava, napaka, openstreetmap, josm, id',
        'manual-route-planner':
          'pomoč, navodila, navigacija, pot, načrtovanje poti, vmesne točke',
        'manual-maps':
          'pomoč, navodila, sloji, osnovni zemljevid, prekrivanje, upravljanje zemljevidov, knjižnica, namesti, prednastavitev, legenda, prosojnost',
        'manual-custom-maps':
          'pomoč, navodila, lasten zemljevid, wms, tms, naslov ploščic, dodaj zemljevid',
        'manual-shading':
          'pomoč, navodila, senčenje, relief, teren, višine, lidar, dmr, dem',
        'manual-weather-radar':
          'pomoč, navodila, dež, padavine, vreme, napoved, nevihta, radar',
        'manual-panorama':
          'pomoč, navodila, 360, razgled, vrhovi, obzorje, teren',
        'manual-viewshed':
          'pomoč, navodila, vidnost, razgled, kaj se vidi, pogled od tod',
        'manual-toposcope':
          'pomoč, navodila, razgledna plošča, vrhovi, hribi, toposkop, tisk',
        'manual-map-export':
          'pomoč, navodila, tisk, pdf, png, svg, jpeg, webp, slika, plakat, izvoz zemljevida',
        'manual-objects':
          'pomoč, navodila, poi, zanimive točke, kraji, kategorije, objekti, osm',
        'manual-map-details':
          'pomoč, navodila, kaj je tukaj, podrobnosti, elementi, osm element, zgodovina, wms',
        'manual-changesets':
          'pomoč, navodila, spremembe osm, nabori sprememb, kartografi, prispevki',
        'manual-my-maps':
          'pomoč, navodila, shranjeni zemljevidi, shrani zemljevid, deli zemljevid, račun, neshranjeno',
        'manual-account':
          'pomoč, navodila, prijava, odjava, profil, žeton, api ključ, izbris računa',
        'manual-gps-recorder':
          'pomoč, navodila, snemanje sledi, zapisovanje, logger, android, v ozadju',
        'manual-ai':
          'pomoč, navodila, ai, umetna inteligenca, chatgpt, claude, gemini, asistent, agent, webmcp, llms.txt',
        'manual-drawing':
          'pomoč, navodila, merjenje, razdalja, površina, črta, poligon, točka',
        'manual-tracks':
          'pomoč, navodila, gpx, kml, sled, uvoz, višinski profil, izvoz',
        'manual-photos': 'pomoč, navodila, fotografije, galerija, naloži slike',
        'manual-tracking':
          'pomoč, navodila, sledenje, deljenje položaja, nastavitev naprave, locus, osmand',
        'manual-offline':
          'pomoč, navodila, prenos zemljevidov, brez povezave, predpomnilnik, offline',
        'manual-devices':
          'pomoč, navodila, garmin, locus, oruxmaps, geocaching, vdelava v splet, odpri v aplikaciji',
        'manual-premium':
          'pomoč, naročnina, cena, plačilo, krediti, nakup, oglasi, preklic, vračilo denarja, premium',
        'manual-about':
          'openstreetmap, osm, društvo, skupnost, kartiranje, prispevanje, licenca, navedba vira, copyright, komercialna uporaba',
        'manual-events':
          'pomoč, dogodek, izlet, pohod, tura, klub, koledar, zanimanje, udeležba, organizator',
        'manual-terrain-model':
          'pomoč, 3d tisk, tiskanje, tiskalnik, stl, 3mf, relief, bambu',
        'manual-weather-forecast':
          'pomoč, meteo, vreme, temperatura, sneg, veter, sunki, oblačnost, nevihta, urna',
        'view-north':
          'kompas, zasuk, zasukati, vrtenje, azimut, ponastavi zasuk, rotate',
        'view-flat': 'nagniti, 2d, od zgoraj, poravnaj, tilt',
        'view-3d':
          'nagib, perspektiva, relief, teren, gore, višina, povečanje višin, 3d model, tilt',
        'view-globe':
          'zemeljska obla, svet, projekcija, ploski zemljevid, globe',
      },
    },
  },

  mapLayers: {
    showMore: 'Pokaži več zemljevidov',
    showAll: 'Pokaži vse zemljevide',
    filterMaps: 'Filtriraj zemljevide',
    noMapsFound: 'Ni najdenih zemljevidov',
    settings: 'Upravljanje zemljevidov',
    layers: 'Zemljevidi',
    switch: 'Zemljevidi',
    photoFilterWarning: 'Filter fotografij je aktiven',
    eventFilterWarning: 'Filter dogodkov je aktiven',
    interactiveLayerWarning: 'Podatkovni sloj je skrit',
    minZoomWarning: (minZoom) => `Dostopno od povečave ${minZoom}`,
    outsideViewWarning: 'Trenutni pogled je zunaj tega zemljevida',
    offlineWarning: 'Ta zemljevid ni shranjen za uporabo brez povezave',
    letters: {
      S: 'Letalska',
      J1: 'Letalska (2017-2019)',
      J2: 'Letalska (2020-2022)',
      J3: 'Letalska (2022-2023)',
      O: 'OpenStreetMap',
      d: 'Javni prevoz (ÖPNV)',
      X: outdoorMap,
      XK: 'Pohodniške poti KST',
      I: 'Fotografije',
      l1: 'Gozdne poti NLC (2017)',
      l2: 'Gozdne poti NLC',
      w: 'Wikipedia',
      n: 'Opombe OSM',
      R: 'Vremenski radar',
      v: 'Vidnost',
      M: 'Fotografije iz Wikimedia Commons',
      '7': 'Podrobno senčenje terena',
      VO: 'OpenStreetMap vektorska',
      VS: 'Streets vektorska',
      VD: 'Dataviz vektorska',
      VT: 'Outdoor vektorska',
      h: 'Parametrično senčenje terena',
      c: 'Enobarvna ploskev',
      WDZ: 'Sestava drevja',
      WLT: 'Gozdni tipi',
      WGE: 'Geološka',
      WKA: 'Kataster',
      wka: 'Kataster',
      xs: 'Zahtevnost poti',
      xq: 'Stanje cestišča',
      xm: 'Zahtevnost MTB poti',
      xh: 'Pohodniške poti',
      xb: 'Kolesarske poti',
      xl: 'Smučarske poti',
      xr: 'Konjeniške poti',
      xa: 'Outdoor zemljevid brez podlage',
      xc: 'Plastnice',
      WHC: 'Hidrokemična',
      A: 'Dogodki',
    },
    customBase: 'Zemljevid po meri',
    terrainModels: 'modeli terena',
    type: {
      map: 'zemljevid',
      data: 'podatki',
      photos: 'slike',
      routing: 'iskanje poti',
    },
    attr: {
      osmData: '©\xa0sodelavci OpenStreetMap',
      fixTheMap: 'prijavi napako na zemljevidu',
      maptiler: (
        <MaptilerAttribution
          tilesFrom="Vektorske ploščice od"
          hostedBy="gostuje"
        />
      ),
      photosCc: 'različne licence Creative Commons',
    },
    mapManager: 'Upravljalnik kart',
    installedMaps: 'Nameščene karte',
    availableMaps: 'Razpoložljive karte',
    allMatchesInManager: 'Vsi zadetki v upravljalniku kart',
    newCustomMap: 'Nov zemljevid po meri',
    activate: 'Aktiviraj',
    base: 'Osnovni sloji',
    overlay: 'Prekrivni sloji',
    technology: 'Tip',
    technologies: {
      tile: 'Slikovne ploščice (TMS, XYZ)',
      maplibre: 'Vektor (MapLibre)',
      wms: 'WMS',
      parametricShading: 'Parametrično senčenje',
      color: 'Barva',
    },
    url: 'URL',
    minZoom: 'Najmanjša povečava',
    maxNativeZoom: 'Največja naravna povečava',
    extraScales: 'Dodatne ločljivosti',
    scaleWithDpi: 'Prilagodi z DPI',
    tiled: 'Naloži po ploščicah',
    tiledHelp:
      'WMS se privzeto zahteva kot ena sama slika celotnega pogleda: ena zahteva namesto več deset, napisi pa niso prerezani na robovih ploščic. Ploščice vklopite za strežnik, ki omejuje velikost slike ali ki ploščice shranjuje v predpomnilnik — za ceno vala zahtev ob vsakem pogledu.',
    layer: {
      layer: 'Sloj',
      base: 'Osnovni',
      overlay: 'Prekrivni',
    },
    preferences: 'Nastavitve zemljevida',
    brightness: 'Svetlost zemljevida',
    featuresOpacity: 'Vidnost podatkovnega sloja',
    maxZoom: 'Največja povečava',
    zoomSnap: 'Korak povečave',
    zoomSnapFree: 'Prosto',
    terrain3dExaggeration: 'Povečanje višin',
    terrain3dModel: '3D model',
    terrain3dModelNone: 'Brez',
    terrain3dModelNoneHint: 'Brez reliefa: nagnjeni zemljevid ostane raven.',
    terrain3dModelTerrain: 'Teren',
    terrain3dModelTerrainHint: 'Gola tla, povsod.',
    terrain3dModelSurface: 'Površje',
    terrain3dModelSurfaceHint:
      'Površje z gozdom in stavbami na Slovaškem, drugje gola tla.',
    globe: 'Globus',
    globeHelp:
      'Pri majhni povečavi je svet narisan kot globus; ob približanju se zemljevid poravna.',
    zoomSnapWhen:
      'Samo za rastrske zemljevide; vektorski zemljevidi, 3D in globus se povečujejo prosto.',
    prefSections: {
      controls: 'Upravljanje',
      display: 'Prikaz',
      labels: 'Napisi vektorskih zemljevidov',
      location: 'Lokacija',
    },
    dragRotation: 'Vrtenje z desnim gumbom miške',
    dragRotationHints: {
      linear: 'Vlečenje v desno zavrti pogled v desno, kjer koli je kazalec.',
      circular:
        'Zemljevid sledi kazalcu okoli sredine zaslona, zato se nad sredino vrti v drugo smer.',
      pointer:
        'Vlečenje v desno zavrti pogled v desno, točka, kjer se je vlečenje začelo, pa ostane na mestu.',
    },
    dragRotations: {
      linear: 'Enakomerno',
      circular: 'Kot kolo',
      pointer: 'Okoli kazalca',
    },
    zoomSnapHelp:
      'Najmanjša sprememba povečave, na kateri se lahko ustavi povečevanje s kolescem, ščipom in pravokotnikom: 1 ohranja cele stopnje, Prosto se ustavi kjer koli. + in – vedno preskočita na naslednjo celo stopnjo.',
    forcedScale: 'Vsiljena ločljivost',
    resolutionScale: 'Lestvica ločljivosti',
    resolutionScaleAuto: 'Samodejno (privzeto za napravo)',
    resolutionScaleHelp:
      'Simulira gostoto pikslov zaslona. Vpliva na to, kateri variant ploščic se naloži. Če sloj ne ponuja zahtevanega varianta, se uporabi najvišji razpoložljivi.',
    pixelExact: 'Ploščice natančno na piksle',
    pixelExactHelp:
      'Vsak piksel ploščice pade na natanko en piksel zaslona, zato ploščice ostanejo ostre tudi na zaslonu z neceloštevilskim razmerjem pikslov, npr. 1,25 ali 1,75. Zemljevid je nato videti nekoliko večji ali manjši. Nadomesti lestvico ločljivosti in je natančen na ravneh povečave, na katerih se ustavi korak povečave.',
    featureScale: 'Velikost elementov',
    featureScaleHelp:
      'Poveča izrisane oznake in črte. Ne vpliva na satelitske, senčene ali WMS sloje.',
    featureScaleVector: 'Vektorski zemljevidi:',
    featureScaleRaster: 'Rastrski zemljevidi:',
    background: 'Ozadje zemljevida',
    backgroundHelp:
      'Vidi se povsod, kjer noben sloj ne riše: brez osnovnega zemljevida, ob osnovnem zemljevidu, ki pokriva le del sveta ali je prosojen, in kjer se ploščice še nalagajo.',
    backgroundCheckerboard: 'Šahovnica',
    labels: {
      language: 'Jezik',
      languageHelp:
        'Imena bodo prikazana v izbranem jeziku, če so v njem določena v OpenStreetMap.',
      app: 'Jezik aplikacije',
      local: 'Krajevna imena',
      latin: 'Latinica namesto druge pisave',
      latinHelp: (
        <>
          Prikaži imena v latinici, če so določena v OpenStreetMap, imena v
          izbranem jeziku ni, krajevno ime pa je v pisavi, ki je izbrani jezik
          ne uporablja. Na primer: <i>Agrinio</i> namesto <i>Αγρίνιο</i>
        </>
      ),
      both: 'Tudi krajevna imena',
      bothHelp: (
        <>
          Prikaži tudi krajevno ime, če se razlikuje. Na primer:{' '}
          <i>Dunaj, Wien</i>
        </>
      ),
    },
    lookupStyle: 'Slog zadetka',
    resetApp: 'Ponastavi aplikacijo',
    resetAppConfirm:
      'Ponastavim vse nastavitve aplikacije na privzete in znova naložim stran? Odjavljeni boste.',
    loadWmsLayers: 'Naloži sloje',
    serverNotResponding: ({ name }) => (
      <>
        Strežnik zemljevida <b>{name}</b> se ne odziva.
      </>
    ),
    noWebGl:
      'Zemljevida ni mogoče prikazati, ker WebGL2 v tem brskalniku ni na voljo. V nastavitvah brskalnika vklopite grafično (strojno) pospeševanje ali posodobite brskalnik, nato pa znova naložite stran.',
    offlineMaps: 'Zemljevidi brez povezave',
    browseCache: 'Shranjevanje med brskanjem',
    legacy: 'zastarela',
    legacyMapWarning: ({ from, to }) => (
      <>
        Prikazani zemljevid <b>{messages.mapLayers.letters[from]}</b> je
        zastarel. Preklopim na sodobnega <b>{messages.mapLayers.letters[to]}</b>
        ?
      </>
    ),
    layersPanel: 'Sloji zemljevida',
  },

  elevationChart: {
    distance: 'Razdalja [km]',
    ele: `Nadm. višina [${masl}]`,
    fetchError: ({ err }) =>
      addError(
        messages,
        'Napaka pri pridobivanju podatkov višinskega profila',
        err,
      ),
    settings: 'Nastavitve nadmorske višine',
    settingsHelp:
      'Prvi dve nastavitvi popravljata model terena, zato veljata povsod, kjer se višina bere iz njega: pri načrtovanih poteh, narisanih črtah in meritvah ter pri uvoženih sledeh, ki ste jim višino nadomestili s strežnika. Zabeležena nadmorska višina — sledenje v živo ali sled, ki ste jo ohranili tako, kot je bila zabeležena — ostane nedotaknjena. Izvožene datoteke vedno ohranijo svojo višino.',
    windowOff: 'izklopljeno',
    windowWholeLine: 'celotna črta',
    despike: 'Odstrani konice',
    despikeHelp:
      'Kadar je pot narisana nekaj metrov stran od ceste, ki jo opisuje, model terena vrne višino brežine ali skalne stene ob njej. Konice, ožje od polovice te vrednosti, se odstranijo in profil se rahlo zaokroži; širše se ohranijo, saj gre za resnični teren. Nič to izklopi.',
    ditchFill: 'Zapolni jarke modela terena',
    ditchFillHelp:
      'Podrobni nacionalni modeli terena, ki so na voljo v nekaterih državah, so običajno prilagojeni hidrologiji: pri vsakem prepustu izkopljejo jarek čez cesto. Vdolbine, ožje od te vrednosti, se zapolnijo; širše se ohranijo, saj gre za resnični teren. Nič to izklopi, tam, kjer se uporablja globalni model, pa ne spremeni ničesar.',
    gradeWindow: 'Okno naklona',
    gradeWindowHelp:
      'Ko pokažete na višinski profil, se mesto označi na zemljevidu skupaj z naklonom na njem. Naklon se povpreči na odseku te dolžine okoli te točke, da nekaj metrov šuma GPS ne izpade kot stena. Nič ga izmeri med sosednjima točkama profila.',
  },

  errorCatcher: {
    html: (ticketId) => `${getErrorMarkup(ticketId)}
      <p>
        Poskusite lahko:
      </p>
      <ul>
        <li><a href="">znova naložite zadnjo stran</a></li>
        <li><a href="/">naložite začetno stran</a></li>
        <li><a href="/#reset-local-storage">počistite lokalne podatke in naložite začetno stran</a></li>
      </ul>
    `,
  },

  mapCtxMenu: {
    centerMap: 'Centriraj zemljevid sem',
    measurePosition: 'Poišči koordinate in nadmorsko višino',
    addPoint: 'Dodaj sem točko',
    startLine: 'Začni tukaj risati črto ali meriti',
    queryFeatures: 'Poizvedi po bližnjih objektih',
    showPhotos: 'Pokaži bližnje fotografije',
    weatherForecast: 'Vremenska napoved',
  },

  errorStatus: {
    100: 'Nadaljuj',
    101: 'Preklapljanje protokolov',
    102: 'Obdelava',
    103: 'Zgodnji namigi',
    200: 'OK',
    201: 'Ustvarjeno',
    202: 'Sprejeto',
    203: 'Neavtoritativne informacije',
    204: 'Brez vsebine',
    205: 'Ponastavi vsebino',
    206: 'Delna vsebina',
    207: 'Več stanj',
    208: 'Že poročano',
    226: 'IM uporabljen',
    300: 'Več možnosti',
    301: 'Trajno premaknjeno',
    302: 'Najdeno',
    303: 'Glej drugo',
    304: 'Ni spremenjeno',
    305: 'Uporabi proxy',
    306: 'Zamenjaj proxy',
    307: 'Začasna preusmeritev',
    308: 'Trajna preusmeritev',
    400: 'Napačna zahteva',
    401: 'Nepooblaščeno',
    402: 'Zahtevano plačilo',
    403: 'Prepovedano',
    404: 'Ni najdeno',
    405: 'Metoda ni dovoljena',
    406: 'Nesprejemljivo',
    407: 'Zahtevana avtentikacija proxyja',
    408: 'Časovna omejitev zahteve',
    409: 'Konflikt',
    410: 'Odstranjeno',
    411: 'Zahtevana dolžina',
    412: 'Predpogoj ni izpolnjen',
    413: 'Prevelika vsebina',
    414: 'URI predolg',
    415: 'Nepodprt tip medija',
    416: 'Obsega ni mogoče izpolniti',
    417: 'Pričakovanje ni izpolnjeno',
    418: 'Sem čajnik',
    421: 'Napačno usmerjena zahteva',
    422: 'Neobdelljiva entiteta',
    423: 'Zaklenjeno',
    424: 'Odvisnost ni uspela',
    425: 'Prezgodaj',
    426: 'Zahtevana nadgradnja',
    428: 'Zahtevan predpogoj',
    429: 'Preveč zahtev',
    431: 'Polja glave zahteve so prevelika',
    451: 'Nedostopno iz pravnih razlogov',
    500: 'Notranja napaka strežnika',
    501: 'Ni implementirano',
    502: 'Napačen prehod',
    503: 'Storitev ni na voljo',
    504: 'Časovna omejitev prehoda',
    505: 'Različica HTTP ni podprta',
    506: 'Variant se tudi pogaja',
    507: 'Nezadostno shranjevanje',
    508: 'Zaznana zanka',
    510: 'Ni razširjeno',
    511: 'Zahtevana omrežna avtentikacija',
  },
  gpu: {
    lost: 'Naprava GPU je bila izgubljena: ',
    noAdapter: 'Adapter WebGPU v tem brskalniku ni na voljo.',
    notSupported: 'WebGPU v tem brskalniku ni podprt.',
    errorRequestingDevice: 'Naprave GPU ni bilo mogoče ustvariti: ',
    other: 'Napaka pri izrisu: ',
  },
};

export default messages;
