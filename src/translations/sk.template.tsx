import { MaptilerAttribution } from '@app/components/MaptilerAttribution.js';
import { CookiesConsentText } from '@features/auth/components/CookiesConsentText.js';
import { CookieConsent } from '@features/cookieConsent/components/CookieConsent.js';
import { Attribution } from '@shared/components/Attribution.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError, type Messages } from './messagesInterface.js';
import shared from './sk-shared.js';

const masl = 'm\xa0n.\xa0m.';

const getErrorMarkup = (ticketId?: string) => `<h1>Chyba aplikácie</h1>
<p>
  ${
    ticketId
      ? `Chyba nám bola automaticky nahlásená pod ID <b>${ticketId}</b>.`
      : ''
  }
  Chybu môžete nahlásiť ${
    ticketId ? 'aj ' : ''
  }na <a href="https://github.com/FreemapSlovakia/freemap-v3-react/issues/new" target="_blank" rel="noopener noreferrer">GitHub</a>,
  prípadne nám môžete poslať podrobnosti na <a href="mailto:freemap@freemap.sk?subject=Nahlásenie%20chyby%20na%20www.freemap.sk">freemap@freemap.sk</a>.
</p>
<p>
  Ďakujeme.
</p>`;

const outdoorMap = 'Outdoorová';

const messages: DeepPartialWithRequiredObjects<Messages> = {
  general: {
    iso: 'sk_SK',
    elevationProfile: 'Výškový profil',
    save: 'Uložiť',
    cancel: 'Zrušiť',
    modify: 'Upraviť',
    delete: 'Zmazať',
    remove: 'Odstrániť',
    close: 'Zavrieť',
    cancelAutoClose: 'Zrušiť automatické zatvorenie',
    collapse: 'Zbaliť',
    expand: 'Rozbaliť',
    showMore: 'Zobraziť viac',
    apply: 'Použiť',
    exitFullscreen: 'Zrušiť zobrazenie na celú obrazovku',
    fullscreen: 'Na celú obrazovku',
    yes: 'Áno',
    no: 'Nie',
    masl,
    viewpoint: 'Stanovisko',
    eyeHeight: 'Výška očí',
    eyeHeightHint:
      'Ako vysoko nad zemou stojíte — rozhľadňa či dron, nie nadmorská výška.',
    maxVisibleDistance: 'Max. viditeľná vzdialenosť',
    info: 'Informácie',
    terrain: {
      bareEarth:
        'Model terénu je holá zem: lesy ani budovy v ňom nie sú, takže terén, ktorý by les zakryl, sa berie ako voľný. Toto je zďaleka najväčší zdroj odchýlok.',
      coverage:
        'Podrobnosť sa líši podľa krajiny. Kde existuje národný laserový model, je blízke okolie ostré; inde odpovedá globálny 30 m model.',
    },
    copyCode: 'Skopírovať kód',
    markdown: {
      write: 'Písať',
      preview: 'Náhľad',
      hint: () => (
        <>
          Text môžete formátovať pomocou{' '}
          <a
            href="https://commonmark.org/help/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Markdownu
          </a>
          .
        </>
      ),
    },
    loading: 'Načítavam…',
    placeAway: ({ name, distance }) => `${name}, ${distance} odtiaľto`,
    ok: 'OK',
    preventShowingAgain: 'Už viac nezobrazovať',
    closeWithoutSaving: 'Zavrieť okno bez uloženia zmien?',
    resetToDefaults: 'Obnoviť predvolené',
    back: 'Späť',
    valueRange: ({ min, max }) => (
      <>
        Zadajte hodnotu medzi {min} a {max}.
      </>
    ),
    valueAbove: ({ min }) => <>Zadajte hodnotu väčšiu ako {min}.</>,
    invalidUrl: 'Zadajte URL začínajúcu na http:// alebo https://.',
    internalError: ({ ticketId }) => (
      <span dangerouslySetInnerHTML={{ __html: getErrorMarkup(ticketId) }} />
    ),
    processorError: ({ err }) => addError(messages, 'Chyba aplikácie', err),
    seconds: 'sekundy',
    minutes: 'minúty',
    meters: 'metre',
    createdAt: 'Vytvorené',
    modifiedAt: 'Zmenené',
    actions: 'Možnosti',
    add: 'Pridať nové',
    clear: 'Vyčistiť',
    convertToDrawing: 'Skonvertovať na kreslenie',
    toggleObjectType: 'Kliknutím zobrazíte alebo skryjete objekty tohto typu',
    copyToDrawing: 'Kopírovať do kreslenia',
    copyTo: ({ tool }) => <>Kopírovať do nástroja {tool}</>,
    convertAllToDrawing: 'Skonvertovať všetko na kreslenie',
    openIn: ({ what }) => <>Otvoriť v {what}</>,
    panoramaFromHere: 'Panoráma odtiaľto',
    viewshedFromHere: 'Viditeľnosť odtiaľto',
    toposcopeFromHere: 'Orientačná ružica odtiaľto',
    lookAtInPanorama: 'Pozrieť sa na to v panoráme',
    locationActions: 'Možnosti pre toto miesto',
    convert: {
      geometry: 'Geometria',
      pointOnly: 'Iba bod',
      fullGeometry: 'Vlastná geometria',
      label: 'Popis',
      labelHint: 'Napíšte {p:name} pre vykreslenie vlastnosti s názvom name.',
      labelMode: 'Popis uložiť ako',
      preview: 'Náhľad',
      labelTemplate: 'Šablóna',
      labelResolved: 'Čistý text',
      properties: 'Vlastnosti na prenesenie',
      noProperties: 'Niet čo preniesť.',
      labelKeysKept: 'Vlastnosť použitá v popise sa prenesie vždy.',
    },
    simplify: {
      title: 'Zjednodušiť',
      deviation: 'Maximálna odchýlka',
      none: 'žiadne',
      vertices: ({ from, to }) => (
        <>
          Bodov: {from} → {to}
        </>
      ),
    },
    copyUrl: 'Kopírovať URL',
    copyPageUrl: 'Kopírovať URL stránky',
    savingError: ({ err }) => addError(messages, 'Chyba ukladania', err),
    loadError: ({ err }) => addError(messages, 'Chyba načítania', err),
    deleteError: ({ err }) => addError(messages, 'Chyba mazania', err),
    operationError: ({ err }) => addError(messages, 'Chyba operácie', err),
    deleted: 'Zmazané.',
    saved: 'Uložené.',
    visual: 'Zobrazenie',
    drawingTool: 'Kresliaci nástroj',
    noDrawingTool: 'Výber',
    copyOk: 'Skopírované do schránky.',
    inAppBrowser:
      'Stránka je otvorená vo vstavanom prehliadači inej aplikácie, bez vášho prihlásenia a nastavení Freemapu. Otvorte ju mimo neho, alebo skopírujte odkaz a vložte ho do vyhľadávacieho poľa nainštalovaného Freemapu.',
    openInApp: 'Otvoriť v aplikácii',
    openInSafari: 'Otvoriť v Safari',
    copyLink: 'Kopírovať odkaz',
    noCookies: () => (
      <>
        Táto funkcionalita vyžaduje prijatie{' '}
        <CookiesConsentText>súhlasu cookies</CookiesConsentText>.
      </>
    ),
    name: 'Názov',
    icon: 'Ikona',
    iconChoose: 'Vybrať ikonu…',
    iconNone: 'Bez ikony',
    iconSearch: 'Hľadať ikony',
    load: 'Načítať',
    unknown: 'Neznáme',
    enablePopup:
      'Prosím, povoľte vo vašom prehliadači vyskakovacie (pop-up) okná pre túto stránku.',
    broadcastChannelUnsupported:
      'Táto akcia nie je vo vašom prehliadači podporovaná (BroadcastChannel nie je k dispozícii, napr. v anonymnom režime alebo v prehliadači vstavanom v aplikácii). Použite štandardné okno v modernom prehliadači.',
    componentLoadingError:
      'Komponent sa nepodarilo načítať. Skontrolujte svoje pripojenie k internetu.',
    offline: 'Nie ste pripojený k internetu.',
    offlineUnavailable: 'Nedostupné bez pripojenia na internet.',
    offlineToolUnavailable:
      'Tento nástroj nedokáže bez pripojenia na internet nič načítať.',
    offlineNotice:
      'Nie ste pripojený k internetu, takže tu nemožno nič načítať ani odoslať.',
    connectionError: 'Chyba spojenia so serverom.',
    experimentalFunction: 'Experimentálna funkcia',
    externalService: 'Cudzia služba s obmedzeniami použitia',
    attribution: () => (
      <Attribution unknown="Licencia mapy nie je špecifikovaná" />
    ),
    unauthenticatedError:
      'Pre prístup k tejto funkcii sa najprv prihláste, prosím.',
    confirmation: 'Potvrdenie',
    export: 'Exportovať',
    success: 'Hotovo!',
    expiration: 'Exspirácia',
    privacyPolicy: 'Zásady ochrany osobných údajov',
    termsOfService: 'Obchodné podmienky',
    refundPolicy: 'Zásady vrátenia peňazí',
    infoAndLegal: 'Informácie o mape a právne podmienky',
    newOptionText: 'Pridať %value%',
    noOptionsText: 'Pre %value% sa nič nenašlo',
    deleteButtonText: 'Odobrať %value% zo zoznamu',
    accept: 'Prijať',
  },

  generic: {
    color: 'Farba',
    size: 'Veľkosť',
    weight: 'Hrúbka',
    width: 'Šírka',
  },

  theme: {
    light: 'Svetlý režim',
    dark: 'Tmavý režim',
    auto: 'Automatický režim',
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
    unwatch: 'E-mailové notifikácie sú zapnuté — vypnúť',
    watch: 'E-mailové notifikácie sú vypnuté — zapnúť',
    disabled: 'Tieto e-maily máte vypnuté v nastaveniach účtu',
    noEmail: 'Váš účet nemá potvrdenú e-mailovú adresu',
    title: 'E-mailové notifikácie',
    stopped: ({ kind, title }) =>
      `E-maily o ${{ event: 'akcii', picture: 'fotke' }[kind]}${title ? ` „${title}“` : ''} už nebudete dostávať.`,
    resumed: ({ kind, title }) =>
      `E-maily o ${{ event: 'akcii', picture: 'fotke' }[kind]}${title ? ` „${title}“` : ''} budete znova dostávať.`,
    filterStopped: ({ title }) =>
      `E-maily o nových akciách pre uložený filter „${title}“ už nebudete dostávať.`,
    filterResumed: ({ title }) =>
      `E-maily o nových akciách pre uložený filter „${title}“ budete znova dostávať.`,
    filterGone:
      'Tento uložený filter už neexistuje, takže e-maily preň už neprídu.',
    undo: 'Vrátiť späť',
    stop: 'Vypnúť e-maily',
    openEvent: 'Otvoriť akciu',
    openPhoto: 'Otvoriť fotku',
    settings: 'Nastavenia e-mailov',
    invalid: 'Tento odkaz nie je platný.',
    gone: (kind) =>
      `${{ event: 'Táto akcia', picture: 'Táto fotka' }[kind]} už neexistuje, takže e-maily o nej už neprídu.`,
  },

  comments: {
    none: 'Žiadne komentáre',
    login: 'Ak sa chcete zapojiť do diskusie, prihláste sa.',
    placeholder: 'Nový komentár',
    add: 'Pridať',
    edited: 'upravené',
    deleted: 'Komentár bol zmazaný',
    removedByOwner: {
      event: 'Odstránené organizátorom',
      picture: 'Odstránené autorom fotky',
    },
    removedByModerator: 'Odstránené moderátorom',
    deleteTitle: 'Zmazať komentár',
    deleteMessage: 'Zmazať tento komentár? Jeho text sa nedá obnoviť.',
  },

  selections: {
    drawPoints: 'Bod',
    drawLines: 'Čiara',
    drawPolygons: 'Polygón',
    drawPolygonHole: 'Diera v polygóne',
    tracking: 'Sledovanie',
    linePoint: 'Bod čiary',
    polygonPoint: 'Bod polygónu',
    objects: 'Objekt (POI)',
    event: 'Akcia',
  },

  tools: {
    none: 'Zavrieť nástroj',
    routePlanner: 'Vyhľadávač trás',
    objects: 'Objekty (POI)',
    photos: 'Fotografie',
    drawPoints: 'Kreslenie bodov',
    drawLines: 'Kreslenie čiar',
    drawPolygons: 'Kreslenie polygónov',
    dataViewer: 'Kreslenie a dáta',
    changesets: 'Zmeny v mape',
    mapDetails: 'Detaily v mape',
    tracking: 'Sledovanie',
    myMaps: 'Moje mapy',
    myMap: 'Moja mapa',
    gpsRecorder: 'GPS zaznamenávač',
    toposcope: 'Orientačná ružica',
    panorama: 'Panoráma',
  },

  mainMenu: {
    title: 'Hlavné menu',
    logOut: 'Odhlásiť',
    logIn: 'Prihlásenie',
    account: 'Účet',
    mapFeaturesExport: 'Export mapových dát',
    gpsDevicesMapExports: 'Mapy pre GPS zariadenia',
    embedMap: 'Vložiť do webstránky',
    offlineMapExport: 'Export offline máp',
    supportUs: 'Podporiť Freemap',
    help: 'Info a pomoc',
    back: 'Naspäť',
    mapLegend: 'Legenda mapy',
    contacts: 'Kontakty',
    feedback: 'Spätná väzba',
    translationFeedback: 'Pripomienky k prekladu',
    facebook: 'Freemap na Facebooku',
    twitter: 'Freemap na Twitteri',
    youtube: 'Freemap na YouTube',
    github: 'Freemap na GitHub-e',
    mastodon: 'Freemap na Mastodone',
    googlePlay: 'Freemap na Google Play',
    appStore: 'Freemap na App Store',
    automaticLanguage: 'Automaticky',
    mapToDocumentExport: 'Export mapy do obrázka/dokumentu',
    terrainModel: '3D model terénu',
    osmWiki: 'Dokumentačný projekt OpenStreetMap',
    wikiLink: 'https://wiki.openstreetmap.org/wiki/Sk:WikiProjekt_Slovensko',
    status: 'Stav služieb',
    language: 'Jazyk',
    manual: 'Príručka',
  },
  main: {
    title: shared.title,
    description: shared.description,
    clearMap: 'Vyčistiť mapu',
    close: 'Zavrieť',
    closeTool: 'Zavrieť nástroj',
    locateMe: 'Kde som?',
    pickPlacePrompt: 'Kliknite do mapy tam, kde je miesto',
    placeName: 'Názov miesta',
    addPlace: 'Pridať miesto',
    locationError: 'Nepodarilo sa získať pozíciu.',
    locationNoSignal: 'Zatiaľ bez signálu GPS.',
    headingSource: 'Ukazovateľ smeru',
    headingSources: {
      none: 'Skrytý',
      gps: 'Smer pohybu',
      compass: 'Kompas zariadenia',
    },
    headingSourceHelp:
      'Smer pohybu pochádza z GPS a zobrazuje sa iba počas pohybu. Kompas zariadenia funguje aj v stoji, vyžaduje však povolenie a môže byť nepresný.',
    bearingLine: 'Vzdialenosť a azimut',
    bearingLineHelp:
      'Počas lokalizácie vykreslí čiaru medzi vašou polohou a zameriavacím krížom v strede mapy, s popisom vzdialenosti a azimutu z vašej polohy ku krížu. Zobrazí sa, keď mapu posuniete mimo svojej polohy.',
    compassPermissionDenied: 'Prístup ku kompasu bol zamietnutý.',
    compassUnavailable:
      'Žiadne údaje z kompasu. Vaše zariadenie ho nemusí mať, alebo je prístup k nemu zablokovaný.',
    resetNorth: 'Natočiť na sever',
    layFlat: 'Zrušiť naklonenie',
    tilt: 'Nakloniť mapu',
    compassDrag: 'Potiahnutím mapu otočíte a nakloníte',
    zoomIn: 'Priblížiť mapu',
    zoomOut: 'Oddialiť mapu',
    devInfo: () => (
      <div>
        Toto je testovacia verzia portálu Freemap Slovakia. Pre ostrú verziu
        prejdite na <a href="https://www.freemap.sk/">www.freemap.sk</a>.
      </div>
    ),
    copyright: 'Licencia mapy',
    cookieConsent: () => (
      <CookieConsent
        prompt="Niektoré funkcie môžu vyžadovať cookies."
        local="Cookies lokálnych nastavení a prihlásenia pomocou sociálnych sietí"
        analytics="Analytické cookies"
      />
    ),
    infoBars: {
      // dp: () => {
      //   const dispatch = useDispatch();
      //   return (
      //     <>
      //       <span className="d-sm-none">Podporte nás prosím</span>
      //       <span className="d-none d-sm-inline d-xl-none">
      //         Podporte prosím prevádzku služieb Freemap.sk vašimi
      //       </span>
      //       <span className="d-none d-xl-inline">
      //         Freemap.sk je nekomerčný projekt a preto na svoju prevádzku
      //         potrebuje podporu dobrovoľníkov. Pomôžte mu prosím vašimi
      //       </span>{' '}
      //       <AlertLink
      //         href="/#document=dvePercenta"
      //         onClick={(e) => {
      //           e.preventDefault();
      //           dispatch(documentShow('dvePercenta'));
      //         }}
      //       >
      //         2 % z dane
      //       </AlertLink>
      //       .
      //     </>
      //   );
      // },
    },
  },

  search: {
    inProgress: 'Hľadám…',
    noResults: 'Nenašli sa žiadne výsledky',
    prompt: 'Zadajte lokalitu',
    routeFrom: 'Navigovať odtiaľto',
    routeTo: 'Navigovať sem',
    fetchingError: ({ err }) =>
      addError(
        messages,
        'Nastala chyba pri spracovaní výsledkov vyhľadávania',
        err,
      ),
    buttonTitle: 'Hľadať',
    placeholder: 'Hľadať miesta a funkcie',
    findPlace: 'Nájsť miesto alebo adresu',
    result: 'Nález',
    showMore: 'Zobraziť viac',
    recent: 'Nedávne hľadania',
    places: 'Moje miesta',
    keepOnMap: 'Ponechať na mape',
    offlineHint:
      'Bez pripojenia na internet možno nájsť iba súradnice, ohraničujúci box, čísla dlaždíc (z/x/y) alebo vložený GeoJSON.',
    sources: {
      'nominatim-reverse': 'Reverzné geokódovanie',
      'overpass-nearby': 'Blízke objekty',
      'overpass-surrounding': 'Obsahujúce objekty',
      bbox: 'Ohraničujúci box',
      geojson: 'GeoJSON',
      tile: 'Dlaždica',
      coords: 'Súradnice',
      place: 'Moje miesto',
      'nominatim-forward': 'Geokódovanie',
      osm: 'OpenStreetMap',
      'wms:': 'WMS',
    },
    osmElementTypes: {
      node: 'Uzol',
      way: 'Cesta',
      relation: 'Relácia',
    },
    commands: {
      caption: 'Funkcie',
      keywords: {
        'tool-route-planner':
          'plánovač trás, trasa, navigácia, itinerár, cyklo, výlet',
        'tool-draw-points': 'kreslenie, značka, špendlík, poznámka',
        'tool-draw-lines': 'kreslenie, meranie vzdialenosti, dĺžka, pravítko',
        'tool-draw-polygons': 'kreslenie, meranie plochy, oblasť',
        'tool-import-file':
          'trasy, gpx, kml, kmz, tcx, geojson, import, nahrať, otvoriť súbor',
        'tool-map-details': 'identifikovať, čo je tu, wms',
        'tool-changesets': 'zmeny osm, sady zmien, mapéri, prispievatelia',
        'tool-tracking':
          'zdieľanie polohy, sledovanie zariadenia, naživo, tracking',
        'tool-toposcope': 'vrcholy, kopce, obzor, ružica, toposkop, toposcope',
        'tool-panorama': '360, pohľad, vrcholy, obzor, terén',
        'tool-gps-recorder': 'záznam trasy, nahrávanie, logger',
        'modal-account':
          'profil, môj účet, nastavenia, odhlásenie, token, api kľúč',
        'modal-login': 'prihlásenie, účet',
        'modal-my-maps': 'uložené mapy, uložiť mapu, zdieľať mapu',
        'modal-map-features-export':
          'export, gpx, geojson, stiahnuť dáta, uložiť objekty',
        'modal-map-to-document-export':
          'export, tlač, pdf, png, jpeg, webp, svg, obrázok, plagát',
        'modal-terrain-model':
          '3d tlač, stl, tlačiareň, reliéf, terén, výška, hory, plastický',
        'modal-offline-map-export':
          'export, offline, stiahnuť dlaždice, mbtiles, sd karta',
        'modal-embed': 'iframe, embed, web, html kód, vloženie',
        'modal-support-us': 'darovať, prispieť, podpora, peniaze',
        'modal-legend': 'značky, symboly, vysvetlivky',
        'modal-manual': 'pomoc, návod, nápoveda, dokumentácia, manuál, help',
        'manual-getting-started': 'základy, úvod, prvé kroky, pomoc',
        'manual-shortcuts': 'klávesnica, klávesy, skratky',
        'manual-search':
          'pomoc, návod, hľadať, nájsť, súradnice, adresa, miesto, ponechať na mape',
        'manual-osm-notes':
          'pomoc, návod, poznámka, hlásenie, chyba, openstreetmap, josm, id',
        'manual-events':
          'pomoc, návod, akcia, výlet, túra, podujatie, klub, kalendár, záujem, organizátor',
        'manual-terrain-model':
          'pomoc, návod, 3d tlač, tlačiareň, stl, 3mf, reliéf, bambu',
        'manual-route-planner':
          'pomoc, návod, navigácia, trasa, plánovanie trasy, zastávky',
        'manual-maps':
          'pomoc, návod, vrstvy, podkladová mapa, prekrytie, správca máp, knižnica, inštalovať, predvoľba, legenda, priehľadnosť',
        'manual-custom-maps':
          'pomoc, návod, vlastná mapa, wms, tms, adresa dlaždíc, pridať mapu',
        'manual-shading':
          'pomoc, návod, tieňovanie, reliéf, terén, výškopis, lidar, dmr',
        'manual-weather-radar':
          'pomoc, návod, dážď, zrážky, počasie, predpoveď, búrka, meteoradar',
        'manual-weather-forecast':
          'pomoc, návod, meteo, teplota, sneh, vietor, nárazy, oblačnosť, búrka, hodiny',
        'manual-panorama': 'pomoc, návod, 360, výhľad, vrcholy, obzor, terén',
        'manual-viewshed':
          'pomoc, návod, viditeľnosť, rozhľad, výhľad, čo je odtiaľ vidieť',
        'manual-toposcope':
          'pomoc, návod, orientačná ružica, vrcholy, kopce, toposkop, tlač',
        'manual-map-export':
          'pomoc, návod, tlač, pdf, png, svg, jpeg, webp, obrázok, plagát, export mapy',
        'manual-objects':
          'pomoc, návod, poi, body záujmu, miesta, kategórie, objekty, osm',
        'manual-map-details':
          'pomoc, návod, čo je tu, detaily, prvky, osm prvok, história, wms',
        'manual-changesets':
          'pomoc, návod, zmeny osm, sady zmien, mapéri, prispievatelia',
        'manual-my-maps':
          'pomoc, návod, uložené mapy, uložiť mapu, zdieľať mapu, účet, neuložené',
        'manual-account':
          'pomoc, návod, prihlásenie, odhlásenie, profil, token, api kľúč, zrušiť účet',
        'manual-gps-recorder':
          'pomoc, návod, záznam trasy, nahrávanie, logger, android, na pozadí',
        'manual-ai':
          'pomoc, návod, ai, umelá inteligencia, chatgpt, claude, gemini, asistent, agent, webmcp, llms.txt',
        'manual-drawing':
          'pomoc, návod, meranie, vzdialenosť, plocha, čiara, polygón, bod',
        'manual-tracks':
          'pomoc, návod, gpx, kml, trasa, import, výškový profil, export',
        'manual-photos': 'pomoc, návod, fotky, galéria, nahrať fotografie',
        'manual-tracking':
          'pomoc, návod, sledovanie, zdieľanie polohy, nastavenie zariadenia, locus, osmand',
        'manual-offline':
          'pomoc, návod, stiahnuť mapy, bez pripojenia, vyrovnávacia pamäť',
        'manual-devices':
          'pomoc, návod, garmin, locus, oruxmaps, geocaching, vloženie do webu, otvoriť v aplikácii',
        'manual-premium':
          'pomoc, predplatné, cena, platba, kredity, kúpiť, reklama, zrušiť, vrátenie peňazí, premium',
        'manual-about':
          'openstreetmap, osm, združenie, komunita, mapovanie, prispievanie, licencia, atribúcia, uvedenie zdroja, copyright, komerčné použitie',
        'modal-about': 'kontakt, e-mail, mobilná aplikácia',
        'modal-feedback':
          'nahlásiť, hlásenie, chyba, problém, bug, snímka obrazovky, screenshot, chyba v mape, chýba, nápad, návrh, zlepšenie, vylepšenie, želanie, preklad, feedback',
        'modal-map-manager':
          'nainštalované mapy, dostupné mapy, knižnica máp, katalóg, inštalovať, odinštalovať, pridať mapy, ďalšie mapy, nastavenie vrstiev, vrstvy, správa máp, panel nástrojov, menu, priehľadnosť, skratka, vlastné mapy, vlastná mapa, wms, tms, pridať mapu',
        'modal-offline-maps': 'stiahnuté mapy, úložisko',
        'modal-browse-cache': 'vyrovnávacia pamäť, dlaždice, úložisko',
        'modal-map-preferences':
          'predvoľby, preferencie, voľby, priehľadnosť prekrytia, jazyk názvov, cudzie názvy, prepis do latinky',
        'modal-elevation-settings': 'výškový profil, nadmorská výška, graf',
        'clear-map-features': 'vyčistiť, zmazať všetko, vymazať mapu',
        'weather-forecast':
          'počasie, meteo, teplota, dážď, sneh, vietor, búrka, zrážky, forecast',
        'view-north':
          'sever, kompas, otočiť, otočenie, natočenie, azimut, zrušiť otočenie, rotate',
        'view-flat': 'naklonenie, nakloniť, 2d, zhora, vyrovnať, tilt',
        'view-tilt':
          'naklonenie, perspektíva, reliéf, terén, hory, výška, prevýšenie, zveličenie, 3d model, tilt',
        'view-globe': 'zemeguľa, glóbus, svet, projekcia, plochá mapa, globe',
        'layer-X': 'turistika, cyklo, bežky, jazdenie, freemap',
        'layer-XK': 'turistické trasy, značky, kst',
        'layer-O': 'osm, mapnik, štandardná',
        'layer-S': 'satelitná, ortofoto, snímky',
        'layer-J1': 'satelitná, ortofoto, snímky',
        'layer-J2': 'satelitná, ortofoto, snímky',
        'layer-J3': 'satelitná, ortofoto, snímky',
        'layer-d': 'mhd, autobusy, vlaky, cestovné poriadky',
        'layer-I': 'obrázky, galéria, fotky',
        'layer-A':
          'akcia, podujatie, výlet, túra, stretnutie, kalendár, events',
        'layer-w': 'wiki, články',
        'layer-n': 'openstreetmap, chyby, hlásenia, mapovanie, poznámka',
        'layer-R': 'počasie, dážď, zrážky, búrka, predpoveď',
        'layer-v': 'rozhľad, výhľad, dohľad, priama viditeľnosť, terén',
        'layer-7': 'tieňovanie, reliéf, terén, výškopis, lidar',
        'layer-h':
          'tieňovanie, reliéf, terén, výškopis, sklon, orientácia, inverzia',
        'layer-c': 'farba, prázdna, pozadie, podklad, výplň, tónovanie',
        'layer-l1': 'lesné cesty, nlc',
        'layer-l2': 'lesné cesty, nlc',
        'layer-FL': 'vektorová, openmaptiles, ulice',
        'layer-FP': 'vektorová, openmaptiles, svetlá, sivá, podkladová',
        'layer-FD': 'vektorová, openmaptiles, tmavá, nočná, čierna',
        'layer-UC': 'vektorová, shortbread, ulice',
        'layer-UG': 'vektorová, shortbread, sivá, svetlá, podkladová',
        'layer-UD': 'vektorová, shortbread, tmavá, nočná',
        'layer-VO': 'vektorová',
        'layer-VS': 'vektorová',
        'layer-VD': 'vektorová',
        'layer-VT': 'vektorová',
        'layer-WDZ': 'stromy, les, dreviny',
        'layer-WLT': 'les, lesy',
        'layer-WGE': 'geológia, horniny',
        'layer-WKA': 'parcely, katastrálna mapa',
        'layer-wka': 'parcely, katastrálna mapa',
        'layer-xs': 'sac, obtiažnosť, chodník, horolezectvo, prekrytie',
        'layer-xq': 'smoothness, stav, cesta, výtlky, hrboľatá, prekrytie',
        'layer-xm': 'horský bicykel, singletrack, enduro, zjazd, prekrytie',
        'layer-xh':
          'turistika, trasa, značky, smerovníky, rázcestníky, prekrytie',
        'layer-xb': 'cyklo, bicykel, mtb, trasa, prekrytie',
        'layer-xl': 'lyže, bežky, trasa, prekrytie',
        'layer-xr': 'jazdectvo, kone, trasa, prekrytie',
        'layer-xa': 'hybrid, letecká, ortofoto, satelit, popisy, prekrytie',
        'layer-xc':
          'vrstevnica, izohypsy, výška, nadmorská výška, reliéf, contours, prekrytie',
        'layer-WHC': 'chémia vody, hydrológia',
      },
    },
  },

  mapLayers: {
    showMore: 'Ukázať viac máp',
    showAll: 'Ukázať všetky mapy',
    filterMaps: 'Filtrovať mapy',
    noMapsFound: 'Žiadne mapy nenájdené',
    settings: 'Správa máp',
    layers: 'Mapy',
    switch: 'Mapy',
    photoFilterWarning: 'Filter fotografií je aktívny',
    eventFilterWarning: 'Filter akcií je aktívny',
    interactiveLayerWarning: 'Dátová vrstva je skrytá',
    hiddenLayersWarning: 'Niektoré vrstvy sú skryté',
    minZoomWarning: (minZoom) => `Dostupné až od priblíženia ${minZoom}`,
    outsideViewWarning: 'Aktuálny výrez je mimo tejto mapy',
    offlineWarning: 'Táto mapa nie je uložená pre offline použitie',
    letters: {
      S: 'Letecká',
      J1: 'Letecká (2017-2019)',
      J2: 'Letecká (2020-2022)',
      J3: 'Letecká (2022-2023)',
      O: 'OpenStreetMap',
      d: 'Verejná doprava (ÖPNV)',
      X: outdoorMap,
      XK: 'Turistické trasy KST',
      I: 'Fotografie',
      A: 'Akcie',
      l1: 'Lesné cesty NLC (2017)',
      l2: 'Lesné cesty NLC',
      w: 'Wikipedia',
      n: 'Poznámky OSM',
      R: 'Meteoradar',
      v: 'Viditeľnosť',
      M: 'Fotografie z Wikimedia Commons',
      '7': 'Detailné tieňovanie terénu',
      VO: 'OpenStreetMap Vektorová',
      VS: 'Streets Vektorová',
      VD: 'Dataviz Vektorová',
      VT: 'Outdoor Vektorová',
      h: 'Parametrické tieňovanie terénu',
      c: 'Jednofarebná plocha',
      WDZ: 'Drevinové zloženie',
      WLT: 'Lesné typy',
      WGE: 'Geologická',
      WKA: 'Kataster',
      wka: 'Kataster',
      xs: 'Náročnosť chodníkov',
      xq: 'Kvalita povrchu ciest',
      xm: 'Náročnosť MTB trás',
      xh: 'Turistické trasy',
      xb: 'Cyklotrasy',
      xl: 'Lyžiarske trasy',
      xr: 'Jazdecké trasy',
      xa: 'Outdoorová mapa bez podkladu',
      xc: 'Vrstevnice',
      WHC: 'Hydrochemická',
    },
    customBase: 'Vlastná mapa',
    terrainModels: 'výškové modely',
    type: {
      map: 'mapa',
      data: 'dáta',
      photos: 'fotografie',
      routing: 'vyhľadávanie trás',
    },
    attr: {
      osmData: '©\xa0prispievatelia OpenStreetMap',
      fixTheMap: 'nahlásiť chybu v mape',
      maptiler: (
        <MaptilerAttribution
          tilesFrom="Vektorové dlaždice z"
          hostedBy="hostované na"
        />
      ),
      photosCc: 'rôzne licencie Creative Commons',
    },
    mapManager: 'Správca máp',
    installedMaps: 'Nainštalované mapy',
    availableMaps: 'Dostupné mapy',
    allMatchesInManager: 'Všetky výsledky v správcovi máp',
    newCustomMap: 'Nová vlastná mapa',
    activate: 'Aktivovať',
    layersPanel: 'Vrstvy mapy',
    base: 'Základné vrstvy',
    overlay: 'Prekryvné vrstvy',
    technology: 'Typ',
    technologies: {
      tile: 'Dlaždice obrázkov (TMS, XYZ)',
      maplibre: 'Vektor (MapLibre)',
      wms: 'WMS',
      parametricShading: 'Parametrické tieňovanie',
      color: 'Farba',
    },
    url: 'URL',
    minZoom: 'Minimálne priblíženie',
    maxNativeZoom: 'Maximálne prirodzené priblíženie',
    extraScales: 'Extra rozlíšenia máp',
    scaleWithDpi: 'Škálovať s DPI',
    tiled: 'Načítať po dlaždiciach',
    tiledHelp:
      'WMS sa štandardne vyžiada ako jeden obrázok celého výrezu: jedna požiadavka namiesto desiatok a názvy neprerezané na hraniciach dlaždíc. Dlaždice zapnite pre server, ktorý obmedzuje veľkosť obrázka alebo ktorý dlaždice kešuje — za cenu dávky požiadaviek na každý výrez.',
    preferences: 'Nastavenia mapy',
    brightness: 'Jas mapy',
    showFeatures: 'Zobraziť dátovú vrstvu',
    maxZoom: 'Maximálne priblíženie',
    zoomSnap: 'Krok priblíženia',
    zoomSnapFree: 'Voľne',
    prefSections: {
      controls: 'Ovládanie',
      display: 'Zobrazenie',
      labels: 'Popisy vektorových máp',
      location: 'Poloha',
    },
    dragRotation: 'Otáčanie pravým tlačidlom myši',
    dragRotationHints: {
      linear: 'Ťahanie doprava otáča pohľad doprava, nech je kurzor kdekoľvek.',
      circular:
        'Mapa nasleduje kurzor okolo stredu obrazovky, takže nad stredom sa otáča opačne.',
      pointer:
        'Ťahanie doprava otáča pohľad doprava a bod, kde sa ťahanie začalo, ostáva na mieste.',
    },
    dragRotations: {
      linear: 'Rovnomerne',
      circular: 'Na spôsob kolesa',
      pointer: 'Okolo kurzora',
    },
    zoomSnapHelp:
      'Najmenšia zmena priblíženia kolieskom a obdĺžnikom: 1 drží celé úrovne, Voľne zastaví kdekoľvek. Priblíženie prstami na dotykovej obrazovke zostane tam, kde ho prsty nechajú. + a – idú vždy na najbližšiu celú úroveň.',
    zoomSnapWhen:
      'Len pre rastrové mapy; vektorové mapy a 3D sa približujú voľne.',
    pixelExact: 'Dlaždice presne na pixely',
    pixelExactHelp:
      'Každý pixel dlaždice pripadne práve na jeden pixel obrazovky, takže dlaždice ostanú ostré aj na displeji s neceločíselným pomerom pixelov, napr. 1,25 alebo 1,75. Mapa potom vyzerá o niečo väčšia alebo menšia. Presná je na úrovniach priblíženia, na ktorých končí krok priblíženia.',
    terrain3dModel: '3D model',
    terrain3dModelNone: 'Žiadny',
    terrain3dModelNoneHint: 'Bez reliéfu: naklonená mapa zostane rovná.',
    terrain3dModelTerrain: 'Terén',
    terrain3dModelTerrainHint: 'Holý terén, všade.',
    terrain3dModelSurface: 'Povrch',
    terrain3dModelSurfaceHint:
      'Povrch s lesom a budovami na Slovensku, inde holý terén.',
    terrain3dExaggeration: 'Zvýraznenie výšok',
    globe: 'Glóbus',
    featureScale: 'Veľkosť prvkov',
    featureScaleHelp:
      'Zväčšuje vykreslené popisy a čiary. Rastrové mapy môžu byť menej ostré. Nemá vplyv na satelitné, tieňované ani WMS vrstvy. Pri dlaždiciach presne na pixely majú rastrové mapy len niektoré z veľkostí.',
    featureScaleVector: 'Vektorové mapy:',
    featureScaleRaster: 'Rastrové mapy:',
    background: 'Pozadie mapy',
    backgroundHelp:
      'Zobrazí sa všade, kde žiadna vrstva nekreslí: bez podkladovej mapy, vedľa podkladovej mapy, ktorá pokrýva len časť sveta alebo je priehľadná, a tam, kde sa dlaždice ešte načítavajú.',
    backgroundCheckerboard: 'Šachovnica',
    labels: {
      language: 'Jazyk',
      languageHelp:
        'Názvy sa budú zobrazovať vo zvolenom jazyku, ak sú v ňom definované v OpenStreetMap.',
      app: 'Jazyk aplikácie',
      local: 'Miestne názvy',
      latin: 'Latinka namiesto iného písma',
      latinHelp: (
        <>
          Zobrazovať názvy v latinke, ak sú definované v OpenStreetMap, názov vo
          zvolenom jazyku chýba a miestny názov je v písme, ktoré zvolený jazyk
          nepoužíva. Napríklad: <i>Agrinio</i> namiesto <i>Αγρίνιο</i>
        </>
      ),
      both: 'Vrátane miestnych názvov',
      bothHelp: (
        <>
          Zobrazovať aj miestny názov, ak sa líši. Napríklad:{' '}
          <i>Viedeň, Wien</i>
        </>
      ),
    },
    lookupStyle: 'Štýl nálezu',
    resetApp: 'Obnoviť aplikáciu',
    resetAppConfirm:
      'Obnoviť všetky nastavenia aplikácie na predvolené a znovu načítať stránku? Budete odhlásení.',
    layer: {
      layer: 'Vrstva',
      base: 'Základná',
      overlay: 'Prekryvná',
    },
    loadWmsLayers: 'Načítať vrstvy',
    serverNotResponding: ({ name }) => (
      <>
        Server mapy <b>{name}</b> neodpovedá.
      </>
    ),
    noWebGl:
      'Mapu nie je možné zobraziť, pretože v tomto prehliadači nie je dostupné WebGL2. Zapnite v nastaveniach prehliadača grafickú (hardvérovú) akceleráciu alebo prehliadač aktualizujte a potom stránku načítajte znova.',
    offlineMaps: 'Offline mapy',
    browseCache: 'Ukladanie pri prehliadaní',
    legacy: 'zastaralá',
    legacyMapWarning: ({ from, to }) => (
      <>
        Zobrazená mapa <b>{messages.mapLayers.letters[from]}</b> je zastaraná.
        Prepnúť na modernú <b>{messages.mapLayers.letters[to]}</b>?
      </>
    ),
  },

  elevationChart: {
    distance: 'Vzdialenosť [km]',
    ele: `Nadm. výška [${masl}]`,
    fetchError: ({ err }) =>
      addError(messages, 'Nastala chyba pri získavaní výškového profilu', err),
    settings: 'Predvoľby nadmorskej výšky',
    settingsHelp:
      'Prvé dve nastavenia opravujú model terénu, takže platia všade, kde sa výška číta z neho: pri plánovaných trasách, nakreslených líniách a meraniach a pri importovaných trasách, ktorým ste výšku nahradili zo servera. Zaznamenaná nadmorská výška — živé sledovanie alebo trasa, ktorú ste ponechali tak, ako bola zaznamenaná — zostáva nedotknutá. Exportované súbory si vždy zachovajú vlastnú výšku.',
    windowOff: 'vypnuté',
    windowWholeLine: 'celá trasa',
    despike: 'Odstrániť špice',
    despikeHelp:
      'Keď je cesta nakreslená pár metrov vedľa vozovky, ktorú opisuje, model terénu vráti výšku svahu alebo skalnej steny vedľa nej. Špice užšie ako polovica tejto hodnoty sa odstránia a profil sa mierne zaoblí; širšie sa zachovajú, keďže ide o skutočný terén. Nula funkciu vypne.',
    ditchFill: 'Zaplniť priekopy modelu terénu',
    ditchFillHelp:
      'Detailné národné modely terénu, dostupné v niektorých krajinách, bývajú upravené pre hydrológiu: pri každom priepuste vyrežú cez cestu priekopu. Preliačiny užšie ako táto hodnota sa zaplnia; širšie sa zachovajú, keďže ide o skutočný terén. Nula funkciu vypne a tam, kde sa používa globálny model, nemení nič.',
    gradeWindow: 'Okno pre sklon',
    gradeWindowHelp:
      'Keď ukážete na výškový profil, miesto sa vyznačí na mape spolu s tým, aký je tam sklon. Sklon sa priemeruje na úseku tejto dĺžky okolo daného bodu, aby pár metrov nepresnosti GPS nevyzeralo ako stena. Nula ho meria len na tom úseku, na ktorom dané miesto stojí; druhý koniec stupnice ho meria naraz cez celú trasu, čiže udáva jej prevýšenie na celej jej dĺžke — pri rovnej meracej línii je to uhol, pod akým je jeden koniec vidieť z druhého.',
  },

  errorCatcher: {
    html: getErrorMarkup,
    reload: 'Znovu načítať stránku',
    loadInitialPage: 'Načítať úvodnú stránku',
    resetLocalData: 'Zmazať lokálne dáta a načítať úvodnú stránku',
  },

  mapCtxMenu: {
    centerMap: 'Vycentrovať sem mapu',
    measurePosition: 'Zistiť súradnice a výšku bodu',
    addPoint: 'Pridať sem bod',
    startLine: 'Začať tu kresliť čiaru, merať dĺžku',
    startArea: 'Začať tu kresliť polygón, merať plochu',
    queryFeatures: 'Zistiť detaily v okolí',
    showPhotos: 'Ukázať fotky v okolí',
    weatherForecast: 'Predpoveď počasia',
    thisPlace: 'Toto miesto',
    about: {
      drawnLine: 'Kreslená čiara',
      drawnPolygon: 'Kreslený polygón',
      selectedLine: 'Vybraná čiara',
      line: 'Táto čiara',
      polygon: 'Tento polygón',
      hole: 'Táto diera',
      point: 'Tento bod',
      route: 'Táto trasa',
      result: 'Tento výsledok',
      object: 'Tento objekt',
      device: 'Toto zariadenie',
    },
    removeFromMap: 'Odstrániť z mapy',
  },

  errorStatus: {
    100: 'Pokračuj',
    101: 'Prepínanie Protokolov',
    102: 'Spracováva sa',
    103: 'Predbežné hlavičky',
    200: 'OK',
    201: 'Vytvorené',
    202: 'Prijaté',
    203: 'Neautorizované informácie',
    204: 'Žiadny obsah',
    205: 'Resetovať obsah',
    206: 'Čiastočný obsah',
    207: 'Multi-Status',
    208: 'Už oznámené',
    226: 'IM použité',
    300: 'Viacero možností',
    301: 'Trvalo presunuté',
    302: 'Nájdené',
    303: 'Pozri iné',
    304: 'Nezmenené',
    305: 'Použi Proxy',
    306: 'Zmeniť Proxy',
    307: 'Dočasné presmerovanie',
    308: 'Trvalé presmerovanie',
    400: 'Zlá požiadavka',
    401: 'Neautorizovaný',
    402: 'Platba vyžadovaná',
    403: 'Zakázané',
    404: 'Nenájdené',
    405: 'Metóda nie je povolená',
    406: 'Neprijateľné',
    407: 'Vyžaduje sa autentifikácia proxy',
    408: 'Čas požiadavky vypršal',
    409: 'Konflikt',
    410: 'Preč',
    411: 'Vyžaduje sa dĺžka',
    412: 'Predpoklad zlyhal',
    413: 'Príliš veľké bremeno',
    414: 'URI príliš dlhé',
    415: 'Médium nie je podporované',
    416: 'Rozsah nemožno splniť',
    417: 'Očakávania zlyhali',
    418: 'Som čajník',
    421: 'Nesprávne nasmerovaná požiadavka',
    422: 'Nespracovateľná entita',
    423: 'Zamknuté',
    424: 'Závislosť zlyhala',
    425: 'Príliš skoro',
    426: 'Vyžaduje sa upgrade',
    428: 'Vyžaduje sa predpoklad',
    429: 'Príliš veľa požiadaviek',
    431: 'Hlavičky požiadavky sú príliš veľké',
    451: 'Nedostupné z právnych dôvodov',
    500: 'Interná chyba servera',
    501: 'Nie je implementované',
    502: 'Zlá brána',
    503: 'Služba nedostupná',
    504: 'Čas brány vypršal',
    505: 'Verzia HTTP nie je podporovaná',
    506: 'Variant taktiež vyjednáva',
    507: 'Nedostatočné úložisko',
    508: 'Zistená slučka',
    510: 'Nerozšírené',
    511: 'Vyžaduje sa sieťové overenie',
  },
};

export default messages;
