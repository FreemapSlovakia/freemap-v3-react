import { MaptilerAttribution } from '@app/components/MaptilerAttribution.js';
import { CookiesConsentText } from '@features/auth/components/CookiesConsentText.js';
import { CookieConsent } from '@features/cookieConsent/components/CookieConsent.js';
import { Attribution } from '@shared/components/Attribution.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import shared from './hu-shared.js';
import { addError, type Messages } from './messagesInterface.js';

const masl = 'm\xa0tszf.'; // méter a tengerszint fölött;

const getErrorMarkup = (ticketId?: string) => `
<h1>Alkalmazáshiba</h1>
<p>
  ${
    ticketId
      ? `A hiba automatikusan be lett jelentve, és a következő jegyazonosítót (Ticked ID) kapta: <b>${ticketId}</b>.`
      : ''
  }
  A hibát Ön is bejelentheti a <a href="https://github.com/FreemapSlovakia/freemap-v3-react/issues/new" target="_blank" rel="noopener noreferrer">GitHubon</a>,
  vagy végső esetben elküldheti nekünk az adatokat e-mailen: <a href="mailto:freemap@freemap.sk?subject=Nahlásenie%20chyby%20na%20www.freemap.sk">freemap@freemap.sk</a>.
</p>
<p>
  Köszönjük!
</p>`;

const outdoorMap = 'Outdoor';

const messages: DeepPartialWithRequiredObjects<Messages> = {
  general: {
    cancelAutoClose: 'Automatikus bezárás megszakítása',
    iso: 'hu_HU',
    elevationProfile: 'Magassági profil',
    save: 'Mentés',
    cancel: 'Mégse',
    modify: 'Módosítás',
    delete: 'Törlés',
    remove: 'Eltávolítás',
    close: 'Bezárás',
    collapse: 'Összecsukás',
    expand: 'Kibontás',
    showMore: 'Továbbiak',
    apply: 'Alkalmaz',
    exitFullscreen: 'Kilépés a teljes képernyős módból',
    fullscreen: 'Teljes képernyő',
    yes: 'Igen',
    no: 'Nem',
    masl,
    viewpoint: 'Megfigyelési pont',
    eyeHeight: 'Szemmagasság',
    eyeHeightHint:
      'Milyen magasan áll a talaj felett — kilátó vagy drón, nem a tengerszint feletti magasság.',
    maxVisibleDistance: 'Legnagyobb látótávolság',
    info: 'Információk',
    terrain: {
      bareEarth:
        'A domborzatmodell csupasz föld: erdők és épületek nincsenek benne, így az a terep, amelyet egy erdő eltakarna, szabadnak számít. Messze ez a legnagyobb hibaforrás.',
      coverage:
        'A részletesség országonként eltér. Ahol van országos lézerszkennelt modell, ott a közeli terep éles; máshol egy globális, 30 m-es modell felel.',
    },
    copyCode: 'Kód másolása',
    markdown: {
      write: 'Írás',
      preview: 'Előnézet',
      hint: () => (
        <>
          A szöveg{' '}
          <a
            href="https://commonmark.org/help/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Markdown
          </a>{' '}
          segítségével formázható.
        </>
      ),
    },
    loading: 'Töltés…',
    placeAway: ({ name, distance }) => `${name}, ${distance} távolságra`,
    ok: 'OK',
    preventShowingAgain: 'Következő alkalommal ne jelenjék meg',
    closeWithoutSaving:
      'Az ablak nem mentett módosításokat tartalmaz. Bezárja?',
    resetToDefaults: 'Alapértékek visszaállítása',
    back: 'Vissza',
    valueRange: ({ min, max }) => (
      <>
        Adjon meg egy értéket {min} és {max} között.
      </>
    ),
    valueAbove: ({ min }) => <>Adjon meg {min}-nél nagyobb értéket.</>,
    invalidUrl: 'Adjon meg egy http:// vagy https:// kezdetű URL-t.',
    internalError: ({ ticketId }) => (
      <span dangerouslySetInnerHTML={{ __html: getErrorMarkup(ticketId) }} />
    ),
    processorError: ({ err }) => addError(messages, 'Alkalmazáshiba', err),
    seconds: 'másodperc',
    minutes: 'perc',
    meters: 'méter',
    createdAt: 'Létrehozva',
    actions: 'Műveletek',
    add: 'Új hozzáadása',
    clear: 'Törlés',
    convertToDrawing: 'Átalakítás rajzzá',
    toggleObjectType:
      'Kattintson az ilyen típusú objektumok megjelenítéséhez vagy elrejtéséhez',
    copyToDrawing: 'Másolás a rajzba',
    copyTo: ({ tool }) => <>Másolás ide: {tool}</>,
    convertAllToDrawing: 'Összes átalakítása rajzzá',
    openIn: ({ what }) => <>Megnyitás itt: {what}</>,
    panoramaFromHere: 'Panoráma innen',
    viewshedFromHere: 'Láthatóság innen',
    toposcopeFromHere: 'Panorámatábla innen',
    lookAtInPanorama: 'Megnézés a panorámában',
    locationActions: 'Műveletek ezzel a hellyel',
    convert: {
      geometry: 'Geometria',
      pointOnly: 'Csak pont',
      fullGeometry: 'Saját geometria',
      label: 'Felirat',
      labelHint:
        'Írja be a {p:name} kulcsot a name nevű tulajdonság kirajzolásához.',
      labelMode: 'Felirat mentése mint',
      preview: 'Előnézet',
      labelTemplate: 'Sablon',
      labelResolved: 'Egyszerű szöveg',
      properties: 'Átvihető tulajdonságok',
      noProperties: 'Nincs mit átvinni.',
      labelKeysKept: 'A feliratban használt tulajdonság mindig átkerül.',
    },
    simplify: {
      title: 'Egyszerűsítés',
      deviation: 'Maximális eltérés',
      none: 'nincs',
      vertices: ({ from, to }) => (
        <>
          Pontok: {from} → {to}
        </>
      ),
    },
    copyUrl: 'URL másolása',
    copyPageUrl: 'Oldal URL-jének másolása',
    savingError: ({ err }) => addError(messages, 'Mentési hiba', err),
    loadError: ({ err }) => addError(messages, 'Betöltési hiba', err),
    deleteError: ({ err }) => addError(messages, 'Törlési hiba', err),
    deleted: 'Törölve.',
    saved: 'Elmentve.',
    visual: 'Megjelenítés',
    drawingTool: 'Rajzeszköz',
    enablePopup:
      'Kérjük, engedélyezze a böngészőben az előugró ablakokat ehhez a webhelyhez.',
    broadcastChannelUnsupported:
      'Ezt a műveletet a böngészője nem támogatja (a BroadcastChannel nem érhető el, pl. privát módban vagy alkalmazásba ágyazott böngészőben). Használjon normál ablakot egy modern böngészőben.',
    export: 'Exportálás',
    expiration: 'Lejárat',
    modifiedAt: 'Módosítva',
    operationError: ({ err }) => addError(messages, 'Műveleti hiba', err),
    copyOk: 'Vágólapra másolva.',
    inAppBrowser:
      'Ez az oldal egy másik alkalmazás beépített böngészőjében van megnyitva, a Freemap-bejelentkezése és -beállításai nélkül. Nyissa meg azon kívül, vagy másolja ki a hivatkozást, és illessze be a telepített Freemap keresőmezőjébe.',
    openInApp: 'Megnyitás az alkalmazásban',
    openInSafari: 'Megnyitás a Safariban',
    copyLink: 'Hivatkozás másolása',
    noCookies: () => (
      <>
        Ez a funkció a{' '}
        <CookiesConsentText>sütik elfogadását</CookiesConsentText> igényli.
      </>
    ),
    name: 'Név',
    icon: 'Ikon',
    iconChoose: 'Ikon kiválasztása…',
    iconNone: 'Nincs ikon',
    iconSearch: 'Ikonok keresése',
    load: 'Betöltés',
    unknown: 'Ismeretlen',
    componentLoadingError:
      'Nem sikerült betölteni a komponenst. Kérjük, ellenőrizze az internetkapcsolatát.',
    offline: 'Nincs internetkapcsolata.',
    offlineUnavailable: 'Internetkapcsolat nélkül nem érhető el.',
    offlineToolUnavailable:
      'Ez az eszköz internetkapcsolat nélkül semmit sem tud betölteni.',
    offlineNotice:
      'Nincs internetkapcsolata, ezért itt semmit sem lehet betölteni vagy elküldeni.',
    connectionError: 'Hiba a szerverhez való csatlakozáskor.',
    experimentalFunction: 'Kísérleti funkció',
    attribution: () => (
      <Attribution unknown="A térkép licence nincs megadva." />
    ),
    unauthenticatedError: 'A funkció használatához előbb jelentkezzen be.',
    confirmation: 'Megerősítés',
    success: 'Kész!',
    privacyPolicy: 'Adatvédelmi irányelvek',
    termsOfService: 'Felhasználási feltételek',
    refundPolicy: 'Visszatérítési szabályzat',
    infoAndLegal: 'Térképinformációk és jogi tudnivalók',
    newOptionText: '%value% hozzáadása',
    noOptionsText: 'Nincs találat: %value%',
    deleteButtonText: '%value% eltávolítása a listáról',
    accept: 'Elfogadás',
    externalService: 'Külső szolgáltatás, használati korlátozásokkal',
    noDrawingTool: 'Kijelölés',
  },

  generic: {
    color: 'Szín',
    size: 'Méret',
    weight: 'Vastagság',
    width: 'Szélesség',
  },

  theme: {
    light: 'Világos mód',
    dark: 'Sötét mód',
    auto: 'Automatikus mód',
  },

  cardinals: {
    n: 'É',
    ne: 'ÉK',
    e: 'K',
    se: 'DK',
    s: 'D',
    sw: 'DNy',
    w: 'Ny',
    nw: 'ÉNy',
  },

  mailWatch: {
    unwatch: 'Az e-mail-értesítések be vannak kapcsolva — kikapcsolás',
    watch: 'Az e-mail-értesítések ki vannak kapcsolva — bekapcsolás',
    disabled: 'Ezek az e-mailek ki vannak kapcsolva a fiókbeállításokban',
    noEmail: 'A fiókjához nem tartozik megerősített e-mail-cím',
    title: 'E-mail-értesítések',
    stopped: ({ kind, title }) =>
      `Nem kap több e-mailt ${title ? `a(z) „${title}” ` : 'erről az '}${{ event: 'eseményről', picture: 'fotóról' }[kind]}.`,
    resumed: ({ kind, title }) =>
      `Ismét kap e-maileket ${title ? `a(z) „${title}” ` : 'erről az '}${{ event: 'eseményről', picture: 'fotóról' }[kind]}.`,
    filterStopped: ({ title }) =>
      `Nem kap több e-mailt az új eseményekről a(z) „${title}” mentett szűrőhöz.`,
    filterResumed: ({ title }) =>
      `Ismét kap e-maileket az új eseményekről a(z) „${title}” mentett szűrőhöz.`,
    filterGone:
      'Ez a mentett szűrő már nem létezik, így több e-mail nem érkezik hozzá.',
    undo: 'Visszavonás',
    stop: 'E-mailek leállítása',
    openEvent: 'Esemény megnyitása',
    openPhoto: 'Fotó megnyitása',
    settings: 'E-mail-beállítások',
    invalid: 'Ez a hivatkozás érvénytelen.',
    gone: (kind) =>
      `${{ event: 'Ez az esemény', picture: 'Ez a fotó' }[kind]} már nem létezik, így több e-mail nem érkezik róla.`,
  },

  comments: {
    none: 'Nincs hozzászólás',
    login: 'Jelentkezzen be, ha hozzá szeretne szólni.',
    placeholder: 'Új hozzászólás',
    add: 'Hozzáadás',
    edited: 'szerkesztve',
    deleted: 'A hozzászólás törölve',
    removedByOwner: {
      event: 'A szervező eltávolította',
      picture: 'A fotó szerzője eltávolította',
    },
    removedByModerator: 'Egy moderátor eltávolította',
    deleteTitle: 'Hozzászólás törlése',
    deleteMessage: 'Törli ezt a hozzászólást? A szövege nem állítható vissza.',
  },

  selections: {
    drawPoints: 'Pont',
    drawLines: 'Vonal',
    drawPolygons: 'Sokszög',
    drawPolygonHole: 'Lyuk a sokszögben',
    tracking: 'Követés',

    linePoint: 'Vonal pontja',

    polygonPoint: 'Poligon pontja',
    objects: 'Objektum (érdekes pont, POI)',
    event: 'Esemény',
  },

  tools: {
    none: 'Eszköz bezárása',
    routePlanner: 'Útvonaltervező',
    objects: 'Objektumok (érdekes pontok, POI-k)',
    photos: 'Fényképek',
    drawPoints: 'Pont rajzolása',
    drawLines: 'Vonal rajzolása',
    drawPolygons: 'Sokszög rajzolása',
    dataViewer: 'Nyomvonalak és adatok',
    changesets: 'Térkép változásai',
    mapDetails: 'Térképadatok',
    tracking: 'Élő követés',
    myMaps: 'Saját térképeim',
    myMap: 'Térképem',
    gpsRecorder: 'GPS-rögzítő',
    toposcope: 'Panorámatábla',
    panorama: 'Panoráma',
  },

  mainMenu: {
    logOut: 'Kijelentkezés',
    logIn: 'Bejelentkezés',
    account: 'Fiók',
    mapFeaturesExport: 'Térképadatok exportja',
    gpsDevicesMapExports: 'Térképek GPS-eszközökhöz',
    embedMap: 'Térkép beágyazása',
    offlineMapExport: 'Offline térképek exportja',
    supportUs: 'A Freemap támogatása',
    help: 'Információk és segítség',
    back: 'Vissza',
    mapLegend: 'Jelmagyarázat',
    contacts: 'Kapcsolat',
    facebook: 'Freemap a Facebookon',
    twitter: 'Freemap a Twitteren',
    youtube: 'Freemap a YouTubeon',
    github: 'Freemap a GitHubon',
    mastodon: 'Freemap a Mastodonon',
    googlePlay: 'Freemap a Google Playen',
    appStore: 'Freemap az App Store-ban',
    automaticLanguage: 'Automatikus',
    mapToDocumentExport: 'Térkép exportja képként/dokumentumként',
    terrainModel: '3D terepmodell',
    wikiLink: 'https://wiki.openstreetmap.org/wiki/Hu:Main_Page',
    status: 'Szolgáltatások állapota',
    language: 'Nyelv',
    manual: 'Kézikönyv',
    title: 'Főmenü',
    osmWiki: 'OpenStreetMap dokumentáció',
  },

  main: {
    title: shared.title,
    description: shared.description,
    clearMap: 'Térképelemek törlése',
    close: 'Bezárás',
    closeTool: 'Eszköz bezárása',
    locateMe: 'Saját pozícióm',
    pickPlacePrompt: 'Kattintson a térképre oda, ahol a hely van',
    placeName: 'A hely neve',
    addPlace: 'Hely hozzáadása',
    locationError: 'Nem sikerült megtalálni a helyzetét.',
    locationNoSignal: 'Még nincs GPS-jel.',
    headingSource: 'Irányjelző',
    headingSources: {
      none: 'Rejtett',
      gps: 'Haladási irány',
      compass: 'Az eszköz iránytűje',
    },
    headingSourceHelp:
      'A haladási irány a GPS-ből származik, és csak mozgás közben látszik. Az eszköz iránytűje állva is működik, de engedélyt igényel, és pontatlan lehet.',
    bearingLine: 'Távolság és irányszög',
    bearingLineHelp:
      'Helymeghatározás közben vonalat rajzol az Ön helyzete és a térkép közepén lévő célkereszt között, a távolság és a helyzetétől a célkeresztig mért irányszög feltüntetésével. Akkor jelenik meg, ha a térképet elhúzza a helyzetétől.',
    compassPermissionDenied: 'Az iránytűhöz való hozzáférés megtagadva.',
    compassUnavailable:
      'Nincsenek iránytűadatok. Lehet, hogy az eszközén nincs iránytű, vagy a hozzáférés blokkolva van.',
    resetNorth: 'Északra fordítás',
    layFlat: 'Döntés megszüntetése',
    showIn3d: 'Megjelenítés 3D-ben',
    compassDrag: 'Húzással forgathatja és döntheti a térképet',
    zoomIn: 'Nagyítás',
    zoomOut: 'Kicsinyítés',

    devInfo: () => (
      <div>
        Ez a Freemap Slovakia tesztverziója. A felhasználói verziót itt találja:{' '}
        <a href="https://www.freemap.sk/">www.freemap.sk</a>.
      </div>
    ),

    copyright: 'Szerzői jog',

    infoBars: {},

    cookieConsent: () => (
      <CookieConsent
        prompt="Egyes funkciók sütiket igényelhetnek."
        local="Helyi beállítások és közösségi hálós bejelentkezés sütijei"
        analytics="Analitikus sütik"
      />
    ),
  },

  search: {
    showMore: 'Több megjelenítése',
    recent: 'Legutóbbi keresések',
    places: 'Saját helyek',
    offlineHint:
      'Internetkapcsolat nélkül csak koordináták, határoló keret, csempeszámok (z/x/y) vagy beillesztett GeoJSON találhatók meg.',
    inProgress: 'Keresés…',
    noResults: 'Nincs találat',
    prompt: 'Adja meg a helyet',
    routeFrom: 'Útvonal innen',
    routeTo: 'Útvonal ide',
    fetchingError: ({ err }) => addError(messages, 'Keresési hiba', err),
    buttonTitle: 'Keresés',
    placeholder: 'Helyek és funkciók keresése',
    findPlace: 'Hely vagy cím keresése',
    result: 'Találat',
    keepOnMap: 'Megtartás a térképen',
    sources: {
      'nominatim-reverse': 'Fordított geokódolás',
      'overpass-nearby': 'Közeli objektumok',
      'overpass-surrounding': 'Tartalmazó objektumok',
      bbox: 'Határoló keret',
      geojson: 'GeoJSON',
      tile: 'Csempe',
      coords: 'Koordináták',
      place: 'Saját hely',
      'nominatim-forward': 'Geokódolás',
      osm: 'OpenStreetMap',
      'wms:': 'WMS',
    },
    osmElementTypes: {
      node: 'Pont',
      way: 'Vonal',
      relation: 'Kapcsolat',
    },
    commands: {
      caption: 'Funkciók',
      keywords: {
        'tool-route-planner':
          'navigáció, útvonaltervező, útvonal, túra, kerékpár',
        'tool-draw-points': 'rajzolás, jelölő, gombostű, jegyzet',
        'tool-draw-lines': 'rajzolás, távolság mérése, hossz, vonalzó',
        'tool-draw-polygons': 'rajzolás, terület mérése, régió',
        'tool-import-file':
          'gpx, kml, kmz, tcx, geojson, importálás, feltöltés, fájl megnyitása',
        'tool-map-details': 'azonosítás, mi van itt, wms',
        'tool-changesets':
          'osm szerkesztések, változtatáscsomagok, szerkesztők',
        'tool-tracking':
          'helyzet megosztása, eszköz követése, valós idejű, tracking',
        'tool-toposcope': 'csúcsok, hegyek, horizont, toposzkóp, toposcope',
        'tool-panorama': '360, kilátás, csúcsok, horizont, terep',
        'tool-gps-recorder': 'nyomvonal rögzítése, naplózó, felvétel',
        'modal-account': 'profil, fiókom, beállítások, kijelentkezés',
        'modal-login': 'bejelentkezés, fiók',
        'modal-my-maps': 'mentett térképek, térkép mentése, térkép megosztása',
        'modal-map-features-export': 'export, gpx, geojson, adatok letöltése',
        'modal-map-to-document-export':
          'export, nyomtatás, pdf, png, jpeg, webp, svg, kép, poszter',
        'modal-terrain-model':
          '3d nyomtatás, stl, nyomtató, dombormű, domborzat, terep, magasság, hegyek',
        'modal-offline-map-export':
          'export, offline, csempék letöltése, mbtiles, sd kártya',
        'modal-embed': 'iframe, beágyazás, weboldal, html kód',
        'modal-support-us': 'adományozás, támogatás, pénz',
        'modal-legend': 'jelmagyarázat, jelek, szimbólumok',
        'modal-manual': 'súgó, segítség, útmutató, dokumentáció, help',
        'modal-about':
          'kapcsolat, e-mail, visszajelzés, bejelentés, hiba, probléma, bug, mobilalkalmazás',
        'modal-map-manager':
          'telepített térképek, elérhető térképek, térképtár, katalógus, telepítés, eltávolítás, térképek hozzáadása, további térképek, rétegek beállítása, rétegek, térképek kezelése, eszköztár, menü, átlátszóság, gyorsbillentyű, egyéni térképek, saját térkép, wms, tms, térképforrás hozzáadása',
        'modal-offline-maps': 'letöltött térképek, tárhely',
        'modal-browse-cache': 'gyorsítótár, csempék, tárhely',
        'modal-map-preferences':
          'beállítások, opciók, fedvény átlátszósága, nevek nyelve, idegen nevek, átírás',
        'modal-elevation-settings':
          'magassági profil, tengerszint feletti magasság, diagram',
        'clear-map-features': 'összes törlése, törlés, térkép visszaállítása',
        'weather-forecast':
          'meteo, hőmérséklet, eső, hó, szél, vihar, forecast',
        'layer-X': 'túrázás, kerékpározás, síelés, lovaglás, freemap',
        'layer-XK': 'turistautak, jelzések, kst',
        'layer-O': 'osm, mapnik, alap',
        'layer-S': 'műhold, ortofotó, légifotó',
        'layer-J1': 'műhold, ortofotó, légifotó',
        'layer-J2': 'műhold, ortofotó, légifotó',
        'layer-J3': 'műhold, ortofotó, légifotó',
        'layer-d': 'tömegközlekedés, buszok, vonatok, menetrendek',
        'layer-I': 'képek, galéria, fotók',
        'layer-A':
          'események, rendezvény, kirándulás, túra, találkozó, naptár, events',
        'layer-w': 'wiki, cikkek',
        'layer-n':
          'openstreetmap, notes, hibák, bejelentések, térképezés, jegyzet',
        'layer-R': 'időjárás, eső, csapadék, vihar, előrejelzés',
        'layer-v': 'kilátás, láthatósági elemzés, rálátás, terep',
        'layer-7': 'domborzatárnyékolás, relief, terep, magasság, lidar',
        'layer-h':
          'domborzatárnyékolás, relief, terep, magasság, lejtő, kitettség, inverzió',
        'layer-c': 'szín, üres, háttér, egyszínű, színezés, kitöltés',
        'layer-l1': 'erdei utak, nlc',
        'layer-l2': 'erdei utak, nlc',
        'layer-FL': 'vektoros, openmaptiles, utcák',
        'layer-FP': 'vektoros, openmaptiles, világos, szürke, alaptérkép',
        'layer-FD': 'vektoros, openmaptiles, sötét, éjszakai, fekete',
        'layer-UC': 'vektoros, shortbread, utcák',
        'layer-UG': 'vektoros, shortbread, szürke, világos, alaptérkép',
        'layer-UD': 'vektoros, shortbread, sötét, éjszakai',
        'layer-VO': 'vektoros',
        'layer-VS': 'vektoros',
        'layer-VD': 'vektoros',
        'layer-VT': 'vektoros',
        'layer-WDZ': 'fák, erdő, fafajok',
        'layer-WLT': 'erdő, erdőtípusok',
        'layer-WGE': 'geológia, kőzetek',
        'layer-WKA': 'telkek, kataszter, földhivatal',
        'layer-wka': 'telkek, kataszter, földhivatal',
        'layer-xs': 'sac, alpesi, fedvény',
        'layer-xq': 'smoothness, útállapot, kátyú, göröngyös, fedvény',
        'layer-xm': 'hegyikerékpár, singletrack, enduro, lejtmenet, fedvény',
        'layer-xh': 'túrázás, túraútvonal, jelzés, útjelző, fedvény',
        'layer-xb': 'kerékpár, bicikli, mtb, útvonal, fedvény',
        'layer-xl': 'sí, sífutás, útvonal, fedvény',
        'layer-xr': 'lovaglás, ló, útvonal, fedvény',
        'layer-xa': 'hibrid, műhold, légifotó, ortofotó, feliratok, fedvény',
        'layer-xc':
          'szintvonal, izovonal, magasság, domborzat, contours, fedvény',
        'layer-WHC': 'vízkémia, hidrológia',
        'manual-getting-started': 'alapok, bevezetés, első lépések, súgó',
        'manual-shortcuts': 'billentyűzet, billentyűk, gyorsbillentyűk',
        'manual-search':
          'súgó, útmutató, keresés, keres, koordináták, cím, hely, megtartás a térképen',
        'manual-osm-notes':
          'súgó, útmutató, jegyzet, bejelentés, hiba, openstreetmap, josm, id',
        'manual-route-planner':
          'súgó, útmutató, navigáció, útvonal, útvonaltervezés, köztes pontok',
        'manual-maps':
          'súgó, útmutató, rétegek, alaptérkép, fedvény, térképkezelő, könyvtár, telepítés, előbeállítás, jelmagyarázat, átlátszóság',
        'manual-custom-maps':
          'súgó, útmutató, saját térkép, wms, tms, csempe url, térkép hozzáadása',
        'manual-shading':
          'súgó, útmutató, árnyékolás, domborzatárnyékolás, relief, terep, lidar, dem',
        'manual-weather-radar':
          'súgó, útmutató, eső, csapadék, időjárás, előrejelzés, vihar, animáció',
        'manual-panorama':
          'súgó, útmutató, 360, kilátás, csúcsok, horizont, látóhatár, terep',
        'manual-viewshed':
          'súgó, útmutató, láthatóság, rálátás, kilátás, mi látszik innen',
        'manual-toposcope':
          'súgó, útmutató, panorámatábla, csúcsok, hegyek, toposzkóp, nyomtatás',
        'manual-map-export':
          'súgó, útmutató, nyomtatás, pdf, png, svg, jpeg, webp, kép, poszter, térkép exportálása',
        'manual-objects':
          'súgó, útmutató, poi, érdekes pontok, helyek, kategóriák, objektumok, osm',
        'manual-map-details':
          'súgó, útmutató, mi van itt, részletek, elemek, osm elem, előzmények, wms',
        'manual-changesets':
          'súgó, útmutató, osm szerkesztések, módosításcsomagok, térképezők, hozzájárulások',
        'manual-my-maps':
          'súgó, útmutató, mentett térképek, térkép mentése, térkép megosztása, fiók, nem mentett',
        'manual-account':
          'súgó, útmutató, bejelentkezés, kijelentkezés, profil, token, api kulcs, fiók törlése',
        'manual-gps-recorder':
          'súgó, útmutató, nyomvonal rögzítése, rögzítés, logger, android, háttérben',
        'manual-ai':
          'súgó, útmutató, ai, mi, mesterséges intelligencia, chatgpt, claude, gemini, asszisztens, ágens, webmcp, llms.txt',
        'manual-drawing':
          'súgó, útmutató, mérés, távolság, terület, vonal, sokszög, poligon, pont',
        'manual-tracks':
          'súgó, útmutató, gpx, kml, nyomvonal, import, magassági profil, színezés, export',
        'manual-photos':
          'súgó, útmutató, fotók, képek, galéria, fényképek feltöltése',
        'manual-tracking':
          'súgó, útmutató, követés, élő követés, helymegosztás, eszköz beállítása, locus, osmand',
        'manual-offline':
          'súgó, útmutató, térképek letöltése, kapcsolat nélkül, gyorsítótár, offline',
        'manual-devices':
          'súgó, útmutató, garmin, locus, oruxmaps, geocaching, beágyazás, embed, megnyitás alkalmazásban',
        'manual-premium':
          'súgó, előfizetés, ár, fizetés, kreditek, vásárlás, hirdetések, lemondás, visszatérítés, prémium',
        'manual-about':
          'openstreetmap, osm, egyesület, közösség, térképezés, hozzájárulás, licenc, forrásmegjelölés, copyright, szerzői jog, kereskedelmi felhasználás',
        'manual-events':
          'súgó, esemény, kirándulás, túra, program, klub, naptár, érdeklődés, részvétel, szervező',
        'manual-terrain-model':
          'súgó, 3d nyomtatás, nyomtatás, nyomtató, stl, 3mf, domborzat, domborzati modell, terepmodell, bambu',
        'manual-weather-forecast':
          'súgó, meteo, időjárás, hőmérséklet, hó, szél, széllökés, felhőzet, zivatar, óránkénti',
        'view-north':
          'iránytű, forgatás, elforgatás, tájolás, azimut, forgatás visszaállítása, rotate',
        'view-flat': 'dőlés, 2d, felülnézet, kiegyenesítés, tilt',
        'view-3d':
          'döntés, perspektíva, domborzat, terep, hegyek, magasság, túlzás, 3d modell, tilt',
        'view-globe': 'glóbusz, világ, vetület, sík térkép, globe',
      },
    },
  },

  mapLayers: {
    lookupStyle: 'Találat stílusa',
    resetApp: 'Alkalmazás visszaállítása',
    resetAppConfirm:
      'Visszaállítja az alkalmazás összes beállítását az alapértékekre és újratölti az oldalt? Ki lesz jelentkeztetve.',
    layers: 'Térképrétegek',
    photoFilterWarning: 'A fényképszűrés aktív',
    eventFilterWarning: 'Az eseményszűrés aktív',
    minZoomWarning: (minZoom) => `A ${minZoom} nagyítási szinttől látható`,
    outsideViewWarning: 'A jelenlegi nézet ezen a térképen kívül esik',
    offlineWarning: 'Ez a térkép nincs elmentve offline használatra',

    letters: {
      S: 'Légifelvétel',
      J1: 'Légifelvétel (2017-2019)',
      J2: 'Légifelvétel (2020-2022)',
      J3: 'Légifelvétel (2022-2023)',
      O: 'OpenStreetMap',
      d: 'Tömegközlekedés',
      X: outdoorMap,
      XK: 'KST turistautak',
      I: 'Fényképek',
      l1: 'Erdészeti utak NLC (2017)',
      l2: 'Erdészeti utak NLC',
      w: 'Wikipedia',
      n: 'OSM-jegyzetek',
      R: 'Csapadékradar',
      v: 'Láthatóság',
      '7': 'Részletes terepárnyékolás',

      VO: 'OpenStreetMap vektoros',
      VS: 'Utcák vektoros',
      VD: 'Dataviz vektoros',
      VT: 'Outdoor vektoros',

      h: 'Paraméteres terepárnyékolás',
      c: 'Egyszínű felület',
      M: 'Wikimedia Commons fotók',
      WDZ: 'Faállomány-összetétel',
      WLT: 'Erdőtípusok',
      WGE: 'Geológiai',
      WKA: 'Kataszter',
      wka: 'Kataszter',
      xs: 'Ösvények nehézsége',
      xq: 'Útburkolat minősége',
      xm: 'MTB nehézség',
      xh: 'Turistautak',
      xb: 'Kerékpárutak',
      xl: 'Síútvonalak',
      xr: 'Lovaglóútvonalak',
      xa: 'Outdoor-térkép háttér nélkül',
      xc: 'Szintvonalak',
      WHC: 'Hidrokémiai',
      A: 'Események',
    },

    terrainModels: 'domborzatmodellek',
    type: {
      map: 'térkép',
      data: 'adatok',
      photos: 'képek',
      routing: 'útvonaltervezés',
    },

    attr: {
      osmData: '©\xa0OpenStreetMap közreműködők',
      fixTheMap: 'térképhiba jelentése',
      maptiler: (
        <MaptilerAttribution
          tilesFrom="Vektorcsempék innen:"
          hostedBy="hosztolva:"
        />
      ),
      photosCc: 'különböző Creative Commons licencek',
    },
    showAll: 'Összes térkép megjelenítése',
    filterMaps: 'Térképek szűrése',
    noMapsFound: 'Nem található térkép',
    settings: 'Térképek kezelése',
    switch: 'Térképek',
    interactiveLayerWarning: 'Az adatréteg rejtve van',
    customBase: 'Egyéni térkép',
    newCustomMap: 'Új egyéni térkép',
    activate: 'Aktiválás',
    base: 'Alaprétegek',
    overlay: 'Fedőrétegek',
    url: 'URL sablon',
    minZoom: 'Minimális nagyítás',
    maxNativeZoom: 'Maximális natív nagyítás',
    extraScales: 'Extra felbontások',
    scaleWithDpi: 'Méretezés DPI alapján',
    tiled: 'Betöltés csempékben',
    tiledHelp:
      'A WMS alapértelmezés szerint a teljes nézetről egyetlen képként töltődik be: egy kérés több tucat helyett, és a feliratokat nem vágja el a csempék határa. A csempéket olyan kiszolgálóhoz kapcsolja be, amely korlátozza a kép méretét vagy gyorsítótárazza a csempéket — cserébe nézetenként sok kérés indul.',
    preferences: 'Térkép beállításai',
    brightness: 'Térkép fényereje',
    featuresOpacity: 'Adatréteg átlátszósága',
    maxZoom: 'Maximális nagyítás',
    zoomSnap: 'Nagyítási lépték',
    zoomSnapFree: 'Szabad',
    terrain3dExaggeration: 'Túlzás',
    terrain3dModel: '3D modell',
    terrain3dModelNone: 'Nincs',
    terrain3dModelNoneHint: 'Domborzat nélkül: a megdöntött térkép sík marad.',
    terrain3dModelTerrain: 'Terep',
    terrain3dModelTerrainHint: 'A csupasz terep, mindenhol.',
    terrain3dModelSurface: 'Felszín',
    terrain3dModelSurfaceHint:
      'A felszín erdővel és épületekkel Szlovákiában, máshol a csupasz terep.',
    globe: 'Földgömb',
    globeHelp:
      'Kis nagyításnál a világ földgömbként jelenik meg; ráközelítve a térkép síkká válik.',
    zoomSnapWhen:
      'Csak raszteres térképeknél; a vektoros térképek, a 3D és a földgömb szabadon nagyítható.',
    prefSections: {
      controls: 'Vezérlés',
      display: 'Megjelenítés',
      labels: 'Vektoros térképek feliratai',
      location: 'Helyzet',
    },
    dragRotation: 'Forgatás a jobb egérgombbal',
    dragRotationHints: {
      linear: 'Jobbra húzva a nézet jobbra fordul, bárhol van a mutató.',
      circular:
        'A térkép a képernyő közepe körül követi a mutatót, ezért a közép fölött ellenkező irányba fordul.',
      pointer:
        'Jobbra húzva a nézet jobbra fordul, és a húzás kezdőpontja a helyén marad.',
    },
    dragRotations: {
      linear: 'Egyenletesen',
      circular: 'Kerékként',
      pointer: 'A mutató körül',
    },
    zoomSnapHelp:
      'A legkisebb nagyításváltozás, amelyen az egérgörgővel, csippentéssel és területkijelöléssel végzett nagyítás megállhat: az 1 egész szinteken tart, a Szabad bárhol megáll. A + és – mindig a következő egész szintre lép.',
    forcedScale: 'Kényszerített felbontás',
    resolutionScale: 'Felbontás skála',
    resolutionScaleAuto: 'Automatikus (eszköz alapértelmezett)',
    resolutionScaleHelp:
      'Szimulálja a kijelző pixelsűrűségét. Befolyásolja, hogy melyik csempe-változat töltődik be. Ha egy réteg nem kínálja a kért változatot, helyette a legmagasabb elérhető kerül felhasználásra.',
    pixelExact: 'Pixelpontos csempék',
    pixelExactHelp:
      'A csempe minden pixele pontosan egy képernyőpixelre esik, így a csempék törtszámú pixelarányú kijelzőn (pl. 1,25 vagy 1,75) is élesek maradnak. A térkép ekkor kissé nagyobbnak vagy kisebbnek látszik. Felülírja a felbontási skálát, és azokon a nagyítási szinteken pontos, ahová a nagyítási lépték érkezik.',
    featureScale: 'Elemek mérete',
    featureScaleHelp:
      'Megnöveli a megjelenített feliratokat és vonalakat. Nincs hatással a műholdas, árnyékolt és WMS rétegekre.',
    featureScaleVector: 'Vektoros térképek:',
    featureScaleRaster: 'Raszteres térképek:',
    background: 'Térkép háttere',
    backgroundHelp:
      'Ott látszik, ahol egyik réteg sem rajzol: alaptérkép nélkül, olyan alaptérkép mellett, amely csak a világ egy részét fedi le vagy átlátszó, és ahol a csempék még töltődnek.',
    backgroundCheckerboard: 'Sakktáblaminta',
    labels: {
      language: 'Nyelv',
      languageHelp:
        'A nevek a választott nyelven jelennek meg, ha ezen a nyelven szerepelnek az OpenStreetMapben.',
      app: 'Az alkalmazás nyelve',
      local: 'Helyi nevek',
      latin: 'Latin betűk más írás helyett',
      latinHelp: (
        <>
          Latin betűs nevek megjelenítése, ha szerepelnek az OpenStreetMapben, a
          választott nyelven nincs név, és a helyi név olyan írással van,
          amelyet a választott nyelv nem használ. Például: <i>Αγρίνιο</i>{' '}
          helyett <i>Agrinio</i>
        </>
      ),
      both: 'Helyi nevek is',
      bothHelp: (
        <>
          A helyi név megjelenítése is, ha eltér. Például: <i>Bécs, Wien</i>
        </>
      ),
    },
    layer: {
      layer: 'Réteg',
      base: 'Alap',
      overlay: 'Átfedő',
    },
    showMore: 'További térképek megjelenítése',
    mapManager: 'Térképkezelő',
    installedMaps: 'Telepített térképek',
    availableMaps: 'Elérhető térképek',
    allMatchesInManager: 'Minden találat a térképkezelőben',
    technologies: {
      tile: 'Képcsempék (TMS, XYZ)',
      maplibre: 'Vektor (MapLibre)',
      wms: 'WMS',
      parametricShading: 'Paraméteres árnyékolás',
      color: 'Szín',
    },
    technology: 'Típus',
    loadWmsLayers: 'Rétegek betöltése',
    serverNotResponding: ({ name }) => (
      <>
        A(z) <b>{name}</b> térkép kiszolgálója nem válaszol.
      </>
    ),
    noWebGl:
      'A térkép nem jeleníthető meg, mert a WebGL2 nem érhető el ebben a böngészőben. Kapcsolja be a grafikus (hardveres) gyorsítást a böngésző beállításaiban, vagy frissítse a böngészőt, majd töltse be újra az oldalt.',
    offlineMaps: 'Offline térképek',
    browseCache: 'Gyorsítótárazás böngészés közben',
    legacy: 'elavult',
    legacyMapWarning: ({ from, to }) => (
      <>
        A megjelenített térkép <b>{messages.mapLayers.letters[from]}</b>{' '}
        elavult. Átvált a modern <b>{messages.mapLayers.letters[to]}</b>?
      </>
    ),
    layersPanel: 'Térképrétegek',
  },

  elevationChart: {
    distance: 'Távolság [km]',
    ele: `Magasság [${masl}]`,
    fetchError: ({ err }) =>
      addError(
        messages,
        'Hiba történt a magasságiprofil-adatok lekérésénél',
        err,
      ),
    settings: 'Magasság beállításai',
    settingsHelp:
      'Az első két beállítás a terepmodellt korrigálja, ezért mindenhol érvényes, ahol a magasság abból származik: tervezett útvonalaknál, rajzolt vonalaknál és méréseknél, valamint olyan importált nyomvonalaknál, amelyek magasságát a kiszolgálóról cserélte le. A rögzített tengerszint feletti magasság — élő nyomkövetés, vagy rögzített formában megtartott nyomvonal — érintetlen marad. Az exportált fájlok mindig megtartják a saját magasságukat.',
    windowOff: 'ki',
    windowWholeLine: 'teljes vonal',
    despike: 'Tüskék eltávolítása',
    despikeHelp:
      'Ha egy utat néhány méterrel az általa leírt úttest mellé rajzoltak, a terepmodell a mellette lévő rézsű vagy sziklafal magasságát adja vissza. Az ennek felénél keskenyebb tüskék eltűnnek, a profil pedig enyhén lekerekedik; a szélesebbek megmaradnak, mert valódi terepet jelentenek. A nulla kikapcsolja.',
    ditchFill: 'Terepmodell-árkok feltöltése',
    ditchFillHelp:
      'A részletes nemzeti terepmodellek, amelyek egyes országokban érhetők el, rendszerint hidrológiai szempontból vannak igazítva: minden áteresznél árkot vágnak az úton keresztül. Az ennél keskenyebb mélyedések feltöltődnek; a szélesebbek megmaradnak, mert valódi terepet jelentenek. A nulla kikapcsolja, és ott, ahol a globális modell van használatban, semmit sem változtat.',
    gradeWindow: 'Meredekség ablaka',
    gradeWindowHelp:
      'Ha a magassági profilra mutat, a hely megjelenik a térképen, az ottani meredekséggel együtt. A meredekség az adott pont körüli, ilyen hosszú szakaszra átlagolódik, hogy néhány méternyi GPS-zaj ne tűnjön falnak. A nulla a profil szomszédos pontjai között méri.',
  },

  errorCatcher: {
    html: (ticketId) => `${getErrorMarkup(ticketId)}
      <p>
        Megpróbálhatja a következőket:
      </p>
      <ul>
        <li><a href="">újra betölti a legutóbbi oldalt</a></li>
        <li><a href="/">betölti a kezdőoldalt</a></li>
        <li><a href="/#reset-local-storage">törli a helyi adatokat és betölti a kezdőoldalt</a></li>
      </ul>
    `,
  },

  mapCtxMenu: {
    centerMap: 'Térkép középre helyezése ide',
    measurePosition: 'Koordináták és magasság lekérdezése',
    addPoint: 'Pont hozzáadása ide',
    startLine: 'Vonal vagy mérés indítása innen',
    queryFeatures: 'Részletek lekérdezése a közelben',
    showPhotos: 'Közeli fotók megjelenítése',
    weatherForecast: 'Időjárás-előrejelzés',
  },

  errorStatus: {
    100: 'Folytatás',
    101: 'Protokollok váltása',
    102: 'Feldolgozás',
    103: 'Előzetes válasz',
    200: 'OK',
    201: 'Létrehozva',
    202: 'Elfogadva',
    203: 'Nem hitelesített információ',
    204: 'Nincs tartalom',
    205: 'Tartalom visszaállítása',
    206: 'Részleges tartalom',
    207: 'Több állapotú',
    208: 'Már jelentett',
    226: 'IM használt',
    300: 'Több választás',
    301: 'Állandóan átirányítva',
    302: 'Találat',
    303: 'Másikra mutat',
    304: 'Nem módosult',
    305: 'Proxy használata szükséges',
    306: 'Proxy váltás',
    307: 'Ideiglenes átirányítás',
    308: 'Végleges átirányítás',
    400: 'Rossz kérés',
    401: 'Hitelesítés szükséges',
    402: 'Fizetés szükséges',
    403: 'Tiltott',
    404: 'Nem található',
    405: 'Nem engedélyezett módszer',
    406: 'Nem elfogadható',
    407: 'Proxy hitelesítés szükséges',
    408: 'Kérés időtúllépése',
    409: 'Ütközés',
    410: 'Elveszett',
    411: 'Hossz szükséges',
    412: 'Előfeltétel sikertelen',
    413: 'Túl nagy terhelés',
    414: 'URI túl hosszú',
    415: 'Nem támogatott médium típus',
    416: 'Kérelmezett tartomány nem elérhető',
    417: 'Elvárás sikertelen',
    418: 'Én egy teáskanna vagyok',
    421: 'Rosszul irányított kérés',
    422: 'Feldolgozhatatlan entitás',
    423: 'Zárolva',
    424: 'Függőség hibája',
    425: 'Túl korai',
    426: 'Frissítés szükséges',
    428: 'Előfeltétel szükséges',
    429: 'Túl sok kérés',
    431: 'Túl nagy kérés fejléc',
    451: 'Jogi okok miatt nem elérhető',
    500: 'Szerver belső hibája',
    501: 'Nem implementált',
    502: 'Rossz átjáró',
    503: 'Szolgáltatás nem elérhető',
    504: 'Átjáró időtúllépése',
    505: 'HTTP verzió nem támogatott',
    506: 'Változat tárgyalás',
    507: 'Nem elegendő tárolókapacitás',
    508: 'Végtelen hurok észlelve',
    510: 'Nem bővített',
    511: 'Hálózati hitelesítés szükséges',
  },
  gpu: {
    lost: 'A GPU eszköz elveszett: ',
    noAdapter: 'A WebGPU adapter nem érhető el ebben a böngészőben.',
    notSupported: 'A WebGPU nem támogatott ebben a böngészőben.',
    errorRequestingDevice: 'Nem sikerült létrehozni a GPU eszközt: ',
    other: 'Hiba a megjelenítés során: ',
  },
};

export default messages;
