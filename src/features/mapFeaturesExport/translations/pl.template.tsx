import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { MapFeaturesExportMessages } from './MapFeaturesExportMessages.js';

const pl: DeepPartialWithRequiredObjects<MapFeaturesExportMessages> = {
  whatTitle: 'Dane mapy',
  what: {
    plannedRoute: 'znaleziona trasa',
    objects: 'obiekty (POI)',
    pictures: 'zdjęcia (w widocznym obszarze mapy)',
    drawingLines: 'trasy i dane – linie',
    drawingAreas: 'trasy i dane – poligony',
    drawingPoints: 'trasy i dane – punkty',
    tracking: 'śledzenie na żywo',
    search: 'wynik',
  },
  garmin: {
    exportError: 'Błąd eksportu do Garmina.',
    multipleLineStrings: 'Zaznaczenie zawiera więcej niż jedną ciągłą linię.',
    noLineString: 'Zaznaczenie nie zawiera żadnej ciągłej linii.',
    multipleTracks: 'Wiele śladów nie jest obsługiwanych. Wybierz jeden.',
    multipleLines: 'Wiele linii nie jest obsługiwanych. Wybierz jedną.',
    at: {
      running: 'Bieganie',
      hiking: 'Turystyka piesza',
      other: 'Inne',
      mountain_biking: 'Kolarstwo górskie',
      trailRunning: 'Bieg terenowy',
      roadCycling: 'Kolarstwo szosowe',
      gravelCycling: 'Kolarstwo żwirowe',
    },
    courseName: 'Nazwa trasy',
    description: 'Opis',
    activityType: 'Typ aktywności',
    revoked: 'Eksport trasy do Garmin został anulowany.',
    connectPrompt:
      'Konto Garmin nie jest jeszcze podłączone. Połączyć je teraz?',
    authPrompt: 'Brak zalogowania do Garmin. Zalogować się teraz?',
  },
  download: 'Pobierz',
  share: 'Udostępnij',
  shareAsText:
    'Ta przeglądarka udostępnia tylko pliki tekstowe, dlatego plik otrzyma rozszerzenie „.txt”. Aplikacja docelowa może wymagać jego usunięcia.',
  sharedAsDownload:
    'Nie udało się otworzyć okna udostępniania, więc plik został pobrany.',
  format: 'Format',
  target: 'Cel',
  elevation: {
    label: 'Wysokość',
    none: 'Zachowaj',
    missing: 'Uzupełnij brakujące',
    all: 'Nadpisz wszystkie',
  },
  exportError: ({ err }) => addError(getMessages()!, 'Błąd eksportu', err),
  onlySelected: 'Tylko wybrany element',
  disabledAlert:
    'Tylko opcje, których obiekty są widoczne na mapie, są aktywne.',
  licenseAlert:
    'Do pliku mogą mieć zastosowanie różne licencje – np. OpenStreetMap. Pamiętaj o podaniu wymaganych informacji przy udostępnianiu.',
  exportedToDropbox: 'Plik został zapisany na Dropboxie.',
  exportedToGdrive: 'Plik został zapisany na Dysku Google.',
};

export default pl;
