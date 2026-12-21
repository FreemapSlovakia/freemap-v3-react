import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { MapToDocumentExportMessages } from './MapToDocumentExportMessages.js';

const pl: DeepPartialWithRequiredObjects<MapToDocumentExportMessages> = {
  exportError: ({ err }) => addError(getMessages()!, 'Błąd eksportu mapy', err),
  cancelExportTitle: 'Anuluj eksport',
  labelTitle: 'Etykiety',
  cancelExportQuestion: 'Czy na pewno anulować trwający eksport?',
  discardExportTitle: 'Odrzuć eksport',
  discardExportQuestion:
    'Wyeksportowana mapa nie została jeszcze zapisana. Odrzucić ją?',
  area: 'Obszar eksportu',
  format: 'Format',
  layersTitle: 'Warstwy z mapy outdoorowej',
  mapDataTitle: 'Dane mapy',
  mapTitle: 'Mapa',
  layers: {
    contours: 'Poziomice',
    shading: 'Cieniowanie rzeźby terenu',
    hikingTrails: 'Szlaki piesze',
    bicycleTrails: 'Trasy rowerowe',
    skiTrails: 'Trasy narciarskie',
    horseTrails: 'Szlaki konne',
    sacScale: 'Trudność szlaków',
    mtbScale: 'Trudność tras MTB',
    smoothness: 'Stan nawierzchni dróg',
    waymarking: 'Drogowskazy',
  },
  background: 'Tło',
  noBackground: 'Brak',
  noBackgroundHint:
    'Tam, gdzie nie ma żadnej warstwy, eksport będzie przezroczysty.',
  groundCover: 'Pokrycie terenu mapy outdoorowej',
  baseMap: 'Drogi, obiekty i etykiety',
  buildings: 'Budynki',
  lossless: 'Bezstratna',
  lossy: 'Stratna',
  quality: 'Jakość',
  sizeTitle: 'Rozmiar i szczegółowość',
  zoom: 'Poziom powiększenia',
  printScale: 'Skala',
  mapScale: 'Rozdzielczość mapy',
  printSize: 'Rozmiar wydruku',
  imageSize: 'Rozmiar obrazu',
  lock: 'Zablokuj',
  unlock: 'Odblokuj',
  scaleFollowsZoom: 'Niezablokowana skala podąża za powiększeniem.',
  symbolSize: ({ percent }) => (
    <>
      Teksty i symbole zostaną wydrukowane w <b>{percent} %</b> zwykłego
      rozmiaru
    </>
  ),
  backgroundTiles: ({ zoom, stretch, larger }) => (
    <>
      Raster tła: poziom przybliżenia <b>{zoom}</b>,{' '}
      {stretch === null ? (
        <b>1:1</b>
      ) : (
        <>
          {larger ? 'powiększony' : 'pomniejszony'} <b>{stretch}×</b>
        </>
      )}
    </>
  ),
  pixelPerfect: 'Dopasuj raster tła 1:1',
  pixelPerfectHint:
    'Dostosowuje DPI lub skalę tak, aby każdy piksel rastra tła dokładnie odpowiadał pikselowi eksportowanego obrazu.',
  pixelPerfectLocked: 'Należy odblokować skalę lub DPI.',
  tooLarge: ({ zoom }) =>
    zoom === null
      ? 'Obszar jest za duży do eksportu. Wyeksportuj mniejszy obszar.'
      : `Obszar jest za duży dla tego poziomu powiększenia. Zmniejsz powiększenie do ${zoom} lub wyeksportuj mniejszy obszar.`,
  customLayerOrder: 'Umiejscowienie danych mapy',
  orders: {
    natural: 'Naturalna',
    topmost: 'Na wierzchu',
  },
  decorations: 'Dekoracje mapy',
  scaleBar: 'Podziałka',
  northArrow: 'Strzałka północy',
  attribution: 'Atrybucja',
  logo: 'Logo',
  legend: 'Legenda',
  legendWidens:
    'Legenda jest obok mapy, więc dokument będzie szerszy niż wybrany papier.',
  webpTooLarge:
    'WebP pozwala na najwyżej 16383 px na bok, co ten eksport może przekroczyć. Wybierz PNG lub niższe DPI.',
  northArrowLetter: 'N',
  glow: 'Poświata',
  ready: 'Mapa jest gotowa',
  readyCredits: 'Publikując lub udostępniając mapę, podaj następujące źródła:',
  readyCreditsNone: 'Renderer nie zgłosił, których źródeł użył.',
  readyUnknownSources: 'Źródła, których nie udało się nazwać:',
  copyCredits: 'Kopiuj źródła',
  openInNewTab: 'Otwórz w nowej karcie',
  savedCredits: ({ credits }) =>
    `Mapa zapisana. Publikując ją lub udostępniając, podaj: ${credits}`,
};

export default pl;
