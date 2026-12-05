import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { EventsMessages } from './EventsMessages.js';

const fr: DeepPartialWithRequiredObjects<EventsMessages> = {
  fetchListError: ({ err }) =>
    addError(getMessages()!, 'Erreur lors du chargement des événements', err),
  saveError: ({ err }) =>
    addError(
      getMessages()!,
      'Erreur lors de l’enregistrement de l’événement',
      err,
    ),
  deleteError: ({ err }) =>
    addError(
      getMessages()!,
      'Erreur lors de la suppression de l’événement',
      err,
    ),
  difficulty: {
    easy: 'Facile',
    moderate: 'Moyenne',
    demanding: 'Difficile',
    expert: 'Expert',
  },
  activity: {
    foot: 'Marche',
    hiking: 'Randonnée',
    'nordic-walking': 'Marche nordique',
    running: 'Course à pied',
    orienteering: 'Course d’orientation',
    bike: 'Cyclotourisme',
    ebike: 'Vélo électrique',
    gravelbike: 'Gravel',
    mtb: 'VTT',
    'mtb-gravity': 'Enduro / descente',
    racingbike: 'Vélo de route',
    'kick-scooter': 'Trottinette',
    'ski-downhill': 'Ski alpin',
    'ski-xc': 'Ski de fond',
    'ski-touring': 'Ski de randonnée',
    'ski-backcountry': 'Ski nordique hors piste',
    snowshoeing: 'Raquettes',
    'inline-skating': 'Roller',
    'ice-skating': 'Patinage sur glace',
    swimming: 'Nage en eau libre',
    paddling: 'Kayak / canoë',
    climbing: 'Escalade / via ferrata',
    caving: 'Spéléologie',
    paragliding: 'Parapente',
    'horse-riding': 'Équitation',
    geocaching: 'Géocaching',
    motorcycle: 'Moto',
  },
  form: {
    newEvent: 'Nouvel événement',
    editEvent: 'Modifier l’événement',
    organizer: 'Organisateur',
    organizerPlaceholder: 'Vous — ou saisissez le nom d’un utilisateur',
    organizerHint:
      'L’événement est saisi au nom de son organisateur : un compte existant, ou un nouveau nom, qui devient un organisateur sans connexion.',
    onlyOrganizer: 'Seul l’organisateur de l’événement peut le modifier.',
    unavailable:
      'Impossible de charger cet événement — il a peut-être été supprimé.',
    title: 'Titre',
    description: 'Description',
    contactHint:
      'Indiquez comment vous joindre — un numéro de téléphone, un e-mail ou un groupe de discussion.',
    cover: 'Image de couverture',
    coverTooLarge: 'L’image dépasse 20 Mo.',
    start: 'Début',
    end: 'Fin',
    endHint:
      'Sans fin indiquée, l’événement dure jusqu’à la fin de la journée.',
    endBeforeStart: 'La fin précède le début.',
    dateOnly: 'Dates uniquement, sans heure',
    linkedMap: 'Carte associée',
    noMap: 'Aucune',
    newMapFromContent: 'Nouvelle carte à partir du contenu actuel',
    replaceMapFromContent: 'Remplacer la carte par le contenu actuel',
    noTripStats:
      'La carte ne contient ni itinéraire ni lignes dont tirer les données de la sortie.',
    unsavedTitle: 'Modifications non enregistrées',
    unsavedMessage: ({ name }) =>
      `La carte ouverte « ${name} » contient des modifications non enregistrées. Les enregistrer et associer cette carte, ou enregistrer le contenu comme nouvelle carte ?`,
    saveOpenMap: ({ name }) => `Enregistrer « ${name} »`,
    newMap: 'Nouvelle carte',
    startPoint: 'Lieu de départ',
    setLocation: 'Définir la position',
    transport: 'Activité',
    moreActivities: 'Plus',
    fewerActivities: 'Moins',
    difficulty: 'Difficulté',
    dogs: 'Chiens',
    dogsWelcome: 'Bienvenus',
    dogsNotAllowed: 'Non admis',
    children: 'Enfants',
    childrenSuitable: 'Adapté',
    childrenNotSuitable: 'Non adapté',
    length: 'Longueur',
    duration: 'Durée',
    ascent: 'Dénivelé positif',
    descent: 'Dénivelé négatif',
  },
  filter: {
    title: 'Filtre des événements',
    date: 'Date',
    dateHint:
      'Sans date de début, seuls les événements qui ne sont pas encore terminés sont affichés.',
    periods: {
      dates: 'Dates',
      '1w': '1 semaine',
      '2w': '2 semaines',
      '1m': '1 mois',
      '3m': '3 mois',
    },
    near: 'À proximité de',
    anywhere: 'Partout',
    within: 'dans un rayon de',
    myLocation: 'Ma position',
    dogsWelcome: 'Chiens bienvenus',
    childrenSuitable: 'Adapté aux enfants',
    from: 'de',
    to: 'à',
    unsaid: 'Inclure les événements qui ne le précisent pas',
    unsaidHint:
      'Mode de déplacement, difficulté, longueur, durée et dénivelé positif : les événements qui ne les précisent pas sont aussi affichés.',
    origin: 'Origine',
    originHint:
      'Les événements importés sont repris automatiquement des calendriers d’organisations, comme des clubs de randonnée. Leurs organisateurs ne les suivent pas ici ; pour les détails et les changements, consultez la source indiquée dans la description. Les événements saisis ici sont ajoutés par leurs organisateurs eux-mêmes.',
    own: 'Saisis ici',
    imported: 'Importés',
  },
  card: {
    dogsWelcome: 'Chiens bienvenus',
    noDogs: 'Sans chiens',
    children: 'Adapté aux enfants',
    noChildren: 'Non adapté aux enfants',
    importedNote: ({ source }) => (
      <>
        Cet événement est importé du calendrier {source} ; ni son organisateur
        ni la plupart de ses participants ne le suivent ici ni ne lisent sa
        discussion. Vous trouverez un contact sur la page source, liée à la fin
        de la description.
      </>
    ),
  },
  list: {
    search: 'Rechercher dans les titres',
    inView: 'Seulement dans la vue actuelle',
    noMatch: 'Aucun événement ne correspond aux critères.',
    sorts: {
      date: 'Par date',
      title: 'Par titre',
      lengthAsc: 'Du plus court',
      lengthDesc: 'Du plus long',
      ascentAsc: 'Du plus faible dénivelé',
      ascentDesc: 'Du plus fort dénivelé',
      durationAsc: 'De la plus courte durée',
      durationDesc: 'De la plus longue durée',
      nearMap: 'Au plus près du centre de la carte',
      nearHome: 'Au plus près de mes lieux',
      nearPlace: 'Au plus près du lieu du filtre',
      interestedDesc: 'Les plus suivis d’abord',
      goingDesc: 'Le plus de participants d’abord',
    },
    show: 'Affiché dans les lignes',
    interestedCount: 'Intéressés',
    goingCount: 'Participants',
    distanceFrom: {
      nearMap: 'Distance du centre de la carte',
      nearHome: 'Distance du plus proche de mes lieux',
      nearPlace: 'Distance du lieu du filtre',
    },
  },
  selection: {
    discussion: 'Discussion',
    backToEvents: 'Retour aux événements',
    interested: 'Ça m’intéresse',
    going: 'J’y participe',
    openInNewTab: 'Ouvrir dans un nouvel onglet',
    loadHere: 'Charger ici',
    deleteTitle: 'Supprimer l’événement',
    deleteMessage: ({ title }) =>
      `Supprimer l’événement « ${title} » ? La carte associée est conservée.`,
    addToCalendar: 'Ajouter au calendrier',
    googleCalendar: 'Google Agenda',
    icsFile: 'Fichier de calendrier (Apple, Outlook…)',
  },
  calendar: {
    title: 'Abonnement au calendrier',
    intro:
      'Abonnez-vous dans votre application de calendrier : les événements y apparaissent et restent à jour.',
    feed: 'Événements',
    myEvents: 'Les miens, et ceux qui m’intéressent ou auxquels je participe',
    myEventsName: 'Freemap : mes événements',
    create: 'Créer un lien',
    tokenNote: 'Abonnement au calendrier',
    copy: 'Copier',
    google: 'Ajouter à Google Agenda',
    app: 'Ouvrir dans l’application de calendrier',
    secret:
      'Le lien contient une clé d’accès : gardez-le pour vous. La même clé vaut pour chaque choix ci-dessus et peut être révoquée dans Compte › Jetons d’application.',
    loginRequired: 'Un lien peut être créé après la connexion.',
  },
  picking: {
    startPoint: 'Sélectionnez le lieu de départ',
    place: 'Sélectionnez un lieu',
  },
  savedFilters: {
    savedFilter: 'Filtre enregistré',
    dontSave: '— ne pas enregistrer',
    newFilter: 'Nouveau filtre enregistré',
    name: 'Nom',
    notify: 'Recevoir par e-mail les événements correspondant à ce filtre',
    saveAndApply: 'Enregistrer et appliquer',
    datesWarning:
      'Les dates fixes ne sont pas enregistrées : le filtre enregistré couvre tous les événements à venir. Pour conserver une plage, choisissez plutôt une période.',
    delete: 'Supprimer',
    deleteTitle: 'Supprimer le filtre enregistré',
    deleteMessage: ({ name }) => `Supprimer le filtre enregistré « ${name} » ?`,
  },
  menu: {
    filter: 'Filtre',
    clearFilter: 'Effacer le filtre',
    newEvent: 'Nouvel événement',
    calendar: 'Abonnement au calendrier',
  },
  colorize: {
    modes: {
      when: 'Date',
      mine: 'Les miens et les autres',
      transport: 'Activité',
      distance: 'Longueur',
      duration: 'Durée',
      ascent: 'Dénivelé positif',
      difficulty: 'Difficulté',
      dogs: 'Chiens',
      children: 'Enfants',
    },
    mine: {
      mine: 'Les miens',
      going: 'J’y participe',
      interested: 'Ça m’intéresse',
      others: 'Autres',
    },
    by: 'Colorer selon',
    none: 'Aucun',
    legend: 'Légende',
    ended: 'Terminé',
    happening: 'En cours',
    several: 'Plusieurs',
    days: 'jours',
    yes: 'Oui',
    no: 'Non',
  },
  noEvents: 'Aucun événement trouvé',
  mapEvents: 'Événements avec cette carte',
  coverError: ({ err }) =>
    addError(
      getMessages()!,
      'L’événement est enregistré, mais pas son image de couverture',
      err,
    ),
  replaceMapError: ({ err }) =>
    addError(
      getMessages()!,
      'Erreur lors du remplacement de la carte de l’événement, l’événement n’est donc pas enregistré non plus',
      err,
    ),
  newMapError: ({ err }) =>
    addError(
      getMessages()!,
      'Erreur lors de l’enregistrement de la nouvelle carte, l’événement n’est donc pas enregistré non plus',
      err,
    ),
  participationError: ({ err }) =>
    addError(
      getMessages()!,
      'Erreur lors de l’enregistrement de votre participation',
      err,
    ),
  savedFilterError: ({ err }) =>
    addError(getMessages()!, 'Erreur lors de l’enregistrement du filtre', err),
  savedFiltersFull: () => 'Vous pouvez enregistrer au plus 20 filtres.',
  loginToParticipate:
    'Connectez-vous pour indiquer votre intérêt ou votre participation.',
  notSaid: 'Non précisé',
  any: 'Indifférent',
};

export default fr;
