import { MaptilerAttribution } from '@app/components/MaptilerAttribution.js';
import { CookiesConsentText } from '@features/auth/components/CookiesConsentText.js';
import { CookieConsent } from '@features/cookieConsent/components/CookieConsent.js';
import { Attribution } from '@shared/components/Attribution.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import shared from './cs-shared.js';
import { addError, type Messages } from './messagesInterface.js';

const masl = 'm\xa0n.\xa0m.';

const getErrorMarkup = (ticketId?: string) => `<h1>Chyba aplikace</h1>
<p>
  ${
    ticketId
      ? `Chyba nám byla automaticky reportována pod ID <b>${ticketId}</b>.`
      : ''
  }
  Chybu můžete nahlásit ${
    ticketId ? 'i ' : ''
  }na <a href="https://github.com/FreemapSlovakia/freemap-v3-react/issues/new" target="_blank" rel="noopener noreferrer">GitHub</a>,
  případně nám poslat detaily na <a href="mailto:freemap@freemap.sk?subject=Nahlásenie%20chyby%20na%20www.freemap.sk">freemap@freemap.sk</a>.
</p>
<p>
  Děkujeme.
</p>
`;

const outdoorMap = 'Outdoorová';

const messages: DeepPartialWithRequiredObjects<Messages> = {
  general: {
    cancelAutoClose: 'Zrušit automatické zavření',
    iso: 'cs_CZ',
    elevationProfile: 'Výškový profil',
    save: 'Uložit',
    cancel: 'Zrušit',
    modify: 'Upravit',
    delete: 'Smazat',
    remove: 'Odstranit',
    close: 'Zavřít',
    collapse: 'Sbalit',
    expand: 'Rozbalit',
    showMore: 'Zobrazit více',
    apply: 'Použiť',
    exitFullscreen: 'Zrušit zobrazení na celou obrazovku',
    fullscreen: 'Na celou obrazovku',
    yes: 'Ano',
    no: 'Ne',
    masl,
    viewpoint: 'Stanoviště',
    eyeHeight: 'Výška očí',
    eyeHeightHint:
      'Jak vysoko nad zemí stojíte — rozhledna či dron, ne nadmořská výška.',
    maxVisibleDistance: 'Max. viditelná vzdálenost',
    info: 'Informace',
    terrain: {
      bareEarth:
        'Model terénu je holá zem: lesy ani budovy v něm nejsou, takže terén, který by les zakryl, se bere jako volný. To je zdaleka největší zdroj odchylek.',
      coverage:
        'Podrobnost se liší podle země. Kde existuje národní laserový model, je blízké okolí ostré; jinde odpovídá globální 30m model.',
    },
    copyCode: 'Zkopírovat kód',
    markdown: {
      write: 'Psát',
      preview: 'Náhled',
      hint: () => (
        <>
          Text můžete formátovat pomocí{' '}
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
    loading: 'Načítám…',
    placeAway: ({ name, distance }) => `${name}, ${distance} odsud`,
    ok: 'OK',
    preventShowingAgain: 'Už více nezobrazovat',
    closeWithoutSaving: 'Zavřít okno bez uložení změn?',
    resetToDefaults: 'Obnovit výchozí',
    back: 'Zpět',
    valueRange: ({ min, max }) => (
      <>
        Zadejte hodnotu mezi {min} a {max}.
      </>
    ),
    valueAbove: ({ min }) => <>Zadejte hodnotu větší než {min}.</>,
    invalidUrl: 'Zadejte URL začínající na http:// nebo https://.',
    internalError: ({ ticketId }) => (
      <span dangerouslySetInnerHTML={{ __html: getErrorMarkup(ticketId) }} />
    ),
    processorError: ({ err }) => addError(messages, 'Chyba aplikace', err),
    seconds: 'sekundy',
    minutes: 'minuty',
    meters: 'metre',
    createdAt: 'Vytvořeno',
    modifiedAt: 'Změněno',
    actions: 'Možnosti',
    add: 'Přidat nové',
    clear: 'Vyčistit',
    convertToDrawing: 'Zkonvertovat na kreslení',
    toggleObjectType: 'Kliknutím zobrazíte nebo skryjete objekty tohoto typu',
    copyToDrawing: 'Kopírovat do kresby',
    copyTo: ({ tool }) => <>Kopírovat do nástroje {tool}</>,
    convertAllToDrawing: 'Zkonvertovat vše na kreslení',
    openIn: ({ what }) => <>Otevřít v {what}</>,
    panoramaFromHere: 'Panorama odsud',
    viewshedFromHere: 'Viditelnost odsud',
    toposcopeFromHere: 'Orientační růžice odsud',
    lookAtInPanorama: 'Podívat se na to v panoramatu',
    locationActions: 'Možnosti pro toto místo',
    convert: {
      geometry: 'Geometrie',
      pointOnly: 'Jen bod',
      fullGeometry: 'Vlastní geometrie',
      label: 'Popis',
      labelHint: 'Napište {p:name} pro vykreslení vlastnosti s názvem name.',
      labelMode: 'Popis uložit jako',
      preview: 'Náhled',
      labelTemplate: 'Šablona',
      labelResolved: 'Prostý text',
      properties: 'Vlastnosti k přenesení',
      noProperties: 'Není co přenést.',
      labelKeysKept: 'Vlastnost použitá v popisu se přenese vždy.',
    },
    simplify: {
      title: 'Zjednodušit',
      deviation: 'Maximální odchylka',
      none: 'žádné',
      vertices: ({ from, to }) => (
        <>
          Bodů: {from} → {to}
        </>
      ),
    },
    copyUrl: 'Kopírovat URL',
    copyPageUrl: 'Kopírovat URL stránky',
    savingError: ({ err }) => addError(messages, 'Chyba ukládání', err),
    loadError: ({ err }) => addError(messages, 'Chyba nahrávání', err),
    deleteError: ({ err }) => addError(messages, 'Chyba pří mazání', err),
    operationError: ({ err }) => addError(messages, 'Operation error', err),
    deleted: 'Smazané.',
    saved: 'Uložené.',
    visual: 'Zobrazení',
    drawingTool: 'Kreslicí nástroj',
    noDrawingTool: 'Výběr',
    copyOk: 'Zkopírováno do schránky.',
    inAppBrowser:
      'Stránka je otevřená ve vestavěném prohlížeči jiné aplikace, bez vašeho přihlášení a nastavení Freemapu. Otevřete ji mimo něj, nebo zkopírujte odkaz a vložte ho do vyhledávacího pole nainstalovaného Freemapu.',
    openInApp: 'Otevřít v aplikaci',
    openInSafari: 'Otevřít v Safari',
    copyLink: 'Kopírovat odkaz',
    noCookies: () => (
      <>
        Tato funkcionalita vyžaduje přijetí{' '}
        <CookiesConsentText>souhlasu cookies</CookiesConsentText>.
      </>
    ),
    name: 'Název',
    icon: 'Ikona',
    iconChoose: 'Vybrat ikonu…',
    iconNone: 'Bez ikony',
    iconSearch: 'Hledat ikony',
    load: 'Načíst',
    unknown: 'Neznámé',
    enablePopup: 'Prosím, povolte v prohlížeči pop-up okna pro tuto stránku.',
    broadcastChannelUnsupported:
      'Tato akce není ve vašem prohlížeči podporována (BroadcastChannel není k dispozici, např. v anonymním režimu nebo v prohlížeči vestavěném v aplikaci). Použijte standardní okno v moderním prohlížeči.',
    componentLoadingError:
      'Komponent se nepodařilo načíst. Zkontrolujte své připonění na internet.',
    offline: 'Nejste připojen k internetu.',
    offlineUnavailable: 'Nedostupné bez připojení k internetu.',
    offlineToolUnavailable:
      'Tento nástroj nedokáže bez připojení k internetu nic načíst.',
    offlineNotice:
      'Nejste připojen k internetu, takže zde nelze nic načíst ani odeslat.',
    connectionError: 'Chyba spojení se serverem.',
    experimentalFunction: 'Experimentální funkce',
    attribution: () => (
      <Attribution unknown="Licence mapy není specifikována" />
    ),
    unauthenticatedError:
      'Pro přístup k této funkci se nejprve prosím přihlašte.',
    confirmation: 'Potvrzení',
    export: 'Exportovat',
    success: 'Hotovo!',
    expiration: 'Expirace',
    privacyPolicy: 'Zásady ochrany osobních údajů',
    termsOfService: 'Obchodní podmínky',
    refundPolicy: 'Zásady vrácení peněz',
    infoAndLegal: 'Informace o mapě a právní podmínky',
    newOptionText: 'Přidat %value%',
    noOptionsText: 'Pro %value% nebylo nic nalezeno',
    deleteButtonText: 'Odebrat %value% ze seznamu',
    accept: 'Přijmout',
    externalService: 'Cizí služba s omezeními použití',
  },

  generic: {
    color: 'Barva',
    size: 'Velikost',
    weight: 'Tloušťka',
    width: 'Šířka',
  },

  theme: {
    light: 'Světlý režim',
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
    unwatch: 'E-mailová upozornění jsou zapnutá — vypnout',
    watch: 'E-mailová upozornění jsou vypnutá — zapnout',
    disabled: 'Tyto e-maily máte vypnuté v nastavení účtu',
    noEmail: 'Váš účet nemá potvrzenou e-mailovou adresu',
    title: 'E-mailová upozornění',
    stopped: ({ kind, title }) =>
      `E-maily o ${{ event: 'akci', picture: 'fotce' }[kind]}${title ? ` „${title}“` : ''} už nebudete dostávat.`,
    resumed: ({ kind, title }) =>
      `E-maily o ${{ event: 'akci', picture: 'fotce' }[kind]}${title ? ` „${title}“` : ''} budete znovu dostávat.`,
    filterStopped: ({ title }) =>
      `E-maily o nových akcích pro uložený filtr „${title}“ už nebudete dostávat.`,
    filterResumed: ({ title }) =>
      `E-maily o nových akcích pro uložený filtr „${title}“ budete znovu dostávat.`,
    filterGone:
      'Tento uložený filtr už neexistuje, takže e-maily pro něj už nepřijdou.',
    undo: 'Vrátit zpět',
    stop: 'Vypnout e-maily',
    openEvent: 'Otevřít akci',
    openPhoto: 'Otevřít fotku',
    settings: 'Nastavení e-mailů',
    invalid: 'Tento odkaz není platný.',
    gone: (kind) =>
      `${{ event: 'Tato akce', picture: 'Tato fotka' }[kind]} už neexistuje, takže e-maily o ní už nepřijdou.`,
  },

  comments: {
    none: 'Bez komentářů',
    login: 'Chcete-li se zapojit do diskuse, přihlaste se.',
    placeholder: 'Nový komentář',
    add: 'Přidat',
    edited: 'upraveno',
    deleted: 'Komentář byl smazán',
    removedByOwner: {
      event: 'Odstraněno organizátorem',
      picture: 'Odstraněno autorem fotky',
    },
    removedByModerator: 'Odstraněno moderátorem',
    deleteTitle: 'Smazat komentář',
    deleteMessage: 'Smazat tento komentář? Jeho text nelze obnovit.',
  },

  selections: {
    drawPoints: 'Bod',
    drawLines: 'Čára',
    drawPolygons: 'Polygón',
    drawPolygonHole: 'Díra v polygonu',
    tracking: 'Sledování',
    linePoint: 'Bod čáry',
    polygonPoint: 'Bod polygonu',
    objects: 'Objekt (POI)',
    event: 'Akce',
  },

  tools: {
    none: 'Zavřít nástroj',
    routePlanner: 'Vyhledávač tras',
    objects: 'Objekty (POI)',
    photos: 'Fotografie',
    drawPoints: 'Kreslení bodů',
    drawLines: 'Kreslení čar',
    drawPolygons: 'Kreslení polygonů',
    dataViewer: 'Kreslení a data',
    changesets: 'Změny v mapě',
    mapDetails: 'Detaily v mapě',
    tracking: 'Sledování',
    myMaps: 'Moje mapy',
    myMap: 'Moje mapa',
    gpsRecorder: 'GPS záznamník',
    toposcope: 'Orientační růžice',
    panorama: 'Panorama',
  },

  mainMenu: {
    title: 'Hlavní menu',
    logOut: 'Odhlásit',
    logIn: 'Přihlášení',
    account: 'Účet',
    mapFeaturesExport: 'Export mapových dat',
    gpsDevicesMapExports: 'Mapy pro GPS zařízení',
    embedMap: 'Vložit do webstránky',
    offlineMapExport: 'Export offline máp',
    supportUs: 'Podpořit Freemap',
    help: 'Pomoc',
    back: 'Zpět',
    mapLegend: 'Legenda mapy',
    contacts: 'Kontakty',
    feedback: 'Zpětná vazba',
    translationFeedback: 'Připomínky k překladu',
    facebook: 'Freemap na Facebooku',
    twitter: 'Freemap na Twitteru',
    youtube: 'Freemap na YouTube',
    github: 'Freemap na GitHub-u',
    mastodon: 'Freemap na Mastodonu',
    googlePlay: 'Freemap na Google Play',
    appStore: 'Freemap na App Store',
    automaticLanguage: 'Automaticky',
    mapToDocumentExport: 'Export mapy do obrázku/dokumentu',
    terrainModel: '3D model terénu',
    osmWiki: 'Dokumentační projekt OpenStreetMap ',
    wikiLink: 'https://wiki.openstreetmap.org/wiki/Cs:Main_Page',
    status: 'Stav služeb',
    language: 'Jazyk',
    manual: 'Příručka',
  },

  main: {
    title: shared.title,
    description: shared.description,
    clearMap: 'Vyčistit mapu',
    close: 'Zavřít',
    closeTool: 'Zavřít nástroj',
    locateMe: 'Kde jsem?',
    pickPlacePrompt: 'Klikněte do mapy tam, kde je místo',
    placeName: 'Název místa',
    addPlace: 'Přidat místo',
    locationError: 'Nepodařilo se získat pozici.',
    locationNoSignal: 'Zatím bez signálu GPS.',
    headingSource: 'Ukazatel směru',
    headingSources: {
      none: 'Skrytý',
      gps: 'Směr pohybu',
      compass: 'Kompas zařízení',
    },
    headingSourceHelp:
      'Směr pohybu pochází z GPS a zobrazuje se pouze při pohybu. Kompas zařízení funguje i vestoje, vyžaduje však oprávnění a může být nepřesný.',
    bearingLine: 'Vzdálenost a azimut',
    bearingLineHelp:
      'Během lokalizace vykreslí čáru mezi vaší polohou a zaměřovacím křížem uprostřed mapy, s popisem vzdálenosti a azimutu z vaší polohy ke kříži. Zobrazí se, jakmile mapu posunete mimo vaši polohu.',
    compassPermissionDenied: 'Přístup ke kompasu byl zamítnut.',
    compassUnavailable:
      'Žádná data z kompasu. Vaše zařízení ho nemusí mít, nebo je přístup k němu zablokován.',
    resetNorth: 'Natočit na sever',
    layFlat: 'Zrušit naklonění',
    tilt: 'Naklonit mapu',
    compassDrag: 'Tažením mapu otočíte a nakloníte',
    zoomIn: 'Přiblížit mapu',
    zoomOut: 'Oddálit mapu',
    devInfo: () => (
      <div>
        Toto je testovací verze portálu Freemap Slovakia. Pro ostrou verzi
        přejděte na <a href="https://www.freemap.sk/">www.freemap.sk</a>.
      </div>
    ),
    copyright: 'Licence mapy',
    cookieConsent: () => (
      <CookieConsent
        prompt="Některé funkce mohou vyžadovat cookies."
        local="Cookies lokálních nastavení a přihlášení pomocí sociálních sítí"
        analytics="Analytické cookies"
      />
    ),
    infoBars: {},
  },

  search: {
    showMore: 'Zobrazit více',
    recent: 'Nedávná hledání',
    places: 'Moje místa',
    inProgress: 'Hledám…',
    noResults: 'Nebyly nalezeny žádné výsledky',
    prompt: 'Zadejte lokalitu',
    routeFrom: 'Navigovat odsud',
    routeTo: 'Navigovat sem',
    fetchingError: ({ err }) =>
      addError(
        messages,
        'Nastala chyba při zpracování výsledků vyhledávání:',
        err,
      ),
    buttonTitle: 'Hledat',
    placeholder: 'Hledat místa a funkce',
    findPlace: 'Najít místo nebo adresu',
    result: 'Nález',
    keepOnMap: 'Ponechat v mapě',
    offlineHint:
      'Bez připojení k internetu lze najít pouze souřadnice, ohraničující box, čísla dlaždic (z/x/y) nebo vložený GeoJSON.',
    sources: {
      'nominatim-reverse': 'Reverzní geokódování',
      'overpass-nearby': 'Blízké objekty',
      'overpass-surrounding': 'Obsahující objekty',
      bbox: 'Ohraničující box',
      geojson: 'GeoJSON',
      tile: 'Dlaždice',
      coords: 'Souřadnice',
      place: 'Moje místo',
      'nominatim-forward': 'Geokódování',
      osm: 'OpenStreetMap',
      'wms:': 'WMS',
    },
    osmElementTypes: {
      node: 'Uzel',
      way: 'Cesta',
      relation: 'Relace',
    },
    commands: {
      caption: 'Funkce',
      keywords: {
        'tool-route-planner':
          'plánovač tras, trasa, navigace, itinerář, cyklo, výlet',
        'tool-draw-points': 'kreslení, značka, špendlík, poznámka',
        'tool-draw-lines': 'kreslení, měření vzdálenosti, délka, pravítko',
        'tool-draw-polygons': 'kreslení, měření plochy, oblast',
        'tool-import-file':
          'trasy, gpx, kml, kmz, tcx, geojson, import, nahrát, otevřít soubor',
        'tool-map-details': 'identifikovat, co je zde, wms',
        'tool-changesets': 'změny osm, sady změn, mapeři, přispěvatelé',
        'tool-tracking': 'sdílení polohy, sledování zařízení, živě, tracking',
        'tool-toposcope': 'vrcholy, kopce, obzor, růžice, toposkop, toposcope',
        'tool-panorama': '360, pohled, vrcholy, obzor, terén',
        'tool-gps-recorder': 'záznam trasy, nahrávání, logger',
        'modal-account': 'profil, můj účet, nastavení, odhlášení',
        'modal-login': 'přihlášení, účet',
        'modal-my-maps': 'uložené mapy, uložit mapu, sdílet mapu',
        'modal-map-features-export':
          'export, gpx, geojson, stáhnout data, uložit objekty',
        'modal-map-to-document-export':
          'export, tisk, pdf, png, jpeg, webp, svg, obrázek, plakát',
        'modal-terrain-model':
          '3d tisk, stl, tiskárna, reliéf, terén, výška, hory, plastický',
        'modal-offline-map-export':
          'export, offline, stáhnout dlaždice, mbtiles, sd karta',
        'modal-embed': 'iframe, embed, web, html kód, vložení',
        'modal-support-us': 'darovat, přispět, podpora, peníze',
        'modal-legend': 'značky, symboly, vysvětlivky',
        'modal-manual': 'nápověda, návod, dokumentace, manuál, help',
        'modal-about': 'kontakt, e-mail, mobilní aplikace',
        'modal-feedback':
          'nahlásit, hlášení, chyba, problém, bug, snímek obrazovky, screenshot, chyba v mapě, chybí, nápad, návrh, zlepšení, vylepšení, přání, překlad, feedback',
        'modal-map-manager':
          'nainstalované mapy, dostupné mapy, knihovna map, katalog, instalovat, odinstalovat, přidat mapy, další mapy, nastavení vrstev, vrstvy, správa map, panel nástrojů, nabídka, průhlednost, zkratka, vlastní mapy, vlastní mapa, wms, tms, přidat mapu',
        'modal-offline-maps': 'stažené mapy, úložiště',
        'modal-browse-cache': 'mezipaměť, dlaždice, úložiště',
        'modal-map-preferences':
          'nastavení, volby, průhlednost překrytí, jazyk názvů, cizí názvy, přepis do latinky',
        'modal-elevation-settings': 'výškový profil, nadmořská výška, graf',
        'clear-map-features': 'vyčistit, smazat vše, vymazat mapu',
        'weather-forecast':
          'meteo, teplota, déšť, sníh, vítr, bouřka, srážky, forecast',
        'view-north':
          'sever, kompas, otočit, otočení, natočení, azimut, zrušit otočení, rotate',
        'view-flat': 'naklonění, naklonit, 2d, shora, vyrovnat, tilt',
        'view-tilt':
          'naklonění, perspektiva, reliéf, terén, hory, výška, převýšení, zveličení, 3d model, tilt',
        'view-globe': 'zeměkoule, glóbus, svět, projekce, plochá mapa, globe',
        'layer-X': 'turistika, cyklo, běžky, jezdectví, koně, freemap',
        'layer-XK': 'turistické trasy, značky, kst',
        'layer-O': 'osm, mapnik, standardní',
        'layer-S': 'satelitní, ortofoto, snímky',
        'layer-J1': 'satelitní, ortofoto, snímky',
        'layer-J2': 'satelitní, ortofoto, snímky',
        'layer-J3': 'satelitní, ortofoto, snímky',
        'layer-d': 'mhd, autobusy, vlaky, jízdní řády',
        'layer-I': 'obrázky, galerie, fotky',
        'layer-A': 'akce, událost, výlet, túra, setkání, kalendář, events',
        'layer-w': 'wiki, články',
        'layer-n': 'openstreetmap, chyby, hlášení, mapování, poznámka',
        'layer-R': 'počasí, déšť, srážky, bouřka, předpověď',
        'layer-v': 'rozhled, výhled, přímá viditelnost, terén',
        'layer-7': 'stínování, reliéf, terén, výškopis, lidar',
        'layer-h':
          'stínování, reliéf, terén, výškopis, sklon, orientace, inverze',
        'layer-c': 'barva, prázdná, pozadí, podklad, výplň, tónování',
        'layer-l1': 'lesní cesty, nlc',
        'layer-l2': 'lesní cesty, nlc',
        'layer-FL': 'vektorová, openmaptiles, ulice',
        'layer-FP': 'vektorová, openmaptiles, světlá, šedá, podkladová',
        'layer-FD': 'vektorová, openmaptiles, tmavá, noční, černá',
        'layer-UC': 'vektorová, shortbread, ulice',
        'layer-UG': 'vektorová, shortbread, šedá, světlá, podkladová',
        'layer-UD': 'vektorová, shortbread, tmavá, noční',
        'layer-VO': 'vektorová',
        'layer-VS': 'vektorová',
        'layer-VD': 'vektorová',
        'layer-VT': 'vektorová',
        'layer-WDZ': 'stromy, les, dřeviny',
        'layer-WLT': 'les, lesy',
        'layer-WGE': 'geologie, horniny',
        'layer-WKA': 'parcely, katastrální mapa',
        'layer-wka': 'parcely, katastrální mapa',
        'layer-xs': 'sac, obtížnost, stezka, horolezectví, překryv',
        'layer-xq': 'smoothness, stav, cesta, výtluky, hrbolatá, překryv',
        'layer-xm': 'horské kolo, singletrack, enduro, sjezd, překryv',
        'layer-xh': 'turistika, trasa, značky, rozcestníky, překryv',
        'layer-xb': 'cyklo, kolo, mtb, trasa, překryv',
        'layer-xl': 'lyže, běžky, trasa, překryv',
        'layer-xr': 'jezdectví, koně, trasa, překryv',
        'layer-xa': 'hybrid, letecká, ortofoto, satelit, popisky, překryv',
        'layer-xc':
          'vrstevnice, izohypsy, výška, nadmořská výška, reliéf, contours, překryv',
        'layer-WHC': 'chemie vody, hydrologie',
        'manual-getting-started': 'základy, úvod, první kroky, nápověda',
        'manual-shortcuts': 'klávesnice, klávesy, zkratky',
        'manual-search':
          'nápověda, návod, hledat, najít, souřadnice, adresa, místo, ponechat na mapě',
        'manual-osm-notes':
          'nápověda, návod, poznámka, hlášení, chyba, openstreetmap, josm, id',
        'manual-route-planner':
          'nápověda, návod, navigace, trasa, plánování trasy, zastávky',
        'manual-maps':
          'nápověda, návod, vrstvy, podkladová mapa, překryv, správce map, knihovna, instalovat, předvolba, legenda, průhlednost',
        'manual-custom-maps':
          'nápověda, návod, vlastní mapa, wms, tms, adresa dlaždic, přidat mapu',
        'manual-shading':
          'nápověda, návod, stínování, reliéf, terén, výškopis, lidar, dmr, dem',
        'manual-weather-radar':
          'nápověda, návod, déšť, srážky, počasí, předpověď, bouřka, meteoradar',
        'manual-panorama':
          'nápověda, návod, 360, výhled, vrcholy, obzor, horizont, terén',
        'manual-viewshed':
          'nápověda, návod, viditelnost, rozhled, výhled, co je odtud vidět',
        'manual-toposcope':
          'nápověda, návod, orientační růžice, vrcholy, kopce, toposkop, tisk',
        'manual-map-export':
          'nápověda, návod, tisk, pdf, png, svg, jpeg, webp, obrázek, plakát, export mapy',
        'manual-objects':
          'nápověda, návod, poi, body zájmu, místa, kategorie, objekty, osm',
        'manual-map-details':
          'nápověda, návod, co je tady, detaily, prvky, osm prvek, historie, wms',
        'manual-changesets':
          'nápověda, návod, změny osm, sady změn, mapeři, přispěvatelé',
        'manual-my-maps':
          'nápověda, návod, uložené mapy, uložit mapu, sdílet mapu, účet, neuložené',
        'manual-account':
          'nápověda, návod, přihlášení, odhlášení, profil, token, api klíč, zrušit účet',
        'manual-gps-recorder':
          'nápověda, návod, záznam trasy, nahrávání, logger, android, na pozadí',
        'manual-ai':
          'nápověda, návod, ai, umělá inteligence, llm, chatgpt, claude, gemini, asistent, agent, webmcp, llms.txt',
        'manual-drawing':
          'nápověda, návod, měření, vzdálenost, plocha, čára, polygon, bod',
        'manual-tracks':
          'nápověda, návod, gpx, kml, trasa, import, výškový profil, obarvení, export',
        'manual-photos':
          'nápověda, návod, fotky, galerie, nahrát fotografie, obrázky',
        'manual-tracking':
          'nápověda, návod, sledování, sdílení polohy, nastavení zařízení, locus, osmand',
        'manual-offline':
          'nápověda, návod, stáhnout mapy, bez připojení, mezipaměť, cache, offline',
        'manual-devices':
          'nápověda, návod, garmin, locus, oruxmaps, geocaching, vložení do webu, otevřít v aplikaci',
        'manual-premium':
          'nápověda, předplatné, cena, platba, kredity, koupit, reklama, zrušit, vrácení peněz, premium',
        'manual-about':
          'openstreetmap, osm, spolek, komunita, mapování, přispívání, licence, atribuce, uvedení zdroje, copyright, komerční použití',
        'manual-events':
          'nápověda, akce, výlet, túra, vycházka, klub, kalendář, zájem, účast, organizátor',
        'manual-terrain-model':
          'nápověda, 3d tisk, tisk, tiskárna, stl, 3mf, reliéf, bambu',
        'manual-weather-forecast':
          'nápověda, meteo, teplota, sníh, vítr, nárazy, oblačnost, bouřka, hodinová',
      },
    },
  },

  mapLayers: {
    lookupStyle: 'Styl nálezu',
    resetApp: 'Obnovit aplikaci',
    resetAppConfirm:
      'Obnovit všechna nastavení aplikace na výchozí a znovu načíst stránku? Budete odhlášeni.',
    showAll: 'Zobrazit všechny mapy',
    filterMaps: 'Filtrovat mapy',
    noMapsFound: 'Žádné mapy nenalezeny',
    settings: 'Správa map',
    layers: 'Mapy',
    switch: 'Mapy',
    photoFilterWarning: 'Filtr fotografií je aktivní',
    eventFilterWarning: 'Filtr akcí je aktivní',
    interactiveLayerWarning: 'Datová vrstva je skryta',
    hiddenLayersWarning: 'Některé vrstvy jsou skryté',
    minZoomWarning: (minZoom) => `Dostupné až od přiblížení ${minZoom}`,
    outsideViewWarning: 'Aktuální výřez je mimo tuto mapu',
    offlineWarning: 'Tato mapa není uložena pro offline použití',
    letters: {
      S: 'Letecká',
      J1: 'Letecká (2017-2019)',
      J2: 'Letecká (2020-2022)',
      J3: 'Letecká (2022-2023)',
      O: 'OpenStreetMap',
      d: 'Veřejná doprava (ÖPNV)',
      X: outdoorMap,
      XK: 'Turistické trasy KST',
      I: 'Fotografie',
      l1: 'Lesní cesty NLC (2017)',
      l2: 'Lesní cesty NLC',
      w: 'Wikipedia',
      n: 'Poznámky OSM',
      R: 'Meteoradar',
      v: 'Viditelnost',
      '7': 'Detailní stínování terénu',
      VO: 'OpenStreetMap Vektorová',
      VS: 'Streets Vektorová',
      VD: 'Dataviz Vektorová',
      VT: 'Outdoor Vektorová',
      h: 'Parametrické stínování terénu',
      c: 'Jednobarevná plocha',
      M: 'Fotografie z Wikimedia Commons',
      WDZ: 'Dřevinné složení',
      WLT: 'Lesní typy',
      WGE: 'Geologická',
      WKA: 'Katastr',
      wka: 'Katastr',
      xs: 'Náročnost stezek',
      xq: 'Kvalita povrchu cest',
      xm: 'Obtížnost MTB tras',
      xh: 'Turistické trasy',
      xb: 'Cyklotrasy',
      xl: 'Lyžařské trasy',
      xr: 'Jezdecké trasy',
      xa: 'Outdoorová mapa bez podkladu',
      xc: 'Vrstevnice',
      WHC: 'Hydrochemická',
      A: 'Akce',
    },
    customBase: 'Vlastní mapa',
    terrainModels: 'výškové modely',
    type: {
      map: 'mapa',
      data: 'data',
      photos: 'fotografie',
      routing: 'vyhledávání tras',
    },
    attr: {
      osmData: '©\xa0přispěvatelé OpenStreetMap',
      fixTheMap: 'nahlásit chybu v mapě',
      maptiler: (
        <MaptilerAttribution
          tilesFrom="Vektorové dlaždice z"
          hostedBy="hostované na"
        />
      ),
      photosCc: 'různé licence Creative Commons',
    },
    mapManager: 'Správce map',
    installedMaps: 'Nainstalované mapy',
    availableMaps: 'Dostupné mapy',
    allMatchesInManager: 'Všechny výsledky ve správci map',
    newCustomMap: 'Nová vlastní mapa',
    activate: 'Aktivovat',
    layersPanel: 'Vrstvy mapy',
    base: 'Základní vrstvy',
    overlay: 'Překryvné vrstvy',
    url: 'Šablona URL',
    minZoom: 'Minimální přiblížení',
    maxNativeZoom: 'Maximální přirozené přiblížení',
    extraScales: 'Další rozlišení',
    scaleWithDpi: 'Škálovat podle DPI',
    tiled: 'Načítat po dlaždicích',
    tiledHelp:
      'WMS se ve výchozím nastavení vyžádá jako jeden obrázek celého výřezu: jeden požadavek místo desítek a popisky nepřeříznuté na hranicích dlaždic. Dlaždice zapněte pro server, který omezuje velikost obrázku nebo který dlaždice ukládá do mezipaměti — za cenu dávky požadavků na každý výřez.',
    preferences: 'Předvolby mapy',
    brightness: 'Jas mapy',
    showFeatures: 'Zobrazit datovou vrstvu',
    maxZoom: 'Maximální přiblížení',
    zoomSnap: 'Krok přiblížení',
    zoomSnapFree: 'Volně',
    prefSections: {
      controls: 'Ovládání',
      display: 'Zobrazení',
      labels: 'Popisky vektorových map',
      location: 'Poloha',
    },
    dragRotation: 'Otáčení pravým tlačítkem myši',
    dragRotationHints: {
      linear: 'Tažení doprava otáčí pohled doprava, ať je kurzor kdekoli.',
      circular:
        'Mapa následuje kurzor kolem středu obrazovky, takže nad středem se otáčí opačně.',
      pointer:
        'Tažení doprava otáčí pohled doprava a bod, kde tažení začalo, zůstává na místě.',
    },
    dragRotations: {
      linear: 'Rovnoměrně',
      circular: 'Jako kolo',
      pointer: 'Kolem kurzoru',
    },
    zoomSnapHelp:
      'Nejmenší změna přiblížení kolečkem a obdélníkem: 1 drží celé úrovně, Volně zastaví kdekoli. Přiblížení prsty na dotykové obrazovce zůstane tam, kde ho prsty nechají. + a – jdou vždy na nejbližší celou úroveň.',
    zoomSnapWhen:
      'Jen pro rastrové mapy; vektorové mapy a 3D se přibližují volně.',
    pixelExact: 'Dlaždice přesně na pixely',
    pixelExactHelp:
      'Každý pixel dlaždice připadne právě na jeden pixel obrazovky, takže dlaždice zůstanou ostré i na displeji s neceločíselným poměrem pixelů, např. 1,25 nebo 1,75. Mapa pak vypadá o něco větší nebo menší. Přesná je na úrovních přiblížení, na kterých končí krok přiblížení.',
    terrain3dModel: '3D model',
    terrain3dModelNone: 'Žádný',
    terrain3dModelNoneHint: 'Bez reliéfu: nakloněná mapa zůstane rovná.',
    terrain3dModelTerrain: 'Terén',
    terrain3dModelTerrainHint: 'Holý terén, všude.',
    terrain3dModelSurface: 'Povrch',
    terrain3dModelSurfaceHint:
      'Povrch s lesem a budovami na Slovensku, jinde holý terén.',
    terrain3dExaggeration: 'Zvýraznění výšek',
    globe: 'Glóbus',
    featureScale: 'Velikost prvků',
    featureScaleHelp:
      'Zvětšuje vykreslené popisky a čáry. Rastrové mapy mohou být méně ostré. Nemá vliv na satelitní, stínované ani WMS vrstvy. Při dlaždicích přesně na pixely mají rastrové mapy jen některé z velikostí.',
    featureScaleVector: 'Vektorové mapy:',
    featureScaleRaster: 'Rastrové mapy:',
    background: 'Pozadí mapy',
    backgroundHelp:
      'Zobrazí se všude, kde žádná vrstva nekreslí: bez podkladové mapy, vedle podkladové mapy, která pokrývá jen část světa nebo je průhledná, a tam, kde se dlaždice ještě načítají.',
    backgroundCheckerboard: 'Šachovnice',
    labels: {
      language: 'Jazyk',
      languageHelp:
        'Názvy se budou zobrazovat ve zvoleném jazyce, pokud jsou v něm definovány v OpenStreetMap.',
      app: 'Jazyk aplikace',
      local: 'Místní názvy',
      latin: 'Latinka místo jiného písma',
      latinHelp: (
        <>
          Zobrazovat názvy v latince, pokud jsou definovány v OpenStreetMap,
          název ve zvoleném jazyce chybí a místní název je v písmu, které
          zvolený jazyk nepoužívá. Například: <i>Agrinio</i> místo{' '}
          <i>Αγρίνιο</i>
        </>
      ),
      both: 'I místní názvy',
      bothHelp: (
        <>
          Zobrazovat i místní název, pokud se liší. Například:{' '}
          <i>Vídeň, Wien</i>
        </>
      ),
    },
    layer: {
      layer: 'Vrstva',
      base: 'Základní',
      overlay: 'Překryvná',
    },
    showMore: 'Ukázat více map',
    technology: 'Typ',
    technologies: {
      tile: 'Obrázkové dlaždice (TMS, XYZ)',
      maplibre: 'Vektor (MapLibre)',
      wms: 'WMS',
      parametricShading: 'Parametrické stínování',
      color: 'Barva',
    },
    loadWmsLayers: 'Načíst vrstvy',
    serverNotResponding: ({ name }) => (
      <>
        Server mapy <b>{name}</b> neodpovídá.
      </>
    ),
    noWebGl:
      'Mapu nelze zobrazit, protože v tomto prohlížeči není dostupné WebGL2. Zapněte v nastavení prohlížeče grafickou (hardwarovou) akceleraci nebo prohlížeč aktualizujte a poté stránku načtěte znovu.',
    offlineMaps: 'Offline mapy',
    browseCache: 'Ukládání při prohlížení',
    legacy: 'zastaralá',
    legacyMapWarning: ({ from, to }) => (
      <>
        Zobrazená mapa <b>{messages.mapLayers.letters[from]}</b> je zastaralá.
        Přepnout na moderní <b>{messages.mapLayers.letters[to]}</b>?
      </>
    ),
  },

  elevationChart: {
    distance: 'Vzdálenost [km]',
    ele: `Nadm. výška [${masl}]`,
    fetchError: ({ err }) =>
      addError(messages, 'Nastala chyba při získávání výškového profilu', err),
    settings: 'Předvolby nadmořské výšky',
    settingsHelp:
      'První dvě nastavení opravují model terénu, takže platí všude, kde se výška čte z něj: u plánovaných tras, nakreslených linií a měření a u importovaných tras, kterým jste výšku nahradili ze serveru. Zaznamenaná nadmořská výška — živé sledování nebo trasa, kterou jste ponechali tak, jak byla zaznamenána — zůstává nedotčená. Exportované soubory si vždy zachovají vlastní výšku.',
    windowOff: 'vypnuto',
    windowWholeLine: 'celá trasa',
    despike: 'Odstranit špice',
    despikeHelp:
      'Když je cesta nakreslená pár metrů vedle vozovky, kterou popisuje, model terénu vrátí výšku svahu nebo skalní stěny vedle ní. Špice užší než polovina této hodnoty se odstraní a profil se mírně zaoblí; širší se zachovají, protože jde o skutečný terén. Nula funkci vypne.',
    ditchFill: 'Zaplnit příkopy modelu terénu',
    ditchFillHelp:
      'Detailní národní modely terénu, dostupné v některých zemích, bývají upraveny pro hydrologii: u každého propustku vyřežou přes cestu příkop. Prohlubně užší než tato hodnota se zaplní; širší se zachovají, protože jde o skutečný terén. Nula funkci vypne a tam, kde se používá globální model, nemění nic.',
    gradeWindow: 'Okno pro sklon',
    gradeWindowHelp:
      'Když ukážete na výškový profil, místo se vyznačí na mapě spolu s tím, jaký je tam sklon. Sklon se průměruje na úseku této délky kolem daného bodu, aby pár metrů nepřesnosti GPS nevypadalo jako stěna. Nula jej měří jen na tom úseku, na kterém dané místo stojí; druhý konec stupnice jej měří najednou přes celou trasu, tedy udává její převýšení na celé její délce — u rovné měřicí linie je to úhel, pod kterým je jeden konec vidět z druhého.',
  },

  errorCatcher: {
    html: getErrorMarkup,
    reload: 'Znovu načíst stránku',
    loadInitialPage: 'Načíst úvodní stránku',
    resetLocalData: 'Smazat lokální data a načíst úvodní stránku',
  },

  // check/improve translation
  mapCtxMenu: {
    centerMap: 'Zde centrovat mapu',
    measurePosition: 'Zjistit souřadnice a výšku bodu',
    addPoint: 'Zde přidat bod',
    startLine: 'Zde začít křeslit/měřit vzdálenost',
    startArea: 'Začít zde kreslit polygon, měřit plochu',
    queryFeatures: 'Zjistit detaily v okolí',
    showPhotos: 'Zobrazit fotky v okolí',
    weatherForecast: 'Předpověď počasí',
    thisPlace: 'Toto místo',
    about: {
      drawnLine: 'Kreslená čára',
      drawnPolygon: 'Kreslený polygon',
      selectedLine: 'Vybraná čára',
      line: 'Tato čára',
      polygon: 'Tento polygon',
      hole: 'Tato díra',
      point: 'Tento bod',
      route: 'Tato trasa',
      result: 'Tento výsledek',
      object: 'Tento objekt',
      device: 'Toto zařízení',
    },
    removeFromMap: 'Odstranit z mapy',
  },

  errorStatus: {
    100: 'Pokračovat',
    101: 'Přepínání protokolů',
    102: 'Zpracovává se',
    103: 'Předběžné hlavičky',
    200: 'OK',
    201: 'Vytvořeno',
    202: 'Přijato',
    203: 'Neoficiální informace',
    204: 'Žádný obsah',
    205: 'Reset obsahu',
    206: 'Částečný obsah',
    207: 'Vícestavový',
    208: 'Již oznámeno',
    226: 'IM použito',
    300: 'Více možností',
    301: 'Trvale přesunuto',
    302: 'Nalezeno',
    303: 'Přesměruj jinam',
    304: 'Neměněno',
    305: 'Použij proxy',
    306: 'Přepněte proxy',
    307: 'Dočasné přesměrování',
    308: 'Trvalé přesměrování',
    400: 'Špatný požadavek',
    401: 'Neautorizováno',
    402: 'Platba vyžadována',
    403: 'Zakázáno',
    404: 'Nenalezeno',
    405: 'Metoda není povolena',
    406: 'Nepřijatelné',
    407: 'Požadována proxy autentizace',
    408: 'Vypršel čas požadavku',
    409: 'Konflikt',
    410: 'Zánik',
    411: 'Vyžadována délka',
    412: 'Předpoklad selhal',
    413: 'Náklad příliš velký',
    414: 'URI příliš dlouhé',
    415: 'Nepodporovaný typ média',
    416: 'Požadovaný rozsah není dostupný',
    417: 'Očekávání selhalo',
    418: 'Jsem čajová konvice',
    421: 'Nesprávně směrovaná požadavka',
    422: 'Nezpracovatelná entita',
    423: 'Uzamčeno',
    424: 'Selhání závislosti',
    425: 'Příliš brzy',
    426: 'Vyžaduje upgrade',
    428: 'Vyžadován předpoklad',
    429: 'Příliš mnoho požadavků',
    431: 'Pole hlavičky požadavku jsou příliš velká',
    451: 'Nedostupné z právních důvodů',
    500: 'Interní chyba serveru',
    501: 'Není implementováno',
    502: 'Špatná brána',
    503: 'Služba není dostupná',
    504: 'Vypršel čas brány',
    505: 'HTTP verze není podporována',
    506: 'Varianty se vyjednávají',
    507: 'Nedostatečné úložiště',
    508: 'Zjištěná smyčka',
    510: 'Nerozšířeno',
    511: 'Vyžadována síťová autentizace',
  },
};

export default messages;
