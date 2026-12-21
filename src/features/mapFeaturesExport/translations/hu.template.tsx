import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { MapFeaturesExportMessages } from './MapFeaturesExportMessages.js';

const hu: DeepPartialWithRequiredObjects<MapFeaturesExportMessages> = {
  download: 'Letöltés',
  share: 'Megosztás',
  shareAsText:
    'A böngészője csak szöveges fájlokat oszt meg, ezért a fájl „.txt” kiterjesztést kap. A fogadó alkalmazásnak lehet, hogy el kell távolítani.',
  sharedAsDownload:
    'A megosztási ablakot nem sikerült megnyitni, ezért a fájl letöltésre került.',
  exportError: ({ err }) =>
    addError(getMessages()!, 'Hiba a exportálásakor', err),
  whatTitle: 'Térképadatok',
  what: {
    plannedRoute: 'útvonal',
    objects: 'érdekes pontok (POI-k)',
    pictures: 'fényképek (a látható térképterületen)',
    drawingLines: 'nyomvonalak és adatok – vonalak',
    drawingAreas: 'nyomvonalak és adatok – sokszögek',
    drawingPoints: 'nyomvonalak és adatok – pontok',
    tracking: 'élő nyomkövetés',
    search: 'találat',
  },
  onlySelected: 'Csak a kijelölt elem',
  disabledAlert:
    'Csak azok az elemek aktívak, amelyekhez a térképen exportálható tartalom tartozik.',
  licenseAlert:
    'Különféle licencek vonatkozhatnak - például az OpenStreetMap. Kérjük, adja hozzá a hiányzó forrásokat az exportált fájl megosztásakor.',
  exportedToDropbox: 'Fájl elmentve a Dropboxba.',
  exportedToGdrive: 'Fájl elmentve a Google Drive-ra.',
  garmin: {
    exportError: 'Hiba a Garminba való exportálás során.',
    multipleLineStrings: 'A kijelölés egynél több folytonos vonalat tartalmaz.',
    noLineString: 'A kijelölés nem tartalmaz folytonos vonalat.',
    multipleTracks: 'Több nyomvonal nem támogatott. Válasszon egyet.',
    multipleLines: 'Több vonal nem támogatott. Válasszon egyet.',
    courseName: 'Tanfolyam neve',
    description: 'Leírás',
    activityType: 'Tevékenység típusa',
    at: {
      running: 'Futás',
      hiking: 'Túrázás',
      other: 'Egyéb',
      mountain_biking: 'Hegyi kerékpározás',
      trailRunning: 'Terepfutás',
      roadCycling: 'Országúti kerékpározás',
      gravelCycling: 'Murvás kerékpározás',
    },
    revoked: 'A kurzus Garmin-ba való exportálása vissza lett vonva.',
    connectPrompt:
      'Még nincs csatlakoztatva Garmin-fiókja. Szeretné most csatlakoztatni?',
    authPrompt:
      'Még nincs bejelentkezve a Garminba. Szeretne most bejelentkezni?',
  },
  format: 'Formátum',
  target: 'Cél',
  elevation: {
    label: 'Magasság',
    none: 'Megtartás',
    missing: 'Hiányzók pótlása',
    all: 'Összes felülírása',
  },
};

export default hu;
