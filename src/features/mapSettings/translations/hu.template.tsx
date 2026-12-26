import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { MapSettingsMessages } from './MapSettingsMessages.js';

const hu: DeepPartialWithRequiredObjects<MapSettingsMessages> = {
  install: 'Telepítés — a térkép megjelenik a térképmenükben',
  searchLibrary: ({ count }) => `Keresés ${count} térkép között`,
  catalogCredit: 'A térképtár listájának egyik forrása:',
  filters: {
    toggle: 'Szűrők',
    clear: 'Szűrők törlése',
    kind: 'Fajta',
    builtIn: 'Beépített',
    fromLibrary: 'A térképtárból',
    custom: 'Egyéni',
    offline: 'Offline',
    presets: 'Előbeállítások',
    shownIn: 'Megjelenik',
    toolbar: 'Az eszköztáron',
    menu: 'A menüben',
    shortcut: 'Gyorsbillentyűvel',
    hidden: 'Rejtett',
    technology: 'Technológia',
    dataLayers: 'Adatrétegek',
    category: 'Kategória',
    country: 'Ország',
    anyCountry: 'Minden ország',
    includeMultiCountry: 'Több országot lefedő térképekkel együtt',
    photo: 'Ortofotók',
    historicphoto: 'Történelmi légifotók',
    historicmap: 'Történelmi térképek',
    map: 'Térképek',
    elevation: 'Domborzat',
    other: 'Egyéb',
    coversView: 'Lefedi ezt a nézetet',
  },
  preview: 'Előnézet a térképen',
  installMap: 'Telepítés',
  uninstallMap: 'Eltávolítás',
  suggestMap: (
    <>
      Tud olyan térképről, amely nálunk hiányzik? Írjon nekünk a(z){' '}
      <a href="mailto:freemap@freemap.sk">freemap@freemap.sk</a> címre.
    </>
  ),
  modifyCustomMapTitle: (name) => (
    <>
      Egyéni térkép módosítása <i>{name}</i>
    </>
  ),
  modifyPresetTitle: (name) => (
    <>
      Térkép-előbeállítás módosítása <i>{name}</i>
    </>
  ),
  resetConfirm:
    'Visszaállítja az összes térkép eszköztár-, menü- és billentyűparancs-beállítását, valamint a beállításait (átlátszóság, rétegek, árnyékolás…) az alapértékekre? A telepített térképek telepítve maradnak.',
  downloadOffline: 'Letöltés offline használatra',
  keepOnMap: 'Maradjon a térképen',
  backToLibrary: 'Vissza a térképtárba',
  overlayOpacity: 'Átlátszóság',
  shownOnMap: 'Megjelenítés a térképen',
  showInMenu: 'Megjelenítés a menüben',
  showInToolbar: 'Megjelenítés az eszköztáron',
  keyboardShortcut: 'Gyorsbillentyű',
  saveSuccess: 'A beállítások el lettek mentve.',
  wmsLayers: {
    search: 'Rétegek keresése',
    selectAll: 'Összes kijelölése',
    deselectAll: 'Kijelölés megszüntetése',
  },
  savingError: ({ err }) =>
    addError(getMessages()!, 'Hiba történt a beállítások mentésénél', err),
  customMapSaved: 'Az egyéni térkép mentve.',
  preset: 'Térkép-előbeállítás',
  presetSaved: 'A térkép-előbeállítás mentve.',
  newPreset: 'Új térkép-előbeállítás',
  saveAsPreset: 'Mentés előbeállításként',
  saveLayersAsPreset: 'Rétegek mentése előbeállításként',
  saveLayersAsPresetHint:
    'Új előbeállítás a térképen lévő térképek másolataiból, az előbeállításokat szétszedve.',
  leftOutOfPreset: (layers) =>
    `Egy előbeállítás csak térképeket tartalmaz, így ezek kimaradnak: ${layers}.`,
  deleteAlsoNamed: (names) => `Az erre épülő térképek is törlődnek: ${names}.`,
  duplicatePreset: 'Másolat',
  saveAsMap: 'Mentés térképként',
  namedMapHint:
    'Az árnyékolását, WMS-rétegeit vagy színét a Térképrétegek panelen lehet beállítani, és a változás mindenhol érvényes, ahol a térképet használja.',
  newNamedMap: 'Új elnevezett térkép',
  unappliedShading:
    'Az árnyékolás változásai még nincsenek alkalmazva: kattintson a térkép nevére, majd az Alkalmaz gombra.',
  openPreset: 'Megjelenítés a térképen',
  addMap: 'Térkép hozzáadása',
  presetEmpty: 'Nincsenek rétegek.',
  filterItems: 'Szűrés',
  sorts: {
    order: 'Sorrend a térképen',
    name: 'Név szerint',
    longest: 'Leghosszabbak elöl',
    largest: 'Legnagyobbak elöl',
  },
  nothingInView: 'A térkép ezen részén nincs találat.',
  presetHint:
    'A rétegeit a térképen lehet szerkeszteni: nyissa meg az előbeállítást a Térképrétegek panelen. Minden változás azonnal mentődik.',
  baseMaps: 'Alaptérképek',
  overlays: 'Fedőrétegek',
  customMapNoCors: (
    <>
      Ez a szerver nem engedi, hogy más webhelyek megrajzolják a képeit (nem
      küld CORS-fejléceket), ezért a térkép nem jelenik meg. Ha a térkép
      nyilvános, írjon nekünk a{' '}
      <a href="mailto:freemap@freemap.sk">freemap@freemap.sk</a> címre, és
      felvesszük a térképtárba, amely meg tudja jeleníteni. Az is lehet, hogy a
      szerver elutasítja a kérést: ellenőrizze az URL-t és a benne lévő
      esetleges kulcsot.
    </>
  ),
  customMapStatus: (status) =>
    `A szerver egy mintaképre hibával válaszolt (${status}). Ellenőrizze az URL-t, illetve hogy a szerver nem kér-e kulcsot vagy bejelentkezést.`,
  customMapUnreachable:
    'A szerver nem válaszolt egy mintaképre. Ellenőrizze az URL-t, vagy próbálja újra később.',
  customMapNotFound:
    'A szervernek nincsenek képei e nézet mintahelyein (404). Ellenőrizze az URL-t; az is lehet, hogy a térkép nem fedi le ezt a területet.',
};

export default hu;
