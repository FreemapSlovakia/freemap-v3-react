import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { EventsMessages } from './EventsMessages.js';

const sl: DeepPartialWithRequiredObjects<EventsMessages> = {
  noEvents: 'Ni najdenih dogodkov',
  mapEvents: 'Dogodki s tem zemljevidom',
  fetchListError: ({ err }) =>
    addError(getMessages()!, 'Napaka pri nalaganju dogodkov', err),
  saveError: ({ err }) =>
    addError(getMessages()!, 'Napaka pri shranjevanju dogodka', err),
  coverError: ({ err }) =>
    addError(
      getMessages()!,
      'Dogodek je shranjen, njegova naslovna slika pa ne',
      err,
    ),
  replaceMapError: ({ err }) =>
    addError(
      getMessages()!,
      'Napaka pri zamenjavi zemljevida dogodka, zato tudi dogodek ni shranjen',
      err,
    ),
  newMapError: ({ err }) =>
    addError(
      getMessages()!,
      'Napaka pri shranjevanju novega zemljevida, zato tudi dogodek ni shranjen',
      err,
    ),
  deleteError: ({ err }) =>
    addError(getMessages()!, 'Napaka pri brisanju dogodka', err),
  participationError: ({ err }) =>
    addError(getMessages()!, 'Napaka pri shranjevanju vaše udeležbe', err),
  savedFilterError: ({ err }) =>
    addError(getMessages()!, 'Napaka pri shranjevanju filtra', err),
  savedFiltersFull: () => 'Shranite lahko največ 20 filtrov.',
  loginToParticipate:
    'Če želite sporočiti, da vas dogodek zanima ali da se ga boste udeležili, se prijavite.',
  difficulty: {
    easy: 'Lahka',
    moderate: 'Srednja',
    demanding: 'Zahtevna',
    expert: 'Zelo zahtevna',
  },
  activity: {
    foot: 'Hoja',
    hiking: 'Pohodništvo',
    'nordic-walking': 'Nordijska hoja',
    running: 'Tek',
    orienteering: 'Orientacijski tek',
    bike: 'Kolesarski izlet',
    ebike: 'Električno kolo',
    gravelbike: 'Gravel kolo',
    mtb: 'Gorsko kolo',
    'mtb-gravity': 'Enduro / spust',
    racingbike: 'Cestno kolo',
    'kick-scooter': 'Skiro',
    'ski-downhill': 'Alpsko smučanje',
    'ski-xc': 'Tek na smučeh',
    'ski-touring': 'Turno smučanje',
    'ski-backcountry': 'Tek na smučeh izven prog',
    snowshoeing: 'Krplje',
    'inline-skating': 'Rolanje',
    'ice-skating': 'Drsanje',
    swimming: 'Plavanje na odprtih vodah',
    paddling: 'Kajak / kanu',
    climbing: 'Plezanje / ferate',
    caving: 'Jamarstvo',
    paragliding: 'Jadralno padalstvo',
    'horse-riding': 'Jahanje',
    geocaching: 'Geocaching',
    motorcycle: 'Motor',
  },
  notSaid: 'Ni navedeno',
  any: 'Katero koli',
  form: {
    newEvent: 'Nov dogodek',
    editEvent: 'Urejanje dogodka',
    organizer: 'Organizator',
    organizerPlaceholder: 'Vi — ali vnesite ime uporabnika',
    organizerHint:
      'Dogodek vnesete v imenu njegovega organizatorja: obstoječi račun ali novo ime, iz katerega nastane organizator brez prijave.',
    onlyOrganizer: 'Dogodek lahko spreminja le njegov organizator.',
    unavailable: 'Dogodka ni bilo mogoče naložiti — morda je bil izbrisan.',
    title: 'Naslov',
    description: 'Opis',
    contactHint:
      'Navedite, kako vas je mogoče doseči — telefon, e-pošto ali skupino v klepetu.',
    cover: 'Naslovna slika',
    coverTooLarge: 'Slika je večja od 20 MB.',
    start: 'Začetek',
    end: 'Konec',
    endHint: 'Brez konca pomeni do konca dneva.',
    endBeforeStart: 'Konec je pred začetkom.',
    dateOnly: 'Samo datumi, brez ure',
    linkedMap: 'Povezan zemljevid',
    noMap: 'Brez',
    newMapFromContent: 'Nov zemljevid iz trenutne vsebine',
    replaceMapFromContent: 'Zamenjava zemljevida s trenutno vsebino',
    noTripStats:
      'Zemljevid nima poti ali črt, iz katerih bi bilo mogoče vzeti podatke o izletu.',
    unsavedTitle: 'Neshranjene spremembe',
    unsavedMessage: ({ name }) =>
      `Odprti zemljevid »${name}« ima neshranjene spremembe. Jih želite shraniti in zemljevid povezati ali vsebino shraniti kot nov zemljevid?`,
    saveOpenMap: ({ name }) => `Shrani »${name}«`,
    newMap: 'Nov zemljevid',
    startPoint: 'Mesto začetka',
    setLocation: 'Nastavi položaj',
    transport: 'Dejavnost',
    moreActivities: 'Več',
    fewerActivities: 'Manj',
    difficulty: 'Zahtevnost',
    dogs: 'Psi',
    dogsWelcome: 'Dobrodošli',
    dogsNotAllowed: 'Niso dovoljeni',
    children: 'Otroci',
    childrenSuitable: 'Primerno',
    childrenNotSuitable: 'Ni primerno',
    length: 'Dolžina',
    duration: 'Trajanje',
    ascent: 'Vzpon',
    descent: 'Spust',
  },
  filter: {
    title: 'Filter dogodkov',
    date: 'Datum',
    dateHint:
      'Brez datuma začetka so prikazani le dogodki, ki se še niso končali.',
    periods: {
      dates: 'Datumi',
      '1w': '1 teden',
      '2w': '2 tedna',
      '1m': '1 mesec',
      '3m': '3 meseci',
    },
    near: 'V bližini',
    anywhere: 'Kjer koli',
    within: 'do',
    myLocation: 'Moj položaj',
    dogsWelcome: 'Psi dobrodošli',
    childrenSuitable: 'Primerno za otroke',
    from: 'od',
    to: 'do',
    unsaid: 'Vključno z dogodki, ki tega ne navajajo',
    unsaidHint:
      'Prevoz, zahtevnost, dolžina, trajanje in vzpon: prikazani so tudi dogodki, ki jih ne navajajo.',
    origin: 'Izvor',
    originHint:
      'Prevzeti dogodki se samodejno prevzemajo iz koledarjev organizacij, na primer planinskih društev. Njihovi organizatorji jih tukaj ne spremljajo; podrobnosti in spremembe najdete v viru, navedenem v opisu. Dogodke, vnesene tukaj, dodajajo njihovi organizatorji sami.',
    own: 'Vneseni tukaj',
    imported: 'Prevzeti',
  },
  card: {
    dogsWelcome: 'Psi dobrodošli',
    noDogs: 'Brez psov',
    children: 'Primerno za otroke',
    noChildren: 'Ni primerno za otroke',
    importedNote: ({ source }) => (
      <>
        Dogodek je prevzet iz koledarja {source}; niti njegov organizator niti
        večina udeležencev ga tukaj ne spremlja niti ne bere njegove razprave.
        Kontakt najdete na izvorni strani, na katero se povezuje konec opisa.
      </>
    ),
  },
  list: {
    search: 'Iskanje v naslovih',
    inView: 'Samo v trenutnem pogledu',
    noMatch: 'Noben dogodek ne ustreza merilom.',
    sorts: {
      date: 'Po datumu',
      title: 'Po naslovu',
      lengthAsc: 'Od najkrajšega',
      lengthDesc: 'Od najdaljšega',
      ascentAsc: 'Od najmanjšega vzpona',
      ascentDesc: 'Od največjega vzpona',
      durationAsc: 'Od najkrajšega trajanja',
      durationDesc: 'Od najdaljšega trajanja',
      nearMap: 'Najbližje središču zemljevida',
      nearHome: 'Najbližje mojim krajem',
      nearPlace: 'Najbližje kraju iz filtra',
      interestedDesc: 'Od največjega zanimanja',
      goingDesc: 'Od največ udeležencev',
    },
    show: 'Prikazano v vrsticah',
    interestedCount: 'Zainteresirani',
    goingCount: 'Udeleženci',
    distanceFrom: {
      nearMap: 'Razdalja od središča zemljevida',
      nearHome: 'Razdalja od najbližjega mojih krajev',
      nearPlace: 'Razdalja od kraja iz filtra',
    },
  },
  selection: {
    discussion: 'Razprava',
    backToEvents: 'Nazaj na dogodke',
    interested: 'Zanima me',
    going: 'Pridem',
    openInNewTab: 'Odpri v novem zavihku',
    loadHere: 'Naloži sem',
    deleteTitle: 'Izbriši dogodek',
    deleteMessage: ({ title }) =>
      `Želite izbrisati dogodek »${title}«? Povezan zemljevid ostane.`,
    addToCalendar: 'Dodaj v koledar',
    googleCalendar: 'Google Koledar',
    icsFile: 'Datoteka koledarja (Apple, Outlook…)',
  },
  calendar: {
    title: 'Naročnina v koledarju',
    intro:
      'Naročite se v svoji aplikaciji za koledar: dogodki se v njej prikažejo in ostanejo posodobljeni.',
    feed: 'Dogodki',
    myEvents: 'Moji ter tisti, ki me zanimajo ali se jih udeležim',
    myEventsName: 'Freemap: moji dogodki',
    create: 'Ustvari povezavo',
    tokenNote: 'Naročnina v koledarju',
    copy: 'Kopiraj',
    google: 'Dodaj v Google Koledar',
    app: 'Odpri v aplikaciji za koledar',
    secret:
      'Povezava vsebuje dostopni ključ: ne delite je. Isti ključ velja za vsako izbiro zgoraj in ga lahko prekličete v Račun › Aplikacijski žetoni.',
    loginRequired: 'Povezavo lahko ustvarite po prijavi.',
  },
  picking: {
    startPoint: 'Izberite mesto začetka',
    place: 'Izberite mesto',
  },
  savedFilters: {
    savedFilter: 'Shranjeni filter',
    dontSave: '— ne shrani',
    newFilter: 'Nov shranjeni filter',
    name: 'Ime',
    notify: 'Pošiljaj dogodke, ki ustrezajo temu filtru, po e-pošti',
    saveAndApply: 'Shrani in uporabi',
    datesWarning:
      'Fiksni datumi se ne shranijo: shranjeni filter zajema vse prihodnje dogodke. Če želite ohraniti razpon, izberite obdobje.',
    delete: 'Izbriši',
    deleteTitle: 'Izbriši shranjeni filter',
    deleteMessage: ({ name }) => `Želite izbrisati shranjeni filter »${name}«?`,
  },
  menu: {
    filter: 'Filter',
    clearFilter: 'Počisti filter',
    newEvent: 'Nov dogodek',
    calendar: 'Naročnina v koledarju',
  },
  colorize: {
    by: 'Obarvaj po',
    none: 'Brez',
    legend: 'Legenda',
    modes: {
      when: 'Termin',
      mine: 'Moji in drugi',
      transport: 'Dejavnost',
      distance: 'Dolžina',
      duration: 'Trajanje',
      ascent: 'Vzpon',
      difficulty: 'Zahtevnost',
      dogs: 'Psi',
      children: 'Otroci',
    },
    ended: 'Končani',
    happening: 'Poteka',
    several: 'Več',
    days: 'dni',
    mine: {
      mine: 'Moji',
      going: 'Pridem',
      interested: 'Zanima me',
      others: 'Drugi',
    },
    yes: 'Da',
    no: 'Ne',
  },
};

export default sl;
