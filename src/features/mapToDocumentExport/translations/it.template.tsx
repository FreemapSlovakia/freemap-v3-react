import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { MapToDocumentExportMessages } from './MapToDocumentExportMessages.js';

const it: DeepPartialWithRequiredObjects<MapToDocumentExportMessages> = {
  exportError: ({ err }) =>
    addError(getMessages()!, 'Error exporting map:', err),
  cancelExportTitle: 'Annulla esportazione',
  labelTitle: 'Etichette',
  cancelExportQuestion: "Vuole davvero annullare l'esportazione in corso?",
  discardExportTitle: 'Scarta l’esportazione',
  discardExportQuestion:
    'La mappa esportata non è ancora stata salvata. Vuole scartarla?',
  area: 'Esporta area',
  format: 'Formato',
  layersTitle: 'Livelli della mappa Outdoor',
  mapDataTitle: 'Dati mappa',
  mapTitle: 'Mappa',
  layers: {
    contours: 'Curve di livello',
    shading: 'Rilievi ombreggiati',
    hikingTrails: 'Percorsi escursionistici',
    bicycleTrails: 'Percorsi ciclistici',
    skiTrails: 'Percorsi sciistici',
    horseTrails: 'Percorsi a cavallo',
    sacScale: 'Difficoltà dei sentieri',
    mtbScale: 'Difficoltà MTB',
    smoothness: 'Stato delle strade',
    waymarking: 'Segnavia e cartelli',
  },
  background: 'Sfondo',
  noBackground: 'Nessuno',
  noBackgroundHint:
    'Dove nessun livello la copre, l’esportazione è trasparente.',
  groundCover: 'Copertura del suolo della mappa Outdoor',
  baseMap: 'Strade, elementi ed etichette',
  buildings: 'Edifici',
  lossless: 'Senza perdita',
  lossy: 'Con perdita',
  quality: 'Qualità',
  sizeTitle: 'Dimensione e dettaglio',
  zoom: 'Livello di zoom',
  printScale: 'Scala',
  mapScale: 'Risoluzione mappa',
  printSize: 'Dimensione di stampa',
  imageSize: "Dimensione dell'immagine",
  lock: 'Blocca',
  unlock: 'Sblocca',
  scaleFollowsZoom: 'Se non bloccata, la scala segue lo zoom.',
  symbolSize: ({ percent }) => (
    <>
      Testi e simboli vengono stampati al <b>{percent} %</b> della dimensione
      normale
    </>
  ),
  backgroundTiles: ({ zoom, stretch, larger }) => (
    <>
      Raster di sfondo: livello di zoom <b>{zoom}</b>,{' '}
      {stretch === null ? (
        <b>1:1</b>
      ) : (
        <>
          {larger ? 'ingrandito' : 'ridotto'} <b>{stretch}×</b>
        </>
      )}
    </>
  ),
  pixelPerfect: 'Allinea il raster di sfondo 1:1',
  pixelPerfectHint:
    'Regola i DPI o la scala perché ogni pixel del raster di sfondo corrisponda esattamente a un pixel dell’immagine esportata.',
  pixelPerfectLocked: 'Sblocchi la scala o i DPI.',
  tooLarge: ({ zoom }) =>
    zoom === null
      ? "L'area è troppo grande da esportare. Esporti un'area più piccola."
      : `L'area è troppo grande per questo livello di zoom. Riduca lo zoom a ${zoom} o esporti un'area più piccola.`,
  customLayerOrder: 'Posizionamento dei dati mappa',
  orders: {
    natural: 'Naturale',
    topmost: 'In primo piano',
  },
  decorations: 'Decorazioni mappa',
  scaleBar: 'Barra della scala',
  northArrow: 'Freccia del nord',
  attribution: 'Attribuzione',
  logo: 'Logo',
  legend: 'Legenda',
  legendWidens:
    'La legenda va accanto alla mappa, quindi il documento risulta più largo della carta scelta.',
  webpTooLarge:
    'WebP consente al massimo 16383 px per lato, che questa esportazione può superare. Scelga PNG o un DPI più basso.',
  northArrowLetter: 'N',
  glow: 'Alone',
  ready: 'La mappa è pronta',
  readyCredits: 'Quando pubblica o condivide la mappa, indichi queste fonti:',
  readyCreditsNone: 'Il renderer non ha indicato quali fonti ha usato.',
  readyUnknownSources: 'Fonti che non è stato possibile identificare:',
  copyCredits: 'Copia le fonti',
  openInNewTab: 'Apri in una nuova scheda',
  savedCredits: ({ credits }) =>
    `Mappa salvata. Quando la pubblica o la condivide, indichi: ${credits}`,
};

export default it;
