import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { EventsMessages } from './EventsMessages.js';

const sk: DeepPartialWithRequiredObjects<EventsMessages> = {
  noEvents: 'Nenašli sa žiadne akcie',
  mapEvents: 'Akcie s touto mapou',
  fetchListError: ({ err }) =>
    addError(getMessages()!, 'Chyba pri načítavaní akcií', err),
  saveError: ({ err }) =>
    addError(getMessages()!, 'Chyba pri ukladaní akcie', err),
  coverError: ({ err }) =>
    addError(
      getMessages()!,
      'Akcia je uložená, ale jej titulný obrázok nie',
      err,
    ),
  replaceMapError: ({ err }) =>
    addError(
      getMessages()!,
      'Chyba pri nahrádzaní mapy akcie, akcia preto nie je uložená',
      err,
    ),
  newMapError: ({ err }) =>
    addError(
      getMessages()!,
      'Chyba pri ukladaní novej mapy, akcia preto nie je uložená',
      err,
    ),
  deleteError: ({ err }) =>
    addError(getMessages()!, 'Chyba pri mazaní akcie', err),
  participationError: ({ err }) =>
    addError(getMessages()!, 'Chyba pri ukladaní vašej účasti', err),
  savedFilterError: ({ err }) =>
    addError(getMessages()!, 'Chyba pri ukladaní filtra', err),
  savedFiltersFull: () => 'Uložiť možno najviac 20 filtrov.',
  loginToParticipate:
    'Ak chcete dať vedieť, že máte záujem alebo prídete, prihláste sa.',
  difficulty: {
    easy: 'Ľahká',
    moderate: 'Stredná',
    demanding: 'Náročná',
    expert: 'Expertná',
  },
  activity: {
    foot: 'Chôdza',
    hiking: 'Turistika',
    'nordic-walking': 'Nordic walking',
    running: 'Beh',
    orienteering: 'Orientačný beh',
    bike: 'Cykloturistika',
    ebike: 'Elektrobicykel',
    gravelbike: 'Gravel bicykel',
    mtb: 'Horský bicykel',
    'mtb-gravity': 'Enduro / zjazd',
    racingbike: 'Cestný bicykel',
    'kick-scooter': 'Kolobežka',
    'ski-downhill': 'Zjazdové lyžovanie',
    'ski-xc': 'Bežecké lyžovanie',
    'ski-touring': 'Skialpinizmus',
    'ski-backcountry': 'Bežky mimo stôp (BC)',
    snowshoeing: 'Snežnice',
    'inline-skating': 'Inline korčuľovanie',
    'ice-skating': 'Korčuľovanie na ľade',
    swimming: 'Plávanie vo voľnej vode',
    paddling: 'Kajak / kanoe',
    climbing: 'Lezenie / ferraty',
    caving: 'Jaskyniarstvo',
    paragliding: 'Paragliding',
    'horse-riding': 'Jazda na koni',
    geocaching: 'Geocaching',
    motorcycle: 'Motocykel',
  },
  notSaid: 'Neuvedené',
  any: 'Akékoľvek',
  form: {
    newEvent: 'Nová akcia',
    editEvent: 'Úprava akcie',
    organizer: 'Organizátor',
    organizerPlaceholder: 'Vy — alebo zadajte meno používateľa',
    organizerHint:
      'Akciu zadáte za jej organizátora: existujúci účet, alebo nové meno, z ktorého vznikne organizátor bez prihlásenia.',
    onlyOrganizer: 'Akciu môže meniť iba jej organizátor.',
    unavailable: 'Akciu sa nepodarilo načítať — možno bola zmazaná.',
    title: 'Názov',
    description: 'Popis',
    contactHint:
      'Uveďte, ako vás zastihnúť — telefón, e-mail alebo skupinu v chate.',
    cover: 'Titulný obrázok',
    coverTooLarge: 'Obrázok je väčší ako 20 MB.',
    start: 'Začiatok',
    end: 'Koniec',
    endHint: 'Nezadaný koniec znamená do konca dňa.',
    endBeforeStart: 'Koniec je pred začiatkom.',
    dateOnly: 'Iba dátumy, bez času',
    linkedMap: 'Prepojená mapa',
    noMap: 'Žiadna',
    newMapFromContent: 'Nová mapa z aktuálneho obsahu',
    replaceMapFromContent: 'Nahradiť mapu aktuálnym obsahom',
    noTripStats:
      'Mapa nemá trasu ani čiary, z ktorých by sa dali vziať údaje o túre.',
    unsavedTitle: 'Neuložené zmeny',
    unsavedMessage: ({ name }) =>
      `Otvorená mapa „${name}“ má neuložené zmeny. Uložiť ich a prepojiť ju, alebo uložiť obsah ako novú mapu?`,
    saveOpenMap: ({ name }) => `Uložiť „${name}“`,
    newMap: 'Nová mapa',
    startPoint: 'Miesto začiatku',
    setLocation: 'Nastaviť pozíciu',
    transport: 'Aktivita',
    moreActivities: 'Viac',
    fewerActivities: 'Menej',
    difficulty: 'Náročnosť',
    dogs: 'Psy',
    dogsWelcome: 'Vítané',
    dogsNotAllowed: 'Nepovolené',
    children: 'Deti',
    childrenSuitable: 'Vhodné',
    childrenNotSuitable: 'Nevhodné',
    length: 'Dĺžka',
    duration: 'Trvanie',
    ascent: 'Stúpanie',
    descent: 'Klesanie',
  },
  filter: {
    title: 'Filter akcií',
    date: 'Dátum',
    dateHint:
      'Bez dátumu začiatku sa zobrazia iba akcie, ktoré ešte neskončili.',
    periods: {
      dates: 'Rozsah',
      '1w': '1 týždeň',
      '2w': '2 týždne',
      '1m': '1 mesiac',
      '3m': '3 mesiace',
    },
    near: 'V okolí',
    anywhere: 'Kdekoľvek',
    within: 'do',
    myLocation: 'Moja poloha',
    dogsWelcome: 'Psy vítané',
    childrenSuitable: 'Vhodné pre deti',
    from: 'od',
    to: 'do',
    unsaid: 'Vrátane akcií, ktoré to nemajú uvedené',
    unsaidHint:
      'Doprava, náročnosť, dĺžka, trvanie a stúpanie: akcie, ktoré ich neuvádzajú, budú tiež zobrazené.',
    origin: 'Pôvod',
    originHint:
      'Prevzaté akcie sa automaticky preberajú z kalendárov organizácií, napríklad turistických klubov. Ich organizátori ich tu nesledujú; podrobnosti a zmeny nájdete v zdroji uvedenom v popise. Akcie zadané tu pridávajú sami ich organizátori.',
    own: 'Zadané tu',
    imported: 'Prevzaté',
  },
  card: {
    dogsWelcome: 'Psy vítané',
    noDogs: 'Bez psov',
    children: 'Vhodné pre deti',
    noChildren: 'Nevhodné pre deti',
    importedNote: ({ source }) => (
      <>
        Akcia je prevzatá z kalendára {source}; jej organizátor ani väčšina
        účastníkov ju tu nesledujú ani nečítajú jej diskusiu. Kontakt nájdete na
        zdrojovej stránke, na ktorú odkazuje koniec popisu.
      </>
    ),
  },
  list: {
    search: 'Hľadať v názvoch',
    inView: 'Len v aktuálnom zobrazení',
    noMatch: 'Žiadna akcia nezodpovedá kritériám.',
    sorts: {
      date: 'Podľa dátumu',
      title: 'Podľa názvu',
      lengthAsc: 'Od najkratšej',
      lengthDesc: 'Od najdlhšej',
      ascentAsc: 'Od najmenšieho stúpania',
      ascentDesc: 'Od najväčšieho stúpania',
      durationAsc: 'Od najkratšieho trvania',
      durationDesc: 'Od najdlhšieho trvania',
      nearMap: 'Najbližšie k stredu mapy',
      nearHome: 'Najbližšie k mojim miestam',
      nearPlace: 'Najbližšie k miestu z filtra',
      interestedDesc: 'Od najväčšieho záujmu',
      goingDesc: 'Od najväčšej účasti',
    },
    show: 'Zobrazené v riadkoch',
    interestedCount: 'Majú záujem',
    goingCount: 'Zúčastnia sa',
    distanceFrom: {
      nearMap: 'Vzdialenosť od stredu mapy',
      nearHome: 'Vzdialenosť od najbližšieho z mojich miest',
      nearPlace: 'Vzdialenosť od miesta z filtra',
    },
  },
  selection: {
    discussion: 'Diskusia',
    backToEvents: 'Späť na akcie',
    interested: 'Mám záujem',
    going: 'Prídem',
    openInNewTab: 'Otvoriť na novej karte',
    loadHere: 'Načítať sem',
    deleteTitle: 'Zmazať akciu',
    deleteMessage: ({ title }) =>
      `Zmazať akciu „${title}“? Prepojená mapa zostane.`,
    addToCalendar: 'Pridať do kalendára',
    googleCalendar: 'Kalendár Google',
    icsFile: 'Súbor kalendára (Apple, Outlook…)',
  },
  calendar: {
    title: 'Odber v kalendári',
    intro:
      'Po prihlásení na odber v aplikácii kalendára sa v ňom akcie zobrazia a budú sa aktualizovať.',
    feed: 'Akcie',
    myEvents: 'Moje a tie, o ktoré mám záujem alebo na ktoré prídem',
    myEventsName: 'Freemap: moje akcie',
    create: 'Vytvoriť odkaz',
    tokenNote: 'Odber v kalendári',
    copy: 'Kopírovať',
    google: 'Pridať do Kalendára Google',
    app: 'Otvoriť v aplikácii kalendára',
    secret:
      'Odkaz obsahuje prístupový kľúč, nikomu ho nedávajte. Ten istý kľúč platí pre každú voľbu vyššie a zrušiť ho možno v časti Účet › Aplikačné tokeny.',
    loginRequired: 'Odkaz možno vytvoriť po prihlásení.',
  },
  picking: {
    startPoint: 'Vyberte miesto začiatku',
    place: 'Vyberte miesto',
  },
  savedFilters: {
    savedFilter: 'Uložený filter',
    dontSave: '— neukladať',
    newFilter: 'Nový uložený filter',
    name: 'Názov',
    notify: 'Posielať e-mailom akcie zodpovedajúce tomuto filtru',
    saveAndApply: 'Uložiť a použiť',
    datesWarning:
      'Pevné dátumy sa neukladajú: uložený filter zahŕňa všetky nadchádzajúce akcie. Ak chcete rozsah zachovať, zvoľte radšej obdobie.',
    delete: 'Vymazať',
    deleteTitle: 'Vymazať uložený filter',
    deleteMessage: ({ name }) => `Vymazať uložený filter „${name}“?`,
  },
  menu: {
    filter: 'Filter',
    clearFilter: 'Zrušiť filter',
    newEvent: 'Nová akcia',
    calendar: 'Odber v kalendári',
  },
  colorize: {
    by: 'Vyfarbiť podľa',
    none: 'Žiadne',
    legend: 'Legenda',
    modes: {
      when: 'Termín',
      mine: 'Moje a ostatné',
      transport: 'Aktivita',
      distance: 'Dĺžka',
      duration: 'Trvanie',
      ascent: 'Stúpanie',
      difficulty: 'Náročnosť',
      dogs: 'Psy',
      children: 'Deti',
    },
    ended: 'Skončené',
    happening: 'Prebieha',
    several: 'Viacero',
    days: 'dni',
    mine: {
      mine: 'Moje',
      going: 'Prídem',
      interested: 'Mám záujem',
      others: 'Ostatné',
    },
    yes: 'Áno',
    no: 'Nie',
  },
};

export default sk;
