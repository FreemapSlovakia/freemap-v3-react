import { MaptilerAttribution } from '@app/components/MaptilerAttribution.js';
import { CookiesConsentText } from '@features/auth/components/CookiesConsentText.js';
import { CookieConsent } from '@features/cookieConsent/components/CookieConsent.js';
import { Attribution } from '@shared/components/Attribution.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError, type Messages } from './messagesInterface.js';
import shared from './pl-shared.js';

const masl = 'm\xa0n.p.m.'; // metry nad poziomem morza

const getErrorMarkup = (ticketId?: string) => `
<h1>Błąd aplikacji</h1>
<p>
  ${
    ticketId
      ? `Błąd został automatycznie zgłoszony pod identyfikatorem <b>${ticketId}</b>.`
      : ''
  }
  Błąd można zgłosić ${
    ticketId ? 'także ' : ''
  }na <a href="https://github.com/FreemapSlovakia/freemap-v3-react/issues/new" target="_blank" rel="noopener noreferrer">GitHubie</a>,
  lub wysłać nam szczegóły na adres <a href="mailto:freemap@freemap.sk?subject=Zgłoszenie%20błędu%20na%20www.freemap.sk">freemap@freemap.sk</a>.
</p>
<p>
  Dziękujemy.
</p>`;

const outdoorMap = 'Outdoorowa';

const messages: DeepPartialWithRequiredObjects<Messages> = {
  general: {
    cancelAutoClose: 'Anuluj automatyczne zamknięcie',
    iso: 'pl_PL',
    elevationProfile: 'Profil wysokościowy',
    save: 'Zapisz',
    cancel: 'Anuluj',
    modify: 'Edytuj',
    delete: 'Usuń',
    remove: 'Usuń',
    close: 'Zamknij',
    collapse: 'Zwiń',
    expand: 'Rozwiń',
    showMore: 'Pokaż więcej',
    apply: 'Zastosuj',
    exitFullscreen: 'Zamknij tryb pełnoekranowy',
    fullscreen: 'Pełny ekran',
    yes: 'Tak',
    no: 'Nie',
    masl,
    viewpoint: 'Punkt obserwacji',
    eyeHeight: 'Wysokość oczu',
    eyeHeightHint:
      'Jak wysoko nad ziemią jest punkt obserwacji — wieża albo dron, a nie wysokość nad poziomem morza.',
    maxVisibleDistance: 'Maks. widoczna odległość',
    info: 'Informacje',
    terrain: {
      bareEarth:
        'Model terenu to naga ziemia: nie ma w nim lasów ani budynków, więc teren, który zasłoniłby las, traktowany jest jako odsłonięty. To zdecydowanie największe źródło błędu.',
      coverage:
        'Szczegółowość zależy od kraju. Tam, gdzie istnieje krajowy model z lotniczego skaningu laserowego, bliskie otoczenie jest ostre; gdzie indziej odpowiada globalny model 30 m.',
    },
    copyCode: 'Skopiuj kod',
    markdown: {
      write: 'Pisanie',
      preview: 'Podgląd',
      hint: () => (
        <>
          Tekst można formatować za pomocą składni{' '}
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
    loading: 'Ładowanie…',
    placeAway: ({ name, distance }) => `${name}, ${distance} stąd`,
    ok: 'OK',
    preventShowingAgain: 'Nie pokazuj ponownie',
    closeWithoutSaving: 'Zamknąć okno bez zapisywania zmian?',
    resetToDefaults: 'Przywróć domyślne',
    back: 'Wstecz',
    valueRange: ({ min, max }) => (
      <>
        Podaj wartość z zakresu od {min} do {max}.
      </>
    ),
    valueAbove: ({ min }) => <>Podaj wartość większą niż {min}.</>,
    invalidUrl: 'Podaj adres URL zaczynający się od http:// lub https://.',
    internalError: ({ ticketId }) => (
      <span dangerouslySetInnerHTML={{ __html: getErrorMarkup(ticketId) }} />
    ),
    processorError: ({ err }) => addError(messages, 'Błąd aplikacji', err),
    seconds: 'sekundy',
    minutes: 'minuty',
    meters: 'metry',
    createdAt: 'Utworzono',
    modifiedAt: 'Zmieniono',
    actions: 'Akcje',
    add: 'Dodaj nowy',
    clear: 'Wyczyść',
    convertToDrawing: 'Przekształć na rysunek',
    toggleObjectType: 'Kliknij, aby pokazać lub ukryć obiekty tego typu',
    copyToDrawing: 'Kopiuj do rysunku',
    copyTo: ({ tool }) => <>Kopiuj do narzędzia {tool}</>,
    convertAllToDrawing: 'Przekształć wszystko na rysunek',
    openIn: ({ what }) => <>Otwórz w {what}</>,
    panoramaFromHere: 'Panorama stąd',
    viewshedFromHere: 'Widoczność stąd',
    toposcopeFromHere: 'Tablica panoramiczna stąd',
    lookAtInPanorama: 'Spójrz na to w panoramie',
    locationActions: 'Akcje dla tego miejsca',
    convert: {
      geometry: 'Geometria',
      pointOnly: 'Tylko punkt',
      fullGeometry: 'Własna geometria',
      label: 'Etykieta',
      labelHint: 'Wpisz {p:name}, aby narysować właściwość o nazwie name.',
      labelMode: 'Zapisz etykietę jako',
      preview: 'Podgląd',
      labelTemplate: 'Szablon',
      labelResolved: 'Zwykły tekst',
      properties: 'Właściwości do przeniesienia',
      noProperties: 'Nie ma czego przenieść.',
      labelKeysKept: 'Właściwość użyta w etykiecie jest przenoszona zawsze.',
    },
    simplify: {
      title: 'Uprość',
      deviation: 'Maksymalne odchylenie',
      none: 'brak',
      vertices: ({ from, to }) => (
        <>
          Punkty: {from} → {to}
        </>
      ),
    },
    copyUrl: 'Skopiuj URL',
    copyPageUrl: 'Skopiuj URL strony',
    savingError: ({ err }) => addError(messages, 'Błąd zapisu', err),
    loadError: ({ err }) => addError(messages, 'Błąd ładowania', err),
    deleteError: ({ err }) => addError(messages, 'Błąd usuwania', err),
    operationError: ({ err }) => addError(messages, 'Błąd operacji', err),
    deleted: 'Usunięto.',
    saved: 'Zapisano.',
    visual: 'Widok',
    drawingTool: 'Narzędzie rysowania',
    copyOk: 'Skopiowano do schowka.',
    inAppBrowser:
      'Ta strona jest otwarta we wbudowanej przeglądarce innej aplikacji, bez logowania i ustawień Freemap. Można ją otworzyć poza nią albo skopiować link i wkleić go w pole wyszukiwania zainstalowanego Freemap.',
    openInApp: 'Otwórz w aplikacji',
    openInSafari: 'Otwórz w Safari',
    copyLink: 'Kopiuj link',
    noCookies: () => (
      <>
        Ta funkcja wymaga akceptacji{' '}
        <CookiesConsentText>plików cookies</CookiesConsentText>.
      </>
    ),
    name: 'Nazwa',
    icon: 'Ikona',
    iconChoose: 'Wybierz ikonę…',
    iconNone: 'Bez ikony',
    iconSearch: 'Szukaj ikon',
    load: 'Wczytaj',
    unknown: 'Nieznane',
    enablePopup: 'Włącz wyskakujące okna dla tej strony w swojej przeglądarce.',
    broadcastChannelUnsupported:
      'Ta czynność nie jest obsługiwana w tej przeglądarce (BroadcastChannel jest niedostępny, np. w trybie prywatnym lub w przeglądarce wbudowanej w aplikację). Użyj zwykłego okna w nowoczesnej przeglądarce.',
    componentLoadingError:
      'Błąd ładowania komponentu. Sprawdź swoje połączenie z internetem.',
    offline: 'Brak połączenia z internetem.',
    offlineUnavailable: 'Niedostępne bez połączenia z internetem.',
    offlineToolUnavailable:
      'To narzędzie nie może niczego wczytać bez połączenia z internetem.',
    offlineNotice:
      'Brak połączenia z internetem, więc nie można tu niczego wczytać ani wysłać.',
    connectionError: 'Błąd połączenia z serwerem.',
    experimentalFunction: 'Funkcja eksperymentalna',
    attribution: () => (
      <Attribution unknown="Licencja mapy nie została określona" />
    ),
    unauthenticatedError: 'Zaloguj się, aby uzyskać dostęp do tej funkcji.',
    confirmation: 'Potwierdzenie',
    export: 'Eksportuj',
    success: 'Gotowe!',
    expiration: 'Wygasa',
    privacyPolicy: 'Polityka prywatności',
    termsOfService: 'Warunki korzystania z usługi',
    refundPolicy: 'Zasady zwrotu pieniędzy',
    infoAndLegal: 'Informacje o mapie i kwestie prawne',
    newOptionText: 'Dodaj %value%',
    noOptionsText: 'Brak wyników dla %value%',
    deleteButtonText: 'Usuń %value% z listy',
    accept: 'Zaakceptować',
    externalService: 'Usługa zewnętrzna z ograniczeniami użytkowania',
    noDrawingTool: 'Zaznaczanie',
  },
  generic: {
    color: 'Kolor',
    size: 'Rozmiar',
    weight: 'Grubość',
    width: 'Szerokość',
  },
  theme: {
    light: 'Jasny tryb',
    dark: 'Ciemny tryb',
    auto: 'Tryb automatyczny',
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
    unwatch: 'Powiadomienia e-mail są włączone — wyłącz',
    watch: 'Powiadomienia e-mail są wyłączone — włącz',
    disabled: 'Te e-maile są wyłączone w ustawieniach konta',
    noEmail: 'Konto nie ma potwierdzonego adresu e-mail',
    title: 'Powiadomienia e-mail',
    stopped: ({ kind, title }) =>
      `E-maile o ${{ event: 'wydarzeniu', picture: 'zdjęciu' }[kind]}${title ? ` „${title}”` : ''} nie będą już wysyłane.`,
    resumed: ({ kind, title }) =>
      `E-maile o ${{ event: 'wydarzeniu', picture: 'zdjęciu' }[kind]}${title ? ` „${title}”` : ''} będą znów wysyłane.`,
    filterStopped: ({ title }) =>
      `E-maile o nowych wydarzeniach dla zapisanego filtra „${title}” nie będą już wysyłane.`,
    filterResumed: ({ title }) =>
      `E-maile o nowych wydarzeniach dla zapisanego filtra „${title}” będą znów wysyłane.`,
    filterGone:
      'Ten zapisany filtr już nie istnieje, więc e-maile dla niego nie będą już wysyłane.',
    undo: 'Cofnij',
    stop: 'Wyłącz e-maile',
    openEvent: 'Otwórz wydarzenie',
    openPhoto: 'Otwórz zdjęcie',
    settings: 'Ustawienia e-maili',
    invalid: 'Ten link jest nieprawidłowy.',
    gone: (kind) =>
      `${{ event: 'To wydarzenie', picture: 'To zdjęcie' }[kind]} już nie istnieje, więc e-maile na jego temat nie będą już wysyłane.`,
  },

  comments: {
    none: 'Brak komentarzy',
    login: 'Aby wziąć udział w dyskusji, należy się zalogować.',
    placeholder: 'Nowy komentarz',
    add: 'Dodaj',
    edited: 'edytowano',
    deleted: 'Komentarz usunięty',
    removedByOwner: {
      event: 'Usunięty przez organizatora',
      picture: 'Usunięty przez autora zdjęcia',
    },
    removedByModerator: 'Usunięty przez moderatora',
    deleteTitle: 'Usuń komentarz',
    deleteMessage: 'Usunąć ten komentarz? Jego treści nie da się przywrócić.',
  },

  selections: {
    drawPoints: 'Punkt',
    drawLines: 'Linia',
    drawPolygons: 'Wielokąt',
    drawPolygonHole: 'Otwór w wielokącie',
    tracking: 'Śledzenie',
    linePoint: 'Punkt linii',
    polygonPoint: 'Punkt wielokąta',
    objects: 'Obiekt (POI)',
    event: 'Wydarzenie',
  },
  tools: {
    none: 'Zamknij narzędzie',
    routePlanner: 'Wyszukiwarka tras',
    objects: 'Obiekty (POI)',
    photos: 'Zdjęcia',
    drawPoints: 'Rysowanie punktów',
    drawLines: 'Rysowanie linii',
    drawPolygons: 'Rysowanie wielokątów',
    dataViewer: 'Trasy i dane',
    changesets: 'Zmiany na mapie',
    mapDetails: 'Szczegóły mapy',
    tracking: 'Śledzenie na żywo',
    myMaps: 'Moje mapy',
    myMap: 'Moja mapa',
    gpsRecorder: 'Rejestrator GPS',
    toposcope: 'Tablica panoramiczna',
    panorama: 'Panorama',
  },
  mainMenu: {
    title: 'Menu główne',
    logOut: 'Wyloguj się',
    logIn: 'Zaloguj się',
    account: 'Konto',
    mapFeaturesExport: 'Eksport danych mapy',
    gpsDevicesMapExports: 'Mapy dla urządzeń GPS',
    embedMap: 'Osadź mapę',
    offlineMapExport: 'Eksport map offline',
    supportUs: 'Wesprzyj Freemap',
    help: 'Informacje i pomoc',
    back: 'Wstecz',
    mapLegend: 'Legenda mapy',
    contacts: 'Kontakt',
    facebook: 'Freemap na Facebooku',
    twitter: 'Freemap na Twitterze',
    youtube: 'Freemap na YouTube',
    github: 'Freemap na GitHubie',
    mastodon: 'Freemap na Mastodonie',
    googlePlay: 'Freemap w Google Play',
    appStore: 'Freemap w App Store',
    automaticLanguage: 'Automatyczny',
    mapToDocumentExport: 'Eksport mapy do obrazu/dokumentu',
    terrainModel: 'Model 3D terenu',
    osmWiki: 'Dokumentacja OpenStreetMap',
    wikiLink: 'https://wiki.openstreetmap.org/wiki/Pl:Main_Page',
    status: 'Stan usług',
    language: 'Język',
    manual: 'Podręcznik',
  },
  main: {
    infoBars: {},
    title: shared.title,
    description: shared.description,
    clearMap: 'Wyczyść elementy mapy',
    close: 'Zamknij',
    closeTool: 'Zamknij narzędzie',
    locateMe: 'Pokaż moją pozycję',
    pickPlacePrompt: 'Kliknij na mapie położenie miejsca',
    placeName: 'Nazwa miejsca',
    addPlace: 'Dodaj miejsce',
    locationError: 'Błąd pobierania pozycji.',
    locationNoSignal: 'Nadal brak sygnału GPS.',
    headingSource: 'Wskaźnik kierunku',
    headingSources: {
      none: 'Ukryty',
      gps: 'Kierunek ruchu',
      compass: 'Kompas urządzenia',
    },
    headingSourceHelp:
      'Kierunek ruchu pochodzi z GPS i jest widoczny tylko podczas ruchu. Kompas urządzenia działa też w bezruchu, ale wymaga zgody i bywa niedokładny.',
    bearingLine: 'Odległość i azymut',
    bearingLineHelp:
      'Podczas lokalizowania rysuje linię między bieżącą pozycją a celownikiem na środku mapy, opisaną odległością i azymutem z bieżącej pozycji do celownika. Pojawia się po przesunięciu mapy poza bieżącą pozycję.',
    compassPermissionDenied: 'Odmówiono dostępu do kompasu.',
    compassUnavailable:
      'Brak danych kompasu. Urządzenie może go nie mieć lub dostęp jest zablokowany.',
    resetNorth: 'Obróć na północ',
    layFlat: 'Wyłącz pochylenie',
    showIn3d: 'Pokaż w 3D',
    compassDrag: 'Przeciąganie obraca i pochyla mapę',
    zoomIn: 'Powiększ',
    zoomOut: 'Pomniejsz',
    devInfo: () => (
      <div>
        To jest wersja testowa Freemap Slovakia. Przejdź do wersji produkcyjnej
        na <a href="https://www.freemap.sk/">www.freemap.sk</a>.
      </div>
    ),
    copyright: 'Prawa autorskie',
    cookieConsent: () => (
      <CookieConsent
        prompt="Niektóre funkcje mogą wymagać plików cookies."
        local="Cookies ustawień lokalnych i logowania przez sieci społecznościowe"
        analytics="Analityczne cookies"
      />
    ),
  },

  search: {
    showMore: 'Pokaż więcej',
    recent: 'Ostatnie wyszukiwania',
    places: 'Moje miejsca',
    offlineHint:
      'Bez połączenia z internetem można znaleźć tylko współrzędne, obszar ograniczający, numery kafelków (z/x/y) lub wklejony GeoJSON.',
    inProgress: 'Wyszukiwanie…',
    noResults: 'Brak wyników',
    prompt: 'Wprowadź miejsce',
    routeFrom: 'Trasa stąd',
    routeTo: 'Trasa tutaj',
    fetchingError: ({ err }) =>
      addError(messages, 'Błąd podczas wyszukiwania', err),
    buttonTitle: 'Szukaj',
    placeholder: 'Szukaj miejsc i funkcji',
    findPlace: 'Szukaj miejsca lub adresu',
    result: 'Wynik',
    keepOnMap: 'Zachowaj na mapie',
    sources: {
      'nominatim-reverse': 'Odwrotne geokodowanie',
      'overpass-nearby': 'Obiekty w pobliżu',
      'overpass-surrounding': 'Obiekty zawierające',
      bbox: 'Obszar ograniczający',
      geojson: 'GeoJSON',
      tile: 'Kafelek',
      coords: 'Współrzędne',
      place: 'Moje miejsce',
      'nominatim-forward': 'Geokodowanie',
      osm: 'OpenStreetMap',
      'wms:': 'WMS',
    },
    osmElementTypes: {
      node: 'Węzeł',
      way: 'Linia',
      relation: 'Relacja',
    },
    commands: {
      caption: 'Funkcje',
      keywords: {
        'tool-route-planner': 'nawigacja, planer tras, trasa, wycieczka, rower',
        'tool-draw-points': 'rysowanie, znacznik, pinezka, notatka',
        'tool-draw-lines': 'rysowanie, pomiar odległości, długość, linijka',
        'tool-draw-polygons': 'rysowanie, pomiar powierzchni, obszar',
        'tool-import-file':
          'gpx, kml, kmz, tcx, geojson, import, wgraj, otwórz plik',
        'tool-map-details': 'identyfikuj, co tu jest, wms',
        'tool-changesets': 'zmiany osm, zestawy zmian, mapowicze, edycje',
        'tool-tracking':
          'udostępnianie pozycji, śledzenie urządzenia, na żywo, tracking',
        'tool-toposcope': 'szczyty, góry, horyzont, toposkop, toposcope',
        'tool-panorama': '360, widok, szczyty, horyzont, teren',
        'tool-gps-recorder': 'nagrywanie śladu, rejestrator, zapis',
        'modal-account': 'profil, moje konto, ustawienia, wyloguj',
        'modal-login': 'zaloguj się, konto',
        'modal-my-maps': 'zapisane mapy, zapisz mapę, udostępnij mapę',
        'modal-map-features-export': 'eksport, gpx, geojson, pobierz dane',
        'modal-map-to-document-export':
          'eksport, drukuj, pdf, png, jpeg, webp, svg, obraz, plakat',
        'modal-terrain-model':
          'druk 3d, stl, drukarka, rzeźba terenu, makieta, wysokość, góry',
        'modal-offline-map-export':
          'eksport, offline, pobierz kafelki, mbtiles, karta sd',
        'modal-embed': 'iframe, osadź, strona www, kod html',
        'modal-support-us': 'wesprzyj, darowizna, wsparcie, pieniądze',
        'modal-legend': 'symbole, legenda mapy',
        'modal-manual': 'pomoc, instrukcja, poradnik, dokumentacja, help',
        'modal-about':
          'kontakt, e-mail, opinie, zgłoś, błąd, problem, bug, aplikacja mobilna',
        'modal-map-manager':
          'zainstalowane mapy, dostępne mapy, biblioteka map, katalog, zainstaluj, odinstaluj, dodaj mapy, więcej map, konfiguracja warstw, warstwy, zarządzanie mapami, pasek narzędzi, menu, przezroczystość, skrót, własne mapy, własna mapa, wms, tms, dodaj źródło mapy',
        'modal-offline-maps': 'pobrane mapy, pamięć',
        'modal-browse-cache': 'pamięć podręczna, kafelki, cache',
        'modal-map-preferences':
          'ustawienia, opcje, przezroczystość nakładek, język nazw, obce nazwy, transliteracja',
        'modal-elevation-settings': 'profil wysokościowy, wysokość, wykres',
        'clear-map-features': 'usuń wszystko, wyczyść, zresetuj mapę',
        'weather-forecast':
          'pogoda, meteo, temperatura, deszcz, śnieg, wiatr, burza, forecast',
        'layer-X': 'turystyka, rower, biegówki, jazda konna, freemap',
        'layer-XK': 'szlaki turystyczne, znaki, kst',
        'layer-O': 'osm, mapnik, standardowa',
        'layer-S': 'satelitarna, ortofotomapa, zdjęcia lotnicze',
        'layer-J1': 'satelitarna, ortofotomapa, zdjęcia lotnicze',
        'layer-J2': 'satelitarna, ortofotomapa, zdjęcia lotnicze',
        'layer-J3': 'satelitarna, ortofotomapa, zdjęcia lotnicze',
        'layer-d': 'komunikacja miejska, autobusy, pociągi, rozkłady',
        'layer-I': 'obrazy, galeria, zdjęcia',
        'layer-A':
          'wydarzenia, wycieczka, wyjście, spotkanie, kalendarz, events',
        'layer-w': 'wiki, artykuły',
        'layer-n': 'openstreetmap, notes, błędy, zgłoszenia, mapowanie, uwaga',
        'layer-R': 'pogoda, deszcz, opady, burza, prognoza',
        'layer-v': 'analiza widoczności, zasięg widoku, pole widzenia, teren',
        'layer-7': 'cieniowanie, rzeźba terenu, teren, wysokość, lidar',
        'layer-h':
          'cieniowanie, rzeźba terenu, teren, wysokość, nachylenie, ekspozycja, inwersja',
        'layer-c': 'kolor, pusta, tło, jednolity, zabarwienie, wypełnienie',
        'layer-l1': 'drogi leśne, nlc',
        'layer-l2': 'drogi leśne, nlc',
        'layer-FL': 'wektorowa, openmaptiles, ulice',
        'layer-FP': 'wektorowa, openmaptiles, jasna, szara, podkład',
        'layer-FD': 'wektorowa, openmaptiles, ciemna, nocna, czarna',
        'layer-UC': 'wektorowa, shortbread, ulice',
        'layer-UG': 'wektorowa, shortbread, szara, jasna, podkład',
        'layer-UD': 'wektorowa, shortbread, ciemna, nocna',
        'layer-VO': 'wektorowa',
        'layer-VS': 'wektorowa',
        'layer-VD': 'wektorowa',
        'layer-VT': 'wektorowa',
        'layer-WDZ': 'drzewa, las, gatunki',
        'layer-WLT': 'las, typy lasu',
        'layer-WGE': 'geologia, skały',
        'layer-WKA': 'działki, kataster, ewidencja gruntów',
        'layer-wka': 'działki, kataster, ewidencja gruntów',
        'layer-xs': 'sac, wspinaczka, alpejskie, nakładka',
        'layer-xq': 'smoothness, stan drogi, dziury, wyboje, nakładka',
        'layer-xm': 'rower górski, singletrack, enduro, zjazd, nakładka',
        'layer-xh': 'turystyka, znakowanie, drogowskazy, nakładka',
        'layer-xb': 'rower, kolarstwo, mtb, nakładka',
        'layer-xl': 'narty, biegówki, nakładka',
        'layer-xr': 'jeździectwo, konie, nakładka',
        'layer-xa':
          'hybryda, lotnicza, satelita, ortofotomapa, podpisy, nakładka',
        'layer-xc':
          'poziomica, warstwice, wysokość, rzeźba terenu, contours, nakładka',
        'layer-WHC': 'chemia wody, hydrologia',
        'manual-getting-started':
          'podstawy, wprowadzenie, pierwsze kroki, pomoc, jak zacząć',
        'manual-shortcuts': 'klawiatura, klawisze, skróty, skróty klawiszowe',
        'manual-search':
          'pomoc, poradnik, szukaj, znajdź, wyszukiwanie, współrzędne, adres, miejsce, zostaw na mapie',
        'manual-osm-notes':
          'pomoc, poradnik, uwaga, zgłoszenie, błąd, openstreetmap, josm, id',
        'manual-route-planner':
          'pomoc, poradnik, nawigacja, trasa, planowanie trasy, punkty pośrednie, przystanki',
        'manual-maps':
          'pomoc, poradnik, warstwy, mapa podkładowa, nakładka, menedżer map, biblioteka, instaluj, ustawienie wstępne, legenda, przezroczystość',
        'manual-custom-maps':
          'pomoc, poradnik, własna mapa, wms, tms, adres kafelków, dodaj mapę',
        'manual-shading':
          'pomoc, poradnik, cieniowanie, rzeźba terenu, relief, teren, lidar, nmt, dem',
        'manual-weather-radar':
          'pomoc, poradnik, deszcz, opady, pogoda, prognoza, burza, animacja',
        'manual-panorama':
          'pomoc, poradnik, 360, widok, szczyty, horyzont, teren',
        'manual-viewshed':
          'pomoc, poradnik, widoczność, linia wzroku, co widać, widok z',
        'manual-toposcope':
          'pomoc, poradnik, tablica panoramiczna, szczyty, góry, toposkop, druk',
        'manual-map-export':
          'pomoc, poradnik, drukuj, druk, pdf, png, svg, jpeg, webp, obraz, plakat, eksport mapy',
        'manual-objects':
          'pomoc, poradnik, poi, punkty zainteresowania, miejsca, kategorie, obiekty, osm',
        'manual-map-details':
          'pomoc, poradnik, co tu jest, szczegóły, elementy, element osm, historia, wms',
        'manual-changesets':
          'pomoc, poradnik, edycje osm, zestawy zmian, changesety, maperzy, wkład, ostatnie zmiany',
        'manual-my-maps':
          'pomoc, poradnik, zapisane mapy, zapisz mapę, udostępnij mapę, konto, niezapisane',
        'manual-account':
          'pomoc, poradnik, logowanie, wylogowanie, profil, token, klucz api, usuń konto',
        'manual-gps-recorder':
          'pomoc, poradnik, zapis śladu, nagrywanie, rejestrowanie, logger, android, w tle',
        'manual-ai':
          'pomoc, poradnik, ai, si, sztuczna inteligencja, llm, chatgpt, claude, gemini, asystent, agent, webmcp, llms.txt',
        'manual-drawing':
          'pomoc, poradnik, pomiar, mierzenie, odległość, powierzchnia, linia, wielokąt, punkt',
        'manual-tracks':
          'pomoc, poradnik, gpx, kml, ślad, trasa, import, profil wysokości, kolorowanie, eksport',
        'manual-photos':
          'pomoc, poradnik, zdjęcia, galeria, prześlij zdjęcia, obrazy',
        'manual-tracking':
          'pomoc, poradnik, śledzenie, udostępnianie lokalizacji, konfiguracja urządzenia, locus, osmand',
        'manual-offline':
          'pomoc, poradnik, pobierz mapy, bez połączenia, pamięć podręczna, cache, offline',
        'manual-devices':
          'pomoc, poradnik, garmin, locus, oruxmaps, geocaching, osadzanie, otwórz w aplikacji',
        'manual-premium':
          'pomoc, subskrypcja, cena, płatność, kredyty, kup, reklamy, anuluj, zwrot pieniędzy, premium',
        'manual-about':
          'openstreetmap, osm, stowarzyszenie, społeczność, mapowanie, współtworzenie, licencja, atrybucja, uznanie autorstwa, copyright, użytek komercyjny',
        'manual-events':
          'pomoc, wydarzenie, wycieczka, wędrówka, wyjście, klub, kalendarz, zainteresowanie, udział, organizator',
        'manual-terrain-model':
          'pomoc, druk 3d, drukowanie, drukarka, stl, 3mf, relief, makieta, bambu',
        'manual-weather-forecast':
          'pomoc, meteo, pogoda, temperatura, śnieg, wiatr, porywy, zachmurzenie, burza, godzinowa',
        'view-north':
          'kompas, obrót, obrócić, obracanie, azymut, resetuj obrót, rotate',
        'view-flat': 'pochylić, 2d, z góry, wyprostuj, tilt',
        'view-3d':
          'pochylenie, perspektywa, rzeźba terenu, teren, góry, wysokość, przewyższenie, model 3d, tilt',
        'view-globe':
          'kula ziemska, świat, odwzorowanie, projekcja, płaska mapa, globe',
      },
    },
  },

  mapLayers: {
    lookupStyle: 'Styl wyniku',
    resetApp: 'Zresetuj aplikację',
    resetAppConfirm:
      'Przywrócić wszystkie ustawienia aplikacji do wartości domyślnych i ponownie załadować stronę? Nastąpi wylogowanie.',
    letters: {
      S: 'Lotnicza',
      J1: 'Lotnicza (2017-2019)',
      J2: 'Lotnicza (2020-2022)',
      J3: 'Lotnicza (2022-2023)',
      O: 'OpenStreetMap',
      d: 'Transport publiczny (ÖPNV)',
      X: outdoorMap,
      XK: 'Szlaki turystyczne KST',
      I: 'Zdjęcia',
      l1: 'Leśne drogi NLC (2017)',
      l2: 'Leśne drogi NLC',
      w: 'Wikipedia',
      n: 'Uwagi OSM',
      R: 'Radar opadów',
      v: 'Widoczność',
      '7': 'Szczegółowe cieniowanie terenu',
      VO: 'OpenStreetMap Wektorowa',
      VS: 'Ulice Wektorowa',
      VD: 'Dataviz Wektorowa',
      VT: 'Outdoor Wektorowa',
      h: 'Parametryczne cieniowanie terenu',
      c: 'Jednolity kolor',
      M: 'Zdjęcia z Wikimedia Commons',
      WDZ: 'Skład gatunkowy drzewostanu',
      WLT: 'Typy lasów',
      WGE: 'Geologiczna',
      WKA: 'Kataster',
      wka: 'Kataster',
      xs: 'Trudność szlaków',
      xq: 'Stan nawierzchni dróg',
      xm: 'Trudność tras MTB',
      xh: 'Szlaki turystyczne',
      xb: 'Szlaki rowerowe',
      xl: 'Szlaki narciarskie',
      xr: 'Szlaki konne',
      xa: 'Outdoorowa mapa bez podkładu',
      xc: 'Poziomice',
      WHC: 'Hydrochemiczna',
      A: 'Wydarzenia',
    },
    terrainModels: 'modele terenu',
    type: {
      map: 'mapa',
      data: 'dane',
      photos: 'zdjęcia',
      routing: 'wyszukiwanie tras',
    },
    attr: {
      osmData: '© współtwórcy OpenStreetMap',
      fixTheMap: 'zgłoś błąd na mapie',
      maptiler: (
        <MaptilerAttribution
          tilesFrom="Wektory kafelków od"
          hostedBy="hostowane przez"
        />
      ),
      photosCc: 'różne licencje Creative Commons',
    },
    showAll: 'Pokaż wszystkie mapy',
    filterMaps: 'Filtruj mapy',
    noMapsFound: 'Nie znaleziono żadnych map',
    settings: 'Zarządzaj mapami',
    layers: 'Mapy',
    switch: 'Mapy',
    photoFilterWarning: 'Filtr zdjęć jest aktywny',
    eventFilterWarning: 'Filtr wydarzeń jest aktywny',
    interactiveLayerWarning: 'Warstwa danych jest ukryta',
    minZoomWarning: (minZoom) => `Dostępne od poziomu powiększenia ${minZoom}`,
    outsideViewWarning: 'Bieżący widok znajduje się poza tą mapą',
    offlineWarning: 'Ta mapa nie jest zapisana do użytku offline',
    customBase: 'Własna mapa',
    newCustomMap: 'Nowa własna mapa',
    activate: 'Aktywuj',
    base: 'Warstwy podstawowe',
    overlay: 'Warstwy nakładkowe',
    url: 'Szablon URL',
    minZoom: 'Minimalne powiększenie',
    maxNativeZoom: 'Maksymalne natywne powiększenie',
    extraScales: 'Dodatkowe rozdzielczości',
    scaleWithDpi: 'Skaluj z DPI',
    tiled: 'Ładuj w płytkach',
    tiledHelp:
      'Domyślnie WMS jest pobierany jako jeden obraz całego widoku: jedno żądanie zamiast dziesiątek, a etykiety nie są przycinane na granicach płytek. Płytki włącz dla serwera, który ogranicza rozmiar obrazu lub który je buforuje — kosztem serii żądań na każdy widok.',
    preferences: 'Preferencje mapy',
    brightness: 'Jasność mapy',
    featuresOpacity: 'Przezroczystość warstwy danych',
    maxZoom: 'Maksymalne powiększenie',
    zoomSnap: 'Krok powiększenia',
    zoomSnapFree: 'Swobodnie',
    terrain3dExaggeration: 'Przewyższenie',
    terrain3dModel: 'Model 3D',
    terrain3dModelNone: 'Brak',
    terrain3dModelNoneHint:
      'Bez rzeźby terenu: pochylona mapa pozostaje płaska.',
    terrain3dModelTerrain: 'Teren',
    terrain3dModelTerrainHint: 'Goły teren, wszędzie.',
    terrain3dModelSurface: 'Powierzchnia',
    terrain3dModelSurfaceHint:
      'Powierzchnia z lasem i budynkami na Słowacji, gdzie indziej goły teren.',
    globe: 'Globus',
    globeHelp:
      'Przy małym powiększeniu świat jest rysowany jako globus; po przybliżeniu mapa staje się płaska.',
    zoomSnapWhen:
      'Tylko dla map rastrowych; mapy wektorowe, 3D i globus powiększają się swobodnie.',
    prefSections: {
      controls: 'Sterowanie',
      display: 'Wyświetlanie',
      labels: 'Etykiety map wektorowych',
      location: 'Lokalizacja',
    },
    dragRotation: 'Obracanie prawym przyciskiem myszy',
    dragRotationHints: {
      linear:
        'Przeciąganie w prawo obraca widok w prawo, gdziekolwiek jest kursor.',
      circular:
        'Mapa podąża za kursorem wokół środka ekranu, więc powyżej środka obraca się w drugą stronę.',
      pointer:
        'Przeciąganie w prawo obraca widok w prawo, a miejsce, w którym zaczęło się przeciąganie, pozostaje nieruchome.',
    },
    dragRotations: {
      linear: 'Równomiernie',
      circular: 'Jak koło',
      pointer: 'Wokół kursora',
    },
    zoomSnapHelp:
      'Najmniejsza zmiana powiększenia, na której może zatrzymać się powiększanie kółkiem, gestem i prostokątem: 1 trzyma pełne poziomy, Swobodnie zatrzymuje się w dowolnym miejscu. + i – zawsze przechodzą do następnego pełnego poziomu.',
    forcedScale: 'Wymuszona rozdzielczość',
    resolutionScale: 'Skala rozdzielczości',
    resolutionScaleAuto: 'Automatycznie (domyślna urządzenia)',
    resolutionScaleHelp:
      'Symuluje gęstość pikseli wyświetlacza. Wpływa na to, który wariant kafelków jest pobierany. Jeśli warstwa nie oferuje żądanego wariantu, używany jest najwyższy dostępny.',
    pixelExact: 'Kafelki co do piksela',
    pixelExactHelp:
      'Każdy piksel kafelka trafia dokładnie na jeden piksel ekranu, dzięki czemu kafelki pozostają ostre także na wyświetlaczu o ułamkowym współczynniku pikseli, np. 1,25 lub 1,75. Mapa wygląda wtedy nieco większa lub mniejsza. Zastępuje skalę rozdzielczości i jest dokładne na poziomach powiększenia, na których zatrzymuje się krok powiększenia.',
    featureScale: 'Rozmiar elementów',
    featureScaleHelp:
      'Powiększa renderowane etykiety i linie. Nie ma wpływu na warstwy satelitarne, cieniowania ani WMS.',
    featureScaleVector: 'Mapy wektorowe:',
    featureScaleRaster: 'Mapy rastrowe:',
    background: 'Tło mapy',
    backgroundHelp:
      'Widoczne wszędzie, gdzie żadna warstwa nie rysuje: bez mapy bazowej, obok mapy bazowej pokrywającej tylko część świata lub przezroczystej oraz tam, gdzie kafelki jeszcze się wczytują.',
    backgroundCheckerboard: 'Szachownica',
    labels: {
      language: 'Język',
      languageHelp:
        'Nazwy będą wyświetlane w wybranym języku, jeśli są w nim zdefiniowane w OpenStreetMap.',
      app: 'Język aplikacji',
      local: 'Nazwy lokalne',
      latin: 'Alfabet łaciński zamiast innego pisma',
      latinHelp: (
        <>
          Pokazywać nazwy w alfabecie łacińskim, jeśli są zdefiniowane w
          OpenStreetMap, brakuje nazwy w wybranym języku, a nazwa lokalna jest w
          piśmie, którego wybrany język nie używa. Na przykład: <i>Agrinio</i>{' '}
          zamiast <i>Αγρίνιο</i>
        </>
      ),
      both: 'Także nazwy lokalne',
      bothHelp: (
        <>
          Pokazywać także nazwę lokalną, jeśli jest inna. Na przykład:{' '}
          <i>Wiedeń, Wien</i>
        </>
      ),
    },
    layer: {
      layer: 'Warstwa',
      base: 'Podstawowa',
      overlay: 'Nakładka',
    },
    showMore: 'Pokaż więcej map',
    mapManager: 'Menedżer map',
    installedMaps: 'Zainstalowane mapy',
    availableMaps: 'Dostępne mapy',
    allMatchesInManager: 'Wszystkie wyniki w menedżerze map',
    technologies: {
      tile: 'Płytki obrazów (TMS, XYZ)',
      maplibre: 'Wektor (MapLibre)',
      wms: 'WMS',
      parametricShading: 'Cieniowanie parametryczne',
      color: 'Kolor',
    },
    technology: 'Typ',
    loadWmsLayers: 'Wczytaj warstwy',
    serverNotResponding: ({ name }) => (
      <>
        Serwer mapy <b>{name}</b> nie odpowiada.
      </>
    ),
    noWebGl:
      'Nie można wyświetlić mapy, ponieważ WebGL2 nie jest dostępne w tej przeglądarce. Należy włączyć akcelerację graficzną (sprzętową) w ustawieniach przeglądarki lub zaktualizować przeglądarkę, a następnie ponownie wczytać stronę.',
    offlineMaps: 'Mapy offline',
    browseCache: 'Zapisywanie podczas przeglądania',
    legacy: 'przestarzała',
    legacyMapWarning: ({ from, to }) => (
      <>
        Wyświetlana mapa <b>{messages.mapLayers.letters[from]}</b> jest
        przestarzała. Przełączyć na nowoczesną{' '}
        <b>{messages.mapLayers.letters[to]}</b>?
      </>
    ),
    layersPanel: 'Warstwy mapy',
  },

  elevationChart: {
    distance: 'Dystans [km]',
    ele: `Wysokość [${masl}]`,
    fetchError: ({ err }) =>
      addError(messages, 'Błąd podczas pobierania profilu wysokościowego', err),
    settings: 'Preferencje wysokości',
    settingsHelp:
      'Pierwsze dwa ustawienia korygują model terenu, więc obowiązują wszędzie tam, gdzie wysokość jest z niego odczytywana: przy planowanych trasach, narysowanych liniach i pomiarach oraz przy zaimportowanych śladach, w których zastąpiono wysokość danymi z serwera. Zarejestrowana wysokość — śledzenie na żywo lub ślad pozostawiony w zarejestrowanej postaci — pozostaje nietknięta. Eksportowane pliki zawsze zachowują własną wysokość.',
    windowOff: 'wyłączone',
    windowWholeLine: 'cała linia',
    despike: 'Usuń piki',
    despikeHelp:
      'Gdy droga jest narysowana kilka metrów obok jezdni, którą opisuje, model terenu zwraca wysokość skarpy lub ściany skalnej obok niej. Piki węższe niż połowa tej wartości są usuwane, a profil jest lekko wygładzany; szersze pozostają, bo to rzeczywisty teren. Zero wyłącza tę funkcję.',
    ditchFill: 'Wypełnij rowy modelu terenu',
    ditchFillHelp:
      'Szczegółowe krajowe modele terenu, dostępne w niektórych krajach, są zwykle dostosowane do hydrologii: przy każdym przepuście przecinają drogę rowem. Zagłębienia węższe niż ta wartość są wypełniane; szersze pozostają, bo to rzeczywisty teren. Zero wyłącza tę funkcję i nic nie zmienia tam, gdzie używany jest model globalny.',
    gradeWindow: 'Okno nachylenia',
    gradeWindowHelp:
      'Po wskazaniu profilu wysokości miejsce zostaje zaznaczone na mapie wraz z panującym tam nachyleniem. Nachylenie jest uśredniane na odcinku tej długości wokół danego punktu, aby kilka metrów szumu GPS nie wyglądało jak ściana. Zero mierzy je między sąsiednimi punktami profilu.',
  },

  errorCatcher: {
    html: (ticketId) => `${getErrorMarkup(ticketId)}
      <p>
        Można spróbować:
      </p>
      <ul>
        <li><a href="">ponownie załadować ostatnią stronę</a></li>
        <li><a href="/">załadować stronę startową</a></li>
        <li><a href="/#reset-local-storage">wyczyścić dane lokalne i załadować stronę startową</a></li>
      </ul>
    `,
  },

  mapCtxMenu: {
    centerMap: 'Wyśrodkuj mapę tutaj',
    measurePosition: 'Sprawdź współrzędne i wysokość',
    addPoint: 'Dodaj tutaj punkt',
    startLine: 'Zacznij rysować linię lub mierzyć stąd',
    queryFeatures: 'Szukaj obiektów w pobliżu',
    showPhotos: 'Pokaż zdjęcia w pobliżu',
    weatherForecast: 'Prognoza pogody',
  },

  errorStatus: {
    100: 'Kontynuuj',
    101: 'Przełączanie protokołów',
    102: 'Przetwarzanie',
    103: 'Wstępne nagłówki',
    200: 'OK',
    201: 'Utworzono',
    202: 'Przyjęto',
    203: 'Niejawne informacje',
    204: 'Brak treści',
    205: 'Zresetuj treść',
    206: 'Częściowa treść',
    207: 'Wielostatusowy',
    208: 'Już zgłoszono',
    226: 'IM użyte',
    300: 'Wiele możliwości',
    301: 'Trwale przeniesiono',
    302: 'Znaleziono',
    303: 'Zobacz inne',
    304: 'Nie zmieniono',
    305: 'Użyj proxy',
    306: 'Zmień proxy',
    307: 'Tymczasowe przekierowanie',
    308: 'Trwałe przekierowanie',
    400: 'Błędne żądanie',
    401: 'Nieautoryzowany',
    402: 'Wymagana płatność',
    403: 'Zabronione',
    404: 'Nie znaleziono',
    405: 'Metoda niedozwolona',
    406: 'Nieakceptowalne',
    407: 'Wymagana autoryzacja proxy',
    408: 'Przekroczono czas żądania',
    409: 'Konflikt',
    410: 'Zniknęło',
    411: 'Wymagana długość',
    412: 'Warunek wstępny niepowodzenie',
    413: 'Zbyt duży ładunek',
    414: 'URI zbyt długie',
    415: 'Nieobsługiwany typ mediów',
    416: 'Zakres nieosiągalny',
    417: 'Oczekiwania niespełnione',
    418: 'Jestem imbrykiem',
    421: 'Błędnie skierowane żądanie',
    422: 'Nieprzetwarzalna jednostka',
    423: 'Zablokowane',
    424: 'Zależność nie powiodła się',
    425: 'Zbyt wcześnie',
    426: 'Wymagana aktualizacja',
    428: 'Wymagany warunek wstępny',
    429: 'Zbyt wiele żądań',
    431: 'Nagłówki żądania zbyt duże',
    451: 'Niedostępne z powodów prawnych',
    500: 'Wewnętrzny błąd serwera',
    501: 'Niezaimplementowane',
    502: 'Błędna brama',
    503: 'Usługa niedostępna',
    504: 'Przekroczono czas bramy',
    505: 'Nieobsługiwana wersja HTTP',
    506: 'Wariant również negocjuje',
    507: 'Niewystarczająca przestrzeń',
    508: 'Wykryto pętlę',
    510: 'Nie rozszerzono',
    511: 'Wymagana autoryzacja sieciowa',
  },

  gpu: {
    lost: 'Urządzenie GPU zostało utracone: ',
    noAdapter: 'Adapter WebGPU nie jest dostępny w tej przeglądarce.',
    notSupported: 'WebGPU nie jest obsługiwane w tej przeglądarce.',
    errorRequestingDevice: 'Nie udało się utworzyć urządzenia GPU: ',
    other: 'Błąd podczas renderowania: ',
  },
};

export default messages;
