import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { EventsMessages } from './EventsMessages.js';

const de: DeepPartialWithRequiredObjects<EventsMessages> = {
  noEvents: 'Keine Veranstaltungen gefunden',
  mapEvents: 'Veranstaltungen mit dieser Karte',
  fetchListError: ({ err }) =>
    addError(getMessages()!, 'Fehler beim Laden der Veranstaltungen', err),
  saveError: ({ err }) =>
    addError(getMessages()!, 'Fehler beim Speichern der Veranstaltung', err),
  coverError: ({ err }) =>
    addError(
      getMessages()!,
      'Die Veranstaltung ist gespeichert, ihr Titelbild jedoch nicht',
      err,
    ),
  replaceMapError: ({ err }) =>
    addError(
      getMessages()!,
      'Fehler beim Ersetzen der Karte der Veranstaltung, daher ist auch die Veranstaltung nicht gespeichert',
      err,
    ),
  newMapError: ({ err }) =>
    addError(
      getMessages()!,
      'Fehler beim Speichern der neuen Karte, daher ist auch die Veranstaltung nicht gespeichert',
      err,
    ),
  deleteError: ({ err }) =>
    addError(getMessages()!, 'Fehler beim Löschen der Veranstaltung', err),
  participationError: ({ err }) =>
    addError(getMessages()!, 'Fehler beim Speichern Ihrer Teilnahme', err),
  savedFilterError: ({ err }) =>
    addError(getMessages()!, 'Fehler beim Speichern des Filters', err),
  savedFiltersFull: () => 'Es können höchstens 20 Filter gespeichert werden.',
  loginToParticipate:
    'Melden Sie sich an, um Interesse oder Ihre Teilnahme anzugeben.',
  difficulty: {
    easy: 'Leicht',
    moderate: 'Mittel',
    demanding: 'Anspruchsvoll',
    expert: 'Für Experten',
  },
  activity: {
    foot: 'Spazieren',
    hiking: 'Wandern',
    'nordic-walking': 'Nordic Walking',
    running: 'Laufen',
    orienteering: 'Orientierungslauf',
    bike: 'Radtour',
    ebike: 'E-Bike',
    gravelbike: 'Gravelbike',
    mtb: 'Mountainbike',
    'mtb-gravity': 'Enduro / Downhill',
    racingbike: 'Rennrad',
    'kick-scooter': 'Tretroller',
    'ski-downhill': 'Ski alpin',
    'ski-xc': 'Langlauf',
    'ski-touring': 'Skitour',
    'ski-backcountry': 'Backcountry-Langlauf',
    snowshoeing: 'Schneeschuhwandern',
    'inline-skating': 'Inlineskaten',
    'ice-skating': 'Eislaufen',
    swimming: 'Freiwasserschwimmen',
    paddling: 'Kajak / Kanu',
    climbing: 'Klettern / Klettersteig',
    caving: 'Höhlentour',
    paragliding: 'Gleitschirmfliegen',
    'horse-riding': 'Reiten',
    geocaching: 'Geocaching',
    motorcycle: 'Motorrad',
  },
  notSaid: 'Keine Angabe',
  any: 'Beliebig',
  form: {
    newEvent: 'Neue Veranstaltung',
    editEvent: 'Veranstaltung bearbeiten',
    organizer: 'Veranstalter',
    organizerPlaceholder: 'Sie — oder Name eines Benutzers eingeben',
    organizerHint:
      'Die Veranstaltung wird für ihren Veranstalter eingetragen: ein bestehendes Konto oder ein neuer Name, aus dem ein Veranstalter ohne Anmeldung entsteht.',
    onlyOrganizer: 'Nur der Veranstalter kann die Veranstaltung ändern.',
    unavailable:
      'Die Veranstaltung kann nicht geladen werden — möglicherweise wurde sie gelöscht.',
    title: 'Titel',
    description: 'Beschreibung',
    contactHint:
      'Geben Sie an, wie Sie erreichbar sind — Telefonnummer, E-Mail oder Chatgruppe.',
    cover: 'Titelbild',
    coverTooLarge: 'Das Bild ist größer als 20 MB.',
    start: 'Beginn',
    end: 'Ende',
    endHint:
      'Ist kein Ende angegeben, dauert die Veranstaltung bis zum Tagesende.',
    endBeforeStart: 'Das Ende liegt vor dem Beginn.',
    dateOnly: 'Nur Datum, ohne Uhrzeit',
    linkedMap: 'Verknüpfte Karte',
    noMap: 'Keine',
    newMapFromContent: 'Neue Karte aus dem aktuellen Inhalt',
    replaceMapFromContent: 'Karte durch den aktuellen Inhalt ersetzen',
    noTripStats:
      'Die Karte enthält keine Route und keine Linien, aus denen sich Tourdaten ermitteln lassen.',
    unsavedTitle: 'Nicht gespeicherte Änderungen',
    unsavedMessage: ({ name }) =>
      `Die geöffnete Karte „${name}“ hat nicht gespeicherte Änderungen. Diese speichern und die Karte verknüpfen oder den Inhalt als neue Karte speichern?`,
    saveOpenMap: ({ name }) => `„${name}“ speichern`,
    newMap: 'Neue Karte',
    startPoint: 'Startpunkt',
    setLocation: 'Ort festlegen',
    transport: 'Aktivität',
    moreActivities: 'Mehr',
    fewerActivities: 'Weniger',
    difficulty: 'Schwierigkeit',
    dogs: 'Hunde',
    dogsWelcome: 'Willkommen',
    dogsNotAllowed: 'Nicht erlaubt',
    children: 'Kinder',
    childrenSuitable: 'Geeignet',
    childrenNotSuitable: 'Nicht geeignet',
    length: 'Länge',
    duration: 'Dauer',
    ascent: 'Anstieg',
    descent: 'Abstieg',
  },
  filter: {
    title: 'Veranstaltungsfilter',
    date: 'Datum',
    dateHint:
      'Ohne Startdatum werden nur Veranstaltungen angezeigt, die noch nicht zu Ende sind.',
    periods: {
      dates: 'Datumsbereich',
      '1w': '1 Woche',
      '2w': '2 Wochen',
      '1m': '1 Monat',
      '3m': '3 Monate',
    },
    near: 'In der Nähe von',
    anywhere: 'Überall',
    within: 'im Umkreis von',
    myLocation: 'Mein Standort',
    dogsWelcome: 'Hunde willkommen',
    childrenSuitable: 'Für Kinder geeignet',
    from: 'von',
    to: 'bis',
    unsaid: 'Auch Veranstaltungen ohne Angabe',
    unsaidHint:
      'Anreise, Schwierigkeit, Länge, Dauer und Anstieg: Veranstaltungen ohne diese Angaben werden ebenfalls angezeigt.',
    origin: 'Herkunft',
    originHint:
      'Übernommene Veranstaltungen werden automatisch aus den Kalendern von Organisationen wie Wandervereinen übernommen. Ihre Veranstalter verfolgen sie hier nicht; Einzelheiten und Änderungen finden Sie in der in der Beschreibung genannten Quelle. Hier eingetragene Veranstaltungen fügen ihre Veranstalter selbst hinzu.',
    own: 'Hier eingetragen',
    imported: 'Übernommen',
  },
  card: {
    dogsWelcome: 'Hunde willkommen',
    noDogs: 'Keine Hunde',
    children: 'Für Kinder geeignet',
    noChildren: 'Nicht für Kinder',
    importedNote: ({ source }) => (
      <>
        Diese Veranstaltung stammt aus dem Kalender von {source}; weder ihr
        Veranstalter noch die meisten Teilnehmenden verfolgen sie hier oder
        lesen ihre Diskussion. Einen Kontakt finden Sie auf der Quellseite, die
        am Ende der Beschreibung verlinkt ist.
      </>
    ),
  },
  list: {
    search: 'In Titeln suchen',
    inView: 'Nur im aktuellen Kartenausschnitt',
    noMatch: 'Keine Veranstaltung entspricht den Kriterien.',
    sorts: {
      date: 'Nach Datum',
      title: 'Nach Titel',
      lengthAsc: 'Kürzeste zuerst',
      lengthDesc: 'Längste zuerst',
      ascentAsc: 'Geringster Anstieg zuerst',
      ascentDesc: 'Größter Anstieg zuerst',
      durationAsc: 'Kürzeste Dauer zuerst',
      durationDesc: 'Längste Dauer zuerst',
      nearMap: 'Nächste zur Kartenmitte',
      nearHome: 'Am nächsten zu meinen Orten',
      nearPlace: 'Nächste zum Ort im Filter',
      interestedDesc: 'Größtes Interesse zuerst',
      goingDesc: 'Meiste Teilnehmende zuerst',
    },
    show: 'In den Zeilen angezeigt',
    interestedCount: 'Interessiert',
    goingCount: 'Nehmen teil',
    distanceFrom: {
      nearMap: 'Entfernung von der Kartenmitte',
      nearHome: 'Entfernung vom nächsten meiner Orte',
      nearPlace: 'Entfernung vom Ort im Filter',
    },
  },
  selection: {
    discussion: 'Diskussion',
    backToEvents: 'Zurück zu den Veranstaltungen',
    interested: 'Interessiert',
    going: 'Dabei',
    openInNewTab: 'In neuem Tab öffnen',
    loadHere: 'Hier laden',
    deleteTitle: 'Veranstaltung löschen',
    deleteMessage: ({ title }) =>
      `Veranstaltung „${title}“ löschen? Die verknüpfte Karte bleibt erhalten.`,
    addToCalendar: 'Zum Kalender hinzufügen',
    googleCalendar: 'Google Kalender',
    icsFile: 'Kalenderdatei (Apple, Outlook…)',
  },
  calendar: {
    title: 'Kalenderabonnement',
    intro:
      'Abonnieren Sie es in Ihrer Kalender-App, dann erscheinen die Veranstaltungen dort und bleiben aktuell.',
    feed: 'Veranstaltungen',
    myEvents:
      'Meine und die, für die ich mich interessiere oder zu denen ich komme',
    myEventsName: 'Freemap: meine Veranstaltungen',
    create: 'Link erstellen',
    tokenNote: 'Kalenderabonnement',
    copy: 'Kopieren',
    google: 'Zu Google Kalender hinzufügen',
    app: 'In Kalender-App öffnen',
    secret:
      'Der Link enthält einen Zugangsschlüssel: Geben Sie ihn nicht weiter. Derselbe Schlüssel gilt für jede Auswahl oben und lässt sich unter Konto › App-Tokens widerrufen.',
    loginRequired: 'Ein Link kann nach der Anmeldung erstellt werden.',
  },
  picking: {
    startPoint: 'Startpunkt auswählen',
    place: 'Ort auswählen',
  },
  savedFilters: {
    savedFilter: 'Gespeicherter Filter',
    dontSave: '— nicht speichern',
    newFilter: 'Neuer gespeicherter Filter',
    name: 'Name',
    notify: 'Passende Veranstaltungen per E-Mail senden',
    saveAndApply: 'Speichern und anwenden',
    datesWarning:
      'Feste Daten werden nicht gespeichert: Der gespeicherte Filter umfasst alle kommenden Veranstaltungen. Um einen Bereich zu behalten, wählen Sie stattdessen einen Zeitraum.',
    delete: 'Löschen',
    deleteTitle: 'Gespeicherten Filter löschen',
    deleteMessage: ({ name }) => `Den gespeicherten Filter „${name}“ löschen?`,
  },
  menu: {
    filter: 'Filter',
    clearFilter: 'Filter aufheben',
    newEvent: 'Neue Veranstaltung',
    calendar: 'Kalenderabonnement',
  },
  colorize: {
    by: 'Einfärben nach',
    none: 'Keine',
    legend: 'Legende',
    modes: {
      when: 'Termin',
      mine: 'Meine und andere',
      transport: 'Aktivität',
      distance: 'Länge',
      duration: 'Dauer',
      ascent: 'Anstieg',
      difficulty: 'Schwierigkeit',
      dogs: 'Hunde',
      children: 'Kinder',
    },
    ended: 'Beendet',
    happening: 'Läuft',
    several: 'Mehrere',
    days: 'Tage',
    mine: {
      mine: 'Meine',
      going: 'Dabei',
      interested: 'Interessiert',
      others: 'Andere',
    },
    yes: 'Ja',
    no: 'Nein',
  },
};

export default de;
