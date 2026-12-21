import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { MapToDocumentExportMessages } from './MapToDocumentExportMessages.js';

const cs: DeepPartialWithRequiredObjects<MapToDocumentExportMessages> = {
  exportError: ({ err }) => addError(getMessages()!, 'Chyba exportu mapy', err),
  cancelExportTitle: 'Zrušit export',
  labelTitle: 'Popisky',
  cancelExportQuestion: 'Opravdu chcete zrušit probíhající export?',
  discardExportTitle: 'Zahodit export',
  discardExportQuestion:
    'Exportovaná mapa ještě nebyla uložena. Chcete ji zahodit?',
  area: 'Exportovat oblast',
  format: 'Formát',
  layersTitle: 'Vrstvy z Outdoorové mapy',
  mapDataTitle: 'Mapová data',
  mapTitle: 'Mapa',
  layers: {
    contours: 'Vrstevnice',
    shading: 'Stínovaný reliéf',
    hikingTrails: 'Turistické trasy',
    bicycleTrails: 'Cyklotrasy',
    skiTrails: 'Lyžařské trasy',
    horseTrails: 'Jezdecké trasy',
    sacScale: 'Náročnost stezek',
    mtbScale: 'Obtížnost MTB tras',
    smoothness: 'Kvalita povrchu cest',
    waymarking: 'Rozcestníky',
  },
  background: 'Pozadí',
  noBackground: 'Žádné',
  noBackgroundHint: 'Kde není žádná vrstva, bude export průhledný.',
  groundCover: 'Krajinný pokryv outdoorové mapy',
  baseMap: 'Cesty, objekty a popisky',
  buildings: 'Budovy',
  lossless: 'Bezztrátová',
  lossy: 'Ztrátová',
  quality: 'Kvalita',
  sizeTitle: 'Velikost a podrobnost',
  zoom: 'Úroveň přiblížení',
  printScale: 'Měřítko',
  mapScale: 'Rozlišení mapy',
  printSize: 'Velikost výtisku',
  imageSize: 'Velikost obrázku',
  lock: 'Zamknout',
  unlock: 'Odemknout',
  scaleFollowsZoom: 'Nezamčené měřítko se řídí přiblížením.',
  symbolSize: ({ percent }) => (
    <>
      Texty a značky se vytisknou na <b>{percent} %</b> běžné velikosti
    </>
  ),
  backgroundTiles: ({ zoom, stretch, larger }) => (
    <>
      Rastr pozadí: přiblížení <b>{zoom}</b>,{' '}
      {stretch === null ? (
        <b>1:1</b>
      ) : (
        <>
          {larger ? 'zvětšený' : 'zmenšený'} <b>{stretch}×</b>
        </>
      )}
    </>
  ),
  pixelPerfect: 'Namapovat rastr pozadí 1:1',
  pixelPerfectHint:
    'Upraví DPI nebo měřítko, aby byl pixel rastru pozadí přesně namapován na pixel exportovaného obrázku.',
  pixelPerfectLocked: 'Odemkněte měřítko nebo DPI.',
  tooLarge: ({ zoom }) =>
    zoom === null
      ? 'Oblast je pro export příliš velká. Exportujte menší oblast.'
      : `Oblast je pro tuto úroveň přiblížení příliš velká. Snižte přiblížení na ${zoom} nebo exportujte menší oblast.`,
  customLayerOrder: 'Umístění mapových dat',
  orders: {
    natural: 'Přirozené',
    topmost: 'Navrchu',
  },
  decorations: 'Dekorace mapy',
  scaleBar: 'Měřítko',
  northArrow: 'Směrová šipka',
  attribution: 'Uvedení zdroje',
  logo: 'Logo',
  legend: 'Legenda',
  legendWidens:
    'Legenda je vedle mapy, takže dokument bude širší než zvolený papír.',
  webpTooLarge:
    'WebP dovoluje nejvýše 16383 px na stranu, což tento export může překročit. Zvolte PNG nebo nižší DPI.',
  northArrowLetter: 'S',
  glow: 'Záře',
  ready: 'Mapa je připravena',
  readyCredits: 'Při publikování nebo sdílení mapy uveďte tyto zdroje:',
  readyCreditsNone: 'Renderer neoznámil, které zdroje použil.',
  readyUnknownSources: 'Zdroje, které se nepodařilo pojmenovat:',
  copyCredits: 'Kopírovat zdroje',
  openInNewTab: 'Otevřít na nové kartě',
  savedCredits: ({ credits }) =>
    `Mapa je uložena. Při jejím publikování nebo sdílení uveďte: ${credits}`,
};

export default cs;
