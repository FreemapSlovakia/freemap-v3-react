import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { EventsMessages } from './EventsMessages.js';

const it: DeepPartialWithRequiredObjects<EventsMessages> = {
  fetchListError: ({ err }) =>
    addError(getMessages()!, 'Errore durante il caricamento degli eventi', err),
  saveError: ({ err }) =>
    addError(getMessages()!, "Errore durante il salvataggio dell'evento", err),
  deleteError: ({ err }) =>
    addError(getMessages()!, "Errore durante l'eliminazione dell'evento", err),
  difficulty: {
    easy: 'Facile',
    moderate: 'Media',
    demanding: 'Impegnativa',
    expert: 'Per esperti',
  },
  activity: {
    foot: 'Camminata',
    hiking: 'Escursionismo',
    'nordic-walking': 'Nordic walking',
    running: 'Corsa',
    orienteering: 'Orienteering',
    bike: 'Cicloturismo',
    ebike: 'E-bike',
    gravelbike: 'Gravel',
    mtb: 'Mountain bike',
    'mtb-gravity': 'Enduro / downhill',
    racingbike: 'Bici da corsa',
    'kick-scooter': 'Monopattino',
    'ski-downhill': 'Sci alpino',
    'ski-xc': 'Sci di fondo',
    'ski-touring': 'Scialpinismo',
    'ski-backcountry': 'Sci escursionismo',
    snowshoeing: 'Ciaspole',
    'inline-skating': 'Pattinaggio in linea',
    'ice-skating': 'Pattinaggio su ghiaccio',
    swimming: 'Nuoto in acque libere',
    paddling: 'Kayak / canoa',
    climbing: 'Arrampicata / ferrate',
    caving: 'Speleologia',
    paragliding: 'Parapendio',
    'horse-riding': 'Equitazione',
    geocaching: 'Geocaching',
    motorcycle: 'Moto',
  },
  form: {
    newEvent: 'Nuovo evento',
    editEvent: 'Modifica evento',
    organizer: 'Organizzatore',
    organizerPlaceholder: 'Lei — oppure scriva il nome di un utente',
    organizerHint:
      'L’evento viene inserito a nome del suo organizzatore: un account esistente oppure un nome nuovo, che diventa un organizzatore senza accesso.',
    onlyOrganizer: 'Solo l’organizzatore dell’evento può modificarlo.',
    unavailable:
      'Impossibile caricare questo evento — potrebbe essere stato eliminato.',
    title: 'Titolo',
    description: 'Descrizione',
    contactHint:
      'Indichi come essere contattati — un numero di telefono, un’e-mail o un gruppo di chat.',
    cover: 'Immagine di copertina',
    coverTooLarge: 'L’immagine supera i 20 MB.',
    start: 'Inizio',
    end: 'Fine',
    endHint: 'Senza fine, l’evento dura fino alla fine della giornata.',
    endBeforeStart: 'La fine è prima dell’inizio.',
    dateOnly: 'Solo date, senza orario',
    linkedMap: 'Mappa collegata',
    noMap: 'Nessuna',
    newMapFromContent: 'Nuova mappa dal contenuto attuale',
    replaceMapFromContent: 'Sostituire la mappa con il contenuto attuale',
    noTripStats:
      'La mappa non ha un percorso né linee da cui ricavare i dati dell’escursione.',
    unsavedTitle: 'Modifiche non salvate',
    unsavedMessage: ({ name }) =>
      `La mappa aperta «${name}» ha modifiche non salvate. Salvarle e collegarla, oppure salvare il contenuto come nuova mappa?`,
    saveOpenMap: ({ name }) => `Salva «${name}»`,
    newMap: 'Nuova mappa',
    startPoint: 'Punto di partenza',
    setLocation: 'Imposta la posizione',
    transport: 'Attività',
    moreActivities: 'Altro',
    fewerActivities: 'Meno',
    difficulty: 'Difficoltà',
    dogs: 'Cani',
    dogsWelcome: 'Benvenuti',
    dogsNotAllowed: 'Non ammessi',
    children: 'Bambini',
    childrenSuitable: 'Adatto',
    childrenNotSuitable: 'Non adatto',
    length: 'Lunghezza',
    duration: 'Durata',
    ascent: 'Salita',
    descent: 'Discesa',
  },
  filter: {
    title: 'Filtro eventi',
    date: 'Data',
    dateHint:
      'Senza una data di inizio vengono mostrati solo gli eventi non ancora terminati.',
    periods: {
      dates: 'Intervallo',
      '1w': '1 settimana',
      '2w': '2 settimane',
      '1m': '1 mese',
      '3m': '3 mesi',
    },
    near: 'Vicino a',
    anywhere: 'Ovunque',
    within: 'entro',
    myLocation: 'La mia posizione',
    dogsWelcome: 'Cani benvenuti',
    childrenSuitable: 'Adatto ai bambini',
    from: 'da',
    to: 'a',
    unsaid: 'Includi gli eventi che non lo indicano',
    unsaidHint:
      'Mezzo, difficoltà, lunghezza, durata e salita: vengono mostrati anche gli eventi che non li indicano.',
    origin: 'Origine',
    originHint:
      'Gli eventi importati vengono ripresi automaticamente dai calendari di organizzazioni come i club escursionistici. I loro organizzatori non li seguono qui; per dettagli e modifiche consulti la fonte indicata nella descrizione. Gli eventi inseriti qui sono aggiunti dai loro stessi organizzatori.',
    own: 'Inseriti qui',
    imported: 'Importati',
  },
  card: {
    dogsWelcome: 'Cani benvenuti',
    noDogs: 'Senza cani',
    children: 'Adatto ai bambini',
    noChildren: 'Non adatto ai bambini',
    importedNote: ({ source }) => (
      <>
        Questo evento è importato dal calendario di {source}; né l’organizzatore
        né la maggior parte dei partecipanti lo seguono qui o ne leggono la
        discussione. Trova un contatto nella pagina di origine, collegata alla
        fine della descrizione.
      </>
    ),
  },
  list: {
    search: 'Cerca nei titoli',
    inView: 'Solo nella vista attuale',
    noMatch: 'Nessun evento corrisponde ai criteri.',
    sorts: {
      date: 'Per data',
      title: 'Per titolo',
      lengthAsc: 'Dal più corto',
      lengthDesc: 'Dal più lungo',
      ascentAsc: 'Dal dislivello minore',
      ascentDesc: 'Dal dislivello maggiore',
      durationAsc: 'Dalla durata minore',
      durationDesc: 'Dalla durata maggiore',
      nearMap: 'Più vicini al centro della mappa',
      nearHome: 'Più vicini ai miei luoghi',
      nearPlace: 'Più vicini al luogo del filtro',
      interestedDesc: 'Prima i più seguiti',
      goingDesc: 'Prima quelli con più partecipanti',
    },
    show: 'Mostrato nelle righe',
    interestedCount: 'Interessati',
    goingCount: 'Partecipanti',
    distanceFrom: {
      nearMap: 'Distanza dal centro della mappa',
      nearHome: 'Distanza dal più vicino dei miei luoghi',
      nearPlace: 'Distanza dal luogo del filtro',
    },
  },
  selection: {
    discussion: 'Discussione',
    backToEvents: 'Torna agli eventi',
    interested: 'Interessato',
    going: 'Partecipo',
    openInNewTab: 'Apri in una nuova scheda',
    loadHere: 'Carica qui',
    deleteTitle: 'Elimina evento',
    deleteMessage: ({ title }) =>
      `Eliminare l’evento «${title}»? La mappa collegata resta.`,
    addToCalendar: 'Aggiungi al calendario',
    googleCalendar: 'Google Calendar',
    icsFile: 'File di calendario (Apple, Outlook…)',
  },
  calendar: {
    title: 'Abbonamento al calendario',
    intro:
      'Si abboni nella Sua app di calendario: gli eventi vi compaiono e restano aggiornati.',
    feed: 'Eventi',
    myEvents: 'I miei, e quelli che mi interessano o a cui partecipo',
    myEventsName: 'Freemap: i miei eventi',
    create: 'Crea un link',
    tokenNote: 'Abbonamento al calendario',
    copy: 'Copia',
    google: 'Aggiungi a Google Calendar',
    app: 'Apri nell’app di calendario',
    secret:
      'Il link contiene una chiave di accesso: non lo condivida. La stessa chiave vale per ogni scelta qui sopra e si può revocare in Account › Token delle app.',
    loginRequired: 'Un link si può creare dopo l’accesso.',
  },
  picking: {
    startPoint: 'Selezioni il punto di partenza',
    place: 'Selezioni il luogo',
  },
  savedFilters: {
    savedFilter: 'Filtro salvato',
    dontSave: '— non salvare',
    newFilter: 'Nuovo filtro salvato',
    name: 'Nome',
    notify: 'Invia via e-mail gli eventi che corrispondono a questo filtro',
    saveAndApply: 'Salva e applica',
    datesWarning:
      'Le date fisse non vengono salvate: il filtro salvato comprende tutti gli eventi futuri. Per mantenere un intervallo, scelga invece un periodo.',
    delete: 'Elimina',
    deleteTitle: 'Elimina filtro salvato',
    deleteMessage: ({ name }) => `Eliminare il filtro salvato «${name}»?`,
  },
  menu: {
    filter: 'Filtro',
    clearFilter: 'Rimuovi filtro',
    newEvent: 'Nuovo evento',
    calendar: 'Abbonamento al calendario',
  },
  colorize: {
    modes: {
      when: 'Data',
      mine: 'Miei e altri',
      transport: 'Attività',
      distance: 'Lunghezza',
      duration: 'Durata',
      ascent: 'Salita',
      difficulty: 'Difficoltà',
      dogs: 'Cani',
      children: 'Bambini',
    },
    mine: {
      mine: 'Miei',
      going: 'Partecipo',
      interested: 'Interessato',
      others: 'Altri',
    },
    by: 'Colora per',
    none: 'Nessuno',
    legend: 'Legenda',
    ended: 'Terminato',
    happening: 'In corso',
    several: 'Più mezzi',
    days: 'giorni',
    yes: 'Sì',
    no: 'No',
  },
  noEvents: 'Nessun evento trovato',
  mapEvents: 'Eventi con questa mappa',
  coverError: ({ err }) =>
    addError(
      getMessages()!,
      'L’evento è stato salvato, ma non la sua immagine di copertina',
      err,
    ),
  replaceMapError: ({ err }) =>
    addError(
      getMessages()!,
      'Errore durante la sostituzione della mappa dell’evento, quindi neanche l’evento è stato salvato',
      err,
    ),
  newMapError: ({ err }) =>
    addError(
      getMessages()!,
      'Errore durante il salvataggio della nuova mappa, quindi neanche l’evento è stato salvato',
      err,
    ),
  participationError: ({ err }) =>
    addError(
      getMessages()!,
      'Errore durante il salvataggio della sua partecipazione',
      err,
    ),
  savedFilterError: ({ err }) =>
    addError(getMessages()!, 'Errore durante il salvataggio del filtro', err),
  savedFiltersFull: () => 'Si possono salvare al massimo 20 filtri.',
  loginToParticipate:
    'Acceda per indicare che è interessato o che parteciperà.',
  notSaid: 'Non indicato',
  any: 'Qualsiasi',
};

export default it;
