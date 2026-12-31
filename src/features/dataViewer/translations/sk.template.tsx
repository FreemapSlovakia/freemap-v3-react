import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import { DataViewerDetails } from '../components/DataViewerDetails.js';
import type { DataViewerMessages } from './DataViewerMessages.js';

const sk: DeepPartialWithRequiredObjects<DataViewerMessages> = {
  info: () => <DataViewerDetails />,
  upload: 'Importovať súbor',
  unnamedTrack: ({ n, kind }) =>
    `${kind === 'track' ? 'Záznam trasy' : kind === 'route' ? 'Plánovaná trasa' : 'Čiara'} ${n}`,
  simplifyAll: 'Zjednodušiť všetko',
  moreInfo: 'Viac info',
  breakApart: 'Rozdeliť na časti',
  saveAsMap: 'Uložiť do mojich máp',
  loginToSaveMap: 'Pre uloženie trasy do vašich máp sa najprv prihláste.',
  snapshotGone: 'Dáta z tohto kroku už tento prehliadač neuchováva.',
  snapshotFailed:
    'Dáta sa nepodarilo uložiť do pamäte prehliadača, takže po opätovnom načítaní stránky sa stratia. Ak o ne nechcete prísť, uložte ich do svojich máp.',
  drawMenu: {
    continueLine: 'Pokračovať v čiare sem',
    continueArea: 'Pokračovať v polygóne sem',
    endLine: 'Ukončiť tu čiaru',
    endArea: 'Ukončiť tu polygón',
    deletePoint: 'Zmazať bod',
    join: 'Spojiť s touto čiarou',
    splitLine: 'Rozdeliť tu čiaru',
    deleteLine: 'Zmazať čiaru',
    deleteArea: 'Zmazať polygón',
    insertPoint: 'Vložiť sem bod',
    cutHole: 'Začať tu kresliť dieru',
    deleteHole: 'Zmazať dieru',
  },
  vertex: {
    menuItem: 'Údaje bodu',
    latitude: 'Zemepisná šírka',
    longitude: 'Zemepisná dĺžka',
    elevation: 'Nadmorská výška',
    time: 'Čas',
    filled: ({ filled, total }) => `${filled} z ${total} bodov`,
    emptyHint:
      'Prázdne pole nechá bod bez tejto hodnoty. Aké hodnoty čiara má, sa nastavuje v jej vlastnostiach.',
    notANumber: 'Zadajte číslo.',
    outOfRange: 'Mimo rozsahu.',
    timeOrder: 'Čas musí ležať medzi časmi predchádzajúceho a ďalšieho bodu.',
    channels: {
      heart: 'Tep',
      cads: 'Kadencia',
      atemps: 'Teplota vzduchu',
      wtemps: 'Teplota vody',
      depths: 'Hĺbka',
      speeds: 'Rýchlosť',
      courses: 'Smer pohybu',
      bearings: 'Azimut',
      powers: 'Výkon',
      accuracies: 'Presnosť',
      battery: 'Batéria',
      gsmSignal: 'Signál GSM',
    },
  },
  split: {
    action: 'Rozdeliť',
    pick: 'Kliknite na trasu v mieste rozdelenia',
    here: 'Rozdeliť tu',
  },
  move: {
    action: 'Transformovať',
    move: 'Presunúť',
    rotate: 'Otočiť',
    scale: 'Zmeniť veľkosť',
    byDistance: 'Presunúť o vzdialenosť a azimut',
    byAngle: 'Otočiť o uhol',
    byPercent: 'Zmeniť veľkosť v percentách',
    mirror: 'Zrkadliť',
    angle: 'Uhol (v smere hodinových ručičiek)',
    size: 'Veľkosť',
    apply: 'Použiť',
    done: 'Hotovo',
  },
  duplicate: 'Duplikovať',
  join: {
    action: 'Spojiť',
    asLine: 'Spojiť do jednej čiary',
    asSegments: 'Spojiť so zachovaním úsekov',
    pick: 'Kliknite na trasu, ktorú chcete pripojiť',
    pickEnd: 'Zvoľte bod pre spojenie čiar',
    timesBroken: ({ item }) => (
      <>
        Po tomto spojení by zaznamenané časy nešli chronologicky a vypočítané
        trvanie ani rýchlosť by neboli správne. Skúste spojiť iné konce, alebo
        vyberte celú čiaru a použite <i>{item}</i> v paneli označenej čiary:
        trasy sa tak spoja v správnom poradí.
      </>
    ),
  },
  osmUpload: {
    menuItem: 'Nahrať GPS stopu na OpenStreetMap',
    title: 'Nahrať GPS stopu na OpenStreetMap',
    help: 'Nahrá načítané trasy do vášho účtu OpenStreetMap ako GPS stopu, podľa ktorej môžu mapovatelia zakresliť cesty. Nahrajú sa len trasy so zaznamenanými časmi – iné OpenStreetMap neuchováva. Nahrávajte len trasy, ktoré ste sami nahrali.',
    description: 'Popis',
    tags: 'Značky',
    tagsHint: 'Oddelené čiarkami.',
    tagsInvalid:
      'OpenStreetMap v značke neprijme . ; / ? % ani # a ani značku dlhšiu ako 255 znakov.',
    visibility: 'Viditeľnosť',
    visibilities: {
      identifiable: 'Identifikovateľná',
      public: 'Verejná',
      trackable: 'Sledovateľná',
      private: 'Súkromná',
    },
    visibilityHints: {
      identifiable:
        'Zobrazená v zozname stôp s vaším menom, ako usporiadané body s časovými značkami.',
      public:
        'Zobrazená v zozname stôp s vaším menom, ako anonymné neusporiadané body.',
      trackable:
        'Zdieľaná len ako anonymné usporiadané body s časovými značkami.',
      private: 'Zdieľaná len ako anonymné neusporiadané body.',
    },
    upload: 'Nahrať',
    loginPrompt:
      'Na nahranie sa musíte prihlásiť cez OpenStreetMap a povoliť Freemapu nahrávať GPS stopy. Pokračovať?',
    connectPrompt:
      'Na nahranie musíte k účtu Freemap pripojiť účet OpenStreetMap a povoliť Freemapu nahrávať doň GPS stopy. Ak už máte iný účet Freemap, do ktorého sa prihlasujete týmto účtom OpenStreetMap, oba účty sa zlúčia do jedného. Pokračovať?',
    authorizePrompt:
      'Na nahranie musíte povoliť Freemapu nahrávať GPS stopy do vášho účtu OpenStreetMap. Pokračovať?',
    reauthorize:
      'Povolenie Freemapu nahrávať GPS stopy do vášho účtu OpenStreetMap bolo práve odvolané. Kliknite znova na Nahrať a povoľte ho.',
    success: ({ url }) => (
      <>
        Trasa bola nahraná. OpenStreetMap ju spracuje do niekoľkých minút.{' '}
        <a href={url} target="_blank" rel="noopener noreferrer">
          Zobraziť stopu na OpenStreetMap
        </a>
      </>
    ),
  },
  match: {
    menuItem: 'Priradiť k cestám',
    title: 'Priradiť k cestám',
    help: 'Prichytí trasu na sieť zmapovaných ciest a chodníkov, čím odstráni rozptyl GPS a — hlavne — zistí, po čom trasa vedie, takže ju možno vyfarbiť podľa povrchu, typu cesty, kvality lesnej cesty či náročnosti.',
    transport: 'Spôsob prepravy',
    dataLoss:
      'Priradená línia má vlastné body, takže časové značky a namerané údaje zo senzorov (tep, kadencia, rýchlosť) sa stratia.',
    run: 'Priradiť',
    tooLong: 'Táto trasa má priveľa bodov na priradenie.',
    tooShort: 'Trasa je príliš krátka na priradenie.',
    brokenSequence:
      'Trasa niekde opúšťa sieť zmapovaných ciest, preto ju nemožno priradiť. Skúste iný spôsob prepravy alebo ju nechajte tak, ako je.',
    offNetwork:
      'Priradená trasa vyšla oveľa dlhšia než pôvodná, čo znamená, že trasa nešla po zmapovaných cestách — napríklad cez lúku. Priradenie vie odpovedať len existujúcimi cestami, takže výsledok by nebol tam, kade ste šli. Trasa zostáva nezmenená.',
    partial:
      'Niektoré časti trasy sa nepodarilo priradiť — zostávajú tak, ako boli zaznamenané. Trasu, ktorá v polovici mení spôsob prepravy (túra a potom cesta autom domov), treba najprv rozdeliť.',
  },
  details: {
    startTime: 'Čas štartu',
    finishTime: 'Čas v cieli',
    duration: 'Trvanie',
    distance: 'Vzdialenosť',
    avgSpeed: 'Priemerná rýchlosť',
    minEle: 'Najnižší bod',
    maxEle: 'Najvyšší bod',
    uphill: 'Celkové stúpanie',
    downhill: 'Celkové klesanie',
    durationValue: ({ h, m }) => `${h} hodín ${m} minút`,
    source: 'Zdroj výšky',
    sourceOriginal: 'zaznamenaná',
    sourcePartial: 'zaznamenaná, neúplná',
    sourceFilledGaps: 'zaznamenaná, medzery doplnené (model terénu)',
    sourceFilled: 'model terénu',
  },
  sourcePrompt: {
    title: 'Viacero súborov',
    message:
      'Import obsahuje viacero súborov alebo vrstiev Shapefile. Aby sa dali rozlíšiť, napríklad pri vyfarbení, môže byť každému prvku priradená vlastnosť s názvom jeho súboru alebo vrstvy.',
    property: 'Názov vlastnosti',
    add: 'Pridať',
    skip: 'Nepridávať',
  },
  propertyColorize: {
    option: 'Vlastnosť',
    title: 'Farby podľa vlastnosti',
    property: 'Vlastnosť',
    value: 'Hodnota',
    reset: 'Obnoviť farby',
  },
  uploadModal: {
    title: 'Importovať súbor',
    drop: 'Potiahnite sem súbor GPX, KML, KMZ, TCX, GeoJSON alebo zazipovaný Shapefile, alebo kliknite sem pre jeho výber.',
    mergeTitle: 'Údaje sú už načítané',
    mergeMessage:
      'Niektoré geoúdaje sú už zobrazené. Pripojiť k nim importované údaje, alebo ich nahradiť?',
    existingData: 'Existujúce dáta',
    append: 'Pripojiť',
    replace: 'Nahradiť',
  },
  trace: {
    streams: 'Trasovanie vodných tokov',
    forests: 'Trasovanie lesov',
    streamsHelp:
      'Slúži na odvodenie línií vodných tokov z výškového modelu s vysokým rozlíšením vo zvolenom polygóne. Vhodné na mapovanie v OpenStreetMap.',
    forestsHelp:
      'Slúži na vytrasovanie plôch pokrytých vybranými triedami bodov LiDAR vo zvolenom polygóne. Vhodné najmä na mapovanie krajinnej pokrývky v OpenStreetMap.',
    pixelSize: 'Veľkosť pixela',
    pixelSizeHint: 'Prázdne pre vlastné rozlíšenie výškového modelu.',
    threshold: 'Minimálna plocha povodia',
    minLength: 'Minimálna dĺžka toku',
    simplify: 'Tolerancia zjednodušenia',
    classes: 'Triedy bodov',
    classNames: {
      lowVegetation: 'Nízka vegetácia',
      mediumVegetation: 'Stredná vegetácia',
      highVegetation: 'Vysoká vegetácia',
      building: 'Budovy',
      water: 'Voda',
    },
    output: 'Výsledok',
    outputJosm: 'Otvoriť v JOSM',
    outputOsm: 'Stiahnuť ako OSM XML',
    outputGeojson: 'Stiahnuť ako GeoJSON',
    tooBig: ({ max }) => `Polygón je priveľký; limit je ${max}.`,
    run: 'Vytrasovať',
    legacy: ({ phrase, item }) => (
      <>
        Namiesto <i>veľkonočného vajíčka</i> <code>{phrase}</code> použite
        položku <i>{item}</i> v ponuke ⋮ označeného polygónu.
      </>
    ),
  },
  elevationFill: {
    title: 'Nadmorská výška',
    introNone: 'Údaje o nadmorskej výške zatiaľ chýbajú.',
    introPartial: 'Niektorým bodom chýba nadmorská výška.',
    introFull:
      'Nadmorská výška už je zadaná, no model terénu býva často presnejší.',
    premiumHiRes: (premiumLink, countries) => (
      <>
        S {premiumLink('prémiovým prístupom')} sa nadmorská výška vo{' '}
        {countries('viacerých európskych krajinách')} získava z národných
        modelov terénu vo vysokom rozlíšení.
      </>
    ),
    question: 'Čo chcete urobiť?',
    overrideAll: 'Prepísať všetko',
    overrideAllDesc:
      'nahradiť každý bod z modelu terénu — plynulý a konzistentný profil',
    fillMissing: 'Doplniť chýbajúce',
    fillMissingDesc:
      'zachovať zaznamenané hodnoty a doplniť len medzery (na rozhraní ' +
      'oboch zdrojov môže vzniknúť skok)',
    keep: 'Nič nemeniť',
    keepDesc: 'použiť nadmorskú výšku uloženú v trase',
    add: 'Doplniť výšku',
    clear: 'Vymazať výšku',
    clearDesc:
      'odstrániť uloženú výšku; profily ju potom čítajú z modelu terénu',
    update: 'Aktualizovať výšku',
    updatedToast: ({ mode }) =>
      mode === 'missing'
        ? 'Chýbajúca nadmorská výška bola doplnená.'
        : mode === 'clear'
          ? 'Nadmorská výška bola vymazaná.'
          : 'Nadmorská výška bola prepísaná.',
  },
  fetchingError: ({ err }) =>
    addError(getMessages()!, 'Nastala chyba pri získavaní záznamu trasy', err),
  matchingError: ({ err }) =>
    addError(getMessages()!, 'Nastala chyba pri priraďovaní trasy', err),
  osmUploadError: ({ err }) =>
    addError(
      getMessages()!,
      'Nastala chyba pri nahrávaní na OpenStreetMap',
      err,
    ),
  loadingError: 'Súbor sa nepodarilo načítať.',
  onlyOne: 'Očakáva sa iba jeden súbor.',
  invalidFormat: 'Súbor nie je v podporovanom formáte alebo je neplatný.',
  someFilesFailed: ({ names }) =>
    `Niektoré súbory sa nepodarilo načítať: ${names}.`,
};

export default sk;
