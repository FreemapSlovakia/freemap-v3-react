import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import { DataViewerDetails } from '../components/DataViewerDetails.js';
import type { DataViewerMessages } from './DataViewerMessages.js';

const pl: DeepPartialWithRequiredObjects<DataViewerMessages> = {
  drawMenu: {
    continueLine: 'Kontynuuj linię tutaj',
    continueArea: 'Kontynuuj wielokąt tutaj',
    endLine: 'Zakończ linię tutaj',
    endArea: 'Zakończ wielokąt tutaj',
    deletePoint: 'Usuń punkt',
    join: 'Połącz z tą linią',
    splitLine: 'Podziel linię tutaj',
    deleteLine: 'Usuń linię',
    deleteArea: 'Usuń wielokąt',
    insertPoint: 'Wstaw tutaj punkt',
    cutHole: 'Zacznij tutaj rysować otwór',
    deleteHole: 'Usuń otwór',
  },
  vertex: {
    channels: {
      heart: 'Tętno',
      cads: 'Kadencja',
      atemps: 'Temperatura powietrza',
      wtemps: 'Temperatura wody',
      depths: 'Głębokość',
      speeds: 'Prędkość',
      courses: 'Kierunek ruchu',
      bearings: 'Azymut',
      powers: 'Moc',
      accuracies: 'Dokładność',
      battery: 'Bateria',
      gsmSignal: 'Sygnał GSM',
    },
    menuItem: 'Dane punktu',
    latitude: 'Szerokość geograficzna',
    longitude: 'Długość geograficzna',
    elevation: 'Wysokość n.p.m.',
    time: 'Czas',
    filled: ({ filled, total }) => `${filled} z ${total} punktów`,
    emptyHint:
      'Puste pole pozostawia punkt bez tej wartości. To, jakie wartości ma linia, ustawia się w jej Właściwościach.',
    notANumber: 'Wpisz liczbę.',
    outOfRange: 'Poza zakresem.',
    timeOrder:
      'Czas musi mieścić się między czasami poprzedniego i następnego punktu.',
  },
  split: {
    action: 'Podziel',
    pick: 'Kliknij ślad w miejscu podziału',
    here: 'Podziel tutaj',
  },
  move: {
    action: 'Przekształć',
    move: 'Przesuń',
    rotate: 'Obróć',
    scale: 'Zmień rozmiar',
    byDistance: 'Przesuń o odległość i azymut',
    byAngle: 'Obróć o kąt',
    byPercent: 'Zmień rozmiar w procentach',
    mirror: 'Odbij lustrzanie',
    angle: 'Kąt (zgodnie z ruchem wskazówek zegara)',
    size: 'Rozmiar',
    apply: 'Zastosuj',
    done: 'Gotowe',
  },
  duplicate: 'Duplikuj',
  join: {
    action: 'Połącz',
    asLine: 'Połącz w jedną linię',
    asSegments: 'Połącz z zachowaniem odcinków',
    pick: 'Kliknij ślad, który chcesz dołączyć',
    pickEnd: 'Wybierz punkt do połączenia linii',
    timesBroken: ({ item }) => (
      <>
        Po tym połączeniu zapisane czasy nie byłyby w kolejności
        chronologicznej, a obliczony czas trwania i prędkość byłyby błędne.
        Można spróbować połączyć inne końce albo zaznaczyć całą linię i użyć{' '}
        <i>{item}</i> na pasku zaznaczonej linii: ślady połączą się wtedy we
        właściwej kolejności.
      </>
    ),
  },
  osmUpload: {
    visibilities: {
      identifiable: 'Identyfikowalny',
      public: 'Publiczny',
      trackable: 'Śledzalny',
      private: 'Prywatny',
    },
    visibilityHints: {
      identifiable:
        'Widoczny na liście śladów z nazwą użytkownika, jako uporządkowane punkty ze znacznikami czasu.',
      public:
        'Widoczny na liście śladów z nazwą użytkownika, jako anonimowe nieuporządkowane punkty.',
      trackable:
        'Udostępniany tylko jako anonimowe uporządkowane punkty ze znacznikami czasu.',
      private: 'Udostępniany tylko jako anonimowe nieuporządkowane punkty.',
    },
    menuItem: 'Prześlij ślad GPS do OpenStreetMap',
    title: 'Prześlij ślad GPS do OpenStreetMap',
    help: 'Przesyła wczytane trasy na konto OpenStreetMap jako ślad GPS, na podstawie którego maperzy mogą wrysowywać drogi. Przesyłane są tylko trasy z zarejestrowanymi czasami — innych OpenStreetMap nie przechowuje. Należy przesyłać tylko trasy zarejestrowane samodzielnie.',
    description: 'Opis',
    tags: 'Tagi',
    tagsHint: 'Oddzielone przecinkami.',
    tagsInvalid:
      'OpenStreetMap nie przyjmuje w tagu znaków . ; / ? % ani #, ani tagu dłuższego niż 255 znaków.',
    visibility: 'Widoczność',
    upload: 'Prześlij',
    loginPrompt:
      'Do przesłania potrzebne jest zalogowanie przez OpenStreetMap i zezwolenie Freemapowi na przesyłanie śladów GPS. Kontynuować?',
    connectPrompt:
      'Do przesłania potrzebne jest połączenie konta OpenStreetMap z kontem Freemap i zezwolenie Freemapowi na przesyłanie do niego śladów GPS. Jeśli istnieje już inne konto Freemap, do którego loguje się tym kontem OpenStreetMap, oba konta zostaną scalone w jedno. Kontynuować?',
    authorizePrompt:
      'Do przesłania potrzebne jest zezwolenie Freemapowi na przesyłanie śladów GPS na konto OpenStreetMap. Kontynuować?',
    reauthorize:
      'Zezwolenie Freemapa na przesyłanie śladów GPS na konto OpenStreetMap zostało właśnie cofnięte. Aby je udzielić, należy ponownie kliknąć Prześlij.',
    success: ({ url }) => (
      <>
        Trasa została przesłana. OpenStreetMap przetworzy ją w ciągu kilku
        minut.{' '}
        <a href={url} target="_blank" rel="noopener noreferrer">
          Pokaż ślad w OpenStreetMap
        </a>
      </>
    ),
  },
  match: {
    menuItem: 'Dopasuj do dróg',
    title: 'Dopasuj do dróg',
    help: 'Przyciąga ślad do sieci zmapowanych dróg i ścieżek, co usuwa rozrzut GPS i — co najważniejsze — ustala, po czym ślad prowadzi, dzięki czemu można go pokolorować według nawierzchni, rodzaju drogi, jakości drogi leśnej czy trudności.',
    transport: 'Środek transportu',
    dataLoss:
      'Dopasowana linia ma własne punkty, więc znaczniki czasu i zapisane dane z czujników (tętno, kadencja, prędkość) zostaną utracone.',
    run: 'Dopasuj',
    tooLong: 'Ten ślad ma zbyt wiele punktów, aby go dopasować.',
    tooShort: 'Ślad jest zbyt krótki, aby go dopasować.',
    brokenSequence:
      'Ślad gdzieś opuszcza sieć zmapowanych dróg, więc nie można go dopasować. Spróbuj innego środka transportu albo zostaw ślad bez zmian.',
    offNetwork:
      'Dopasowana trasa wyszła znacznie dłuższa niż ślad, co oznacza, że ślad nie prowadził po zmapowanych drogach — na przykład przez łąkę. Dopasowanie może odpowiedzieć tylko istniejącymi drogami, więc wynik nie byłby tam, gdzie prowadzi ślad. Ślad pozostaje bez zmian.',
    partial:
      'Niektórych części śladu nie udało się dopasować — pozostają takie, jakie zostały zapisane. Ślad zmieniający środek transportu w połowie (wędrówka, a potem powrót samochodem) trzeba najpierw podzielić.',
  },
  info: () => <DataViewerDetails />,
  details: {
    startTime: 'Czas rozpoczęcia',
    finishTime: 'Czas zakończenia',
    duration: 'Czas trwania',
    distance: 'Dystans',
    avgSpeed: 'Średnia prędkość',
    minEle: 'Min. wysokość',
    maxEle: 'Maks. wysokość',
    uphill: 'Całkowite podejście',
    downhill: 'Całkowite zejście',
    durationValue: ({ h, m }) => `${h} godz. ${m} min`,
    source: 'Źródło wysokości',
    sourceOriginal: 'zarejestrowana',
    sourcePartial: 'zarejestrowana, niepełna',
    sourceFilledGaps: 'zarejestrowana, luki uzupełnione (model terenu)',
    sourceFilled: 'model terenu',
  },
  sourcePrompt: {
    title: 'Kilka plików',
    message:
      'Import zawiera kilka plików lub warstw Shapefile. Aby można je było rozróżnić, np. przy kolorowaniu, każdy obiekt może otrzymać jako właściwość nazwę swojego pliku lub warstwy.',
    property: 'Nazwa właściwości',
    add: 'Dodaj',
    skip: 'Nie dodawaj',
  },
  propertyColorize: {
    option: 'Właściwość',
    title: 'Kolory według właściwości',
    property: 'Właściwość',
    value: 'Wartość',
    reset: 'Przywróć kolory',
  },
  uploadModal: {
    title: 'Importuj plik',
    drop: 'Upuść plik GPX, KML, KMZ, TCX, GeoJSON lub spakowany Shapefile (ZIP) tutaj lub kliknij, aby go wybrać.',
    mergeTitle: 'Dane są już wczytane',
    mergeMessage:
      'Niektóre geodane są już wyświetlane. Dołączyć do nich zaimportowane dane, czy je zastąpić?',
    existingData: 'Istniejące dane',
    append: 'Dołącz',
    replace: 'Zastąp',
  },
  trace: {
    streams: 'Wyznaczanie cieków wodnych',
    forests: 'Wyznaczanie lasów',
    streamsHelp:
      'Służy do wyznaczania linii cieków wodnych z wysokorozdzielczego modelu terenu w wybranym wielokącie. Przydatne do mapowania w OpenStreetMap.',
    forestsHelp:
      'Służy do wyznaczania obszarów pokrytych wybranymi klasami punktów LiDAR w zaznaczonym wielokącie. Przydatne zwłaszcza do mapowania pokrycia terenu w OpenStreetMap.',
    pixelSize: 'Rozmiar piksela',
    pixelSizeHint: 'Puste – własna rozdzielczość modelu terenu.',
    threshold: 'Minimalna powierzchnia zlewni',
    minLength: 'Minimalna długość cieku',
    simplify: 'Tolerancja upraszczania',
    classes: 'Klasy punktów',
    classNames: {
      lowVegetation: 'Niska roślinność',
      mediumVegetation: 'Średnia roślinność',
      highVegetation: 'Wysoka roślinność',
      building: 'Budynki',
      water: 'Woda',
    },
    output: 'Wynik',
    outputJosm: 'Otwórz w JOSM',
    outputOsm: 'Pobierz jako OSM XML',
    outputGeojson: 'Pobierz jako GeoJSON',
    tooBig: ({ max }) => `Wielokąt jest za duży; limit wynosi ${max}.`,
    run: 'Wyznacz',
    legacy: ({ phrase, item }) => (
      <>
        Zamiast <i>easter egga</i> <code>{phrase}</code> należy użyć pozycji{' '}
        <i>{item}</i> w menu ⋮ zaznaczonego wielokąta.
      </>
    ),
  },
  elevationFill: {
    title: 'Dane wysokości',
    introNone: 'Brak jeszcze danych o wysokości.',
    introPartial: 'W niektórych punktach brakuje wysokości.',
    introFull:
      'Dane wysokości są już dostępne, ale model terenu jest często ' +
      'dokładniejszy.',
    premiumHiRes: (premiumLink, countries) => (
      <>
        Z {premiumLink('dostępem premium')} wysokość w{' '}
        {countries('wielu krajach europejskich')} jest próbkowana z krajowych
        modeli terenu w wysokiej rozdzielczości.
      </>
    ),
    question: 'Co zrobić?',
    overrideAll: 'Zastąp wszystkie',
    overrideAllDesc:
      'zastąp każdy punkt modelem terenu — gładki, spójny profil',
    fillMissing: 'Uzupełnij brakujące',
    fillMissingDesc:
      'zachowaj zarejestrowane wartości i uzupełnij tylko luki (na styku obu ' +
      'źródeł mogą wystąpić skoki)',
    keep: 'Nie zmieniaj',
    keepDesc: 'użyj wysokości zapisanej w śladzie',
    clear: 'Usuń wysokość',
    clearDesc:
      'usuń zapisaną wysokość; profile odczytują ją wtedy z modelu terenu',
    add: 'Dodaj wysokość',
    update: 'Zaktualizuj wysokość',
    updatedToast: ({ mode }) =>
      mode === 'missing'
        ? 'Brakująca wysokość została uzupełniona.'
        : mode === 'clear'
          ? 'Wysokość została usunięta.'
          : 'Wysokość została nadpisana.',
  },
  upload: 'Importuj plik',
  unnamedTrack: ({ n }) => `Ślad ${n}`,
  simplifyAll: 'Uprość wszystko',
  moreInfo: 'Więcej informacji',
  breakApart: 'Rozdziel na części',
  saveAsMap: 'Zapisz w moich mapach',
  loginToSaveMap: 'Zaloguj się, aby zapisać trasę w swoich mapach.',
  fetchingError: ({ err }) =>
    addError(
      getMessages()!,
      'Wystąpił błąd podczas pobierania danych trasy',
      err,
    ),
  loadingError: 'Błąd podczas ładowania pliku.',
  onlyOne: 'Oczekiwany jest tylko jeden plik.',
  invalidFormat:
    'Plik nie jest w obsługiwanym formacie lub jest nieprawidłowy.',
  someFilesFailed: ({ names }) =>
    `Nie udało się wczytać niektórych plików: ${names}.`,
  matchingError: ({ err }) =>
    addError(getMessages()!, 'Wystąpił błąd podczas dopasowywania śladu', err),
  snapshotGone:
    'Dane z tego kroku nie są już przechowywane w tej przeglądarce.',
  snapshotFailed:
    'Ta przeglądarka nie mogła przechować danych, więc po ponownym wczytaniu strony zostaną utracone. Aby je zachować, zapisz je w swoich mapach.',
  osmUploadError: ({ err }) =>
    addError(
      getMessages()!,
      'Wystąpił błąd podczas przesyłania do OpenStreetMap',
      err,
    ),
};

export default pl;
