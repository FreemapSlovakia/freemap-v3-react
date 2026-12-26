import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { MapSettingsMessages } from './MapSettingsMessages.js';

const de: DeepPartialWithRequiredObjects<MapSettingsMessages> = {
  install: 'Installieren — diese Karte in den Kartenmenüs anbieten',
  searchLibrary: ({ count }) => `${count} Karten durchsuchen`,
  catalogCredit: 'Die Kartenliste der Bibliothek stützt sich teilweise auf den',
  filters: {
    toggle: 'Filter',
    clear: 'Filter zurücksetzen',
    kind: 'Art',
    builtIn: 'Eingebaut',
    fromLibrary: 'Aus der Bibliothek',
    custom: 'Benutzerdefiniert',
    offline: 'Offline',
    presets: 'Voreinstellungen',
    shownIn: 'Angezeigt',
    toolbar: 'In der Werkzeugleiste',
    menu: 'Im Menü',
    shortcut: 'Mit Tastenkürzel',
    hidden: 'Verborgen',
    technology: 'Technologie',
    dataLayers: 'Datenebenen',
    category: 'Kategorie',
    country: 'Land',
    anyCountry: 'Alle Länder',
    includeMultiCountry: 'Länderübergreifende Karten einschließen',
    photo: 'Orthofotos',
    historicphoto: 'Historische Luftbilder',
    historicmap: 'Historische Karten',
    map: 'Karten',
    elevation: 'Höhe',
    other: 'Sonstige',
    coversView: 'Deckt diese Ansicht ab',
  },
  preview: 'Vorschau auf der Karte',
  installMap: 'Installieren',
  uninstallMap: 'Deinstallieren',
  suggestMap: (
    <>
      Kennen Sie eine Karte, die wir nicht haben? Schreiben Sie uns an{' '}
      <a href="mailto:freemap@freemap.sk">freemap@freemap.sk</a>.
    </>
  ),
  modifyCustomMapTitle: (name) => (
    <>
      Benutzerdefinierte Karte <i>{name}</i> bearbeiten
    </>
  ),
  modifyPresetTitle: (name) => (
    <>
      Kartenvoreinstellung <i>{name}</i> bearbeiten
    </>
  ),
  resetConfirm:
    'Symbolleisten-, Menü- und Tastenkürzel-Einstellungen aller Karten und ihre Einrichtung (Deckkraft, Ebenen, Schattierung…) auf die Standardwerte zurücksetzen? Installierte Karten bleiben installiert.',
  downloadOffline: 'Für die Offline-Nutzung herunterladen',
  keepOnMap: 'Auf der Karte lassen',
  backToLibrary: 'Zurück zur Bibliothek',
  overlayOpacity: 'Deckkraft',
  shownOnMap: 'Auf der Karte anzeigen',
  showInMenu: 'Im Menü anzeigen',
  showInToolbar: 'In der Werkzeugleiste anzeigen',
  keyboardShortcut: 'Tastenkürzel',
  saveSuccess: 'Einstellungen wurden gespeichert.',
  wmsLayers: {
    search: 'Ebenen suchen',
    selectAll: 'Alle auswählen',
    deselectAll: 'Alle abwählen',
  },
  savingError: ({ err }) =>
    addError(getMessages()!, 'Fehler beim Speichern der Einstellungen', err),
  customMapSaved: 'Die benutzerdefinierte Karte wurde gespeichert.',
  preset: 'Kartenvoreinstellung',
  presetSaved: 'Die Kartenvoreinstellung wurde gespeichert.',
  newPreset: 'Neue Kartenvoreinstellung',
  saveAsPreset: 'Als Voreinstellung speichern',
  saveLayersAsPreset: 'Ebenen als Voreinstellung speichern',
  saveLayersAsPresetHint:
    'Eine neue Voreinstellung aus Kopien der Karten auf der Karte, Voreinstellungen zerlegt.',
  leftOutOfPreset: (layers) =>
    `Eine Voreinstellung enthält nur Karten, daher nicht enthalten: ${layers}.`,
  deleteAlsoNamed: (names) =>
    `Die darauf aufbauenden Karten werden ebenfalls gelöscht: ${names}.`,
  duplicatePreset: 'Duplizieren',
  saveAsMap: 'Als Karte speichern',
  namedMapHint:
    'Ihre Schummerung, WMS-Ebenen oder Farbe werden im Bedienfeld Kartenebenen eingestellt; eine Änderung gilt überall, wo die Karte verwendet wird.',
  newNamedMap: 'Neue benannte Karte',
  unappliedShading:
    'Schummerungsänderungen noch nicht angewendet: auf den Namen der Karte klicken, dann auf Anwenden.',
  openPreset: 'Auf der Karte zeigen',
  addMap: 'Karte hinzufügen',
  presetEmpty: 'Keine Ebenen.',
  filterItems: 'Filtern',
  sorts: {
    order: 'Reihenfolge auf der Karte',
    name: 'Nach Name',
    longest: 'Längste zuerst',
    largest: 'Größte zuerst',
  },
  nothingInView: 'In diesem Kartenausschnitt wurde nichts gefunden.',
  presetHint:
    'Ihre Ebenen werden auf der Karte bearbeitet: Öffnen Sie die Voreinstellung im Bedienfeld Kartenebenen. Jede Änderung wird sofort gespeichert.',
  baseMaps: 'Grundkarten',
  overlays: 'Überlagerungsebenen',
  customMapNoCors: (
    <>
      Dieser Server erlaubt anderen Websites nicht, seine Bilder zu zeichnen (er
      sendet keine CORS-Header), daher wird die Karte nicht angezeigt. Wenn die
      Karte öffentlich ist, schreiben Sie uns an{' '}
      <a href="mailto:freemap@freemap.sk">freemap@freemap.sk</a>, und wir nehmen
      sie in die Kartenbibliothek auf, die sie anzeigen kann. Der Server kann
      die Anfrage auch ablehnen: Prüfen Sie die URL und einen darin enthaltenen
      Schlüssel.
    </>
  ),
  customMapStatus: (status) =>
    `Der Server hat auf ein Testbild mit einem Fehler geantwortet (${status}). Prüfen Sie die URL oder ob der Server einen Schlüssel oder eine Anmeldung verlangt.`,
  customMapUnreachable:
    'Der Server hat auf ein Testbild nicht geantwortet. Prüfen Sie die URL oder versuchen Sie es später erneut.',
  customMapNotFound:
    'Der Server hat an den Teststellen dieser Ansicht keine Bilder (404). Prüfen Sie die URL; die Karte deckt dieses Gebiet möglicherweise auch nicht ab.',
};

export default de;
