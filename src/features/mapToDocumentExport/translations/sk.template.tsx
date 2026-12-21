import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { MapToDocumentExportMessages } from './MapToDocumentExportMessages.js';

const sk: DeepPartialWithRequiredObjects<MapToDocumentExportMessages> = {
  exportError: ({ err }) =>
    addError(getMessages()!, 'Chyba exportovania mapy', err),
  cancelExportTitle: 'Zrušiť export',
  labelTitle: 'Popisy',
  cancelExportQuestion: 'Naozaj chcete zrušiť prebiehajúci export?',
  discardExportTitle: 'Zahodiť export',
  discardExportQuestion:
    'Exportovaná mapa ešte nebola uložená. Chcete ju zahodiť?',
  area: 'Exportovať oblasť',
  format: 'Formát',
  layersTitle: 'Vrstvy z Outdoorovej mapy',
  mapDataTitle: 'Mapové dáta',
  mapTitle: 'Mapa',
  layers: {
    contours: 'Vrstevnice',
    shading: 'Tieňovaný reliéf',
    hikingTrails: 'Turistické trasy',
    bicycleTrails: 'Cyklotrasy',
    skiTrails: 'Lyžiarske trasy',
    horseTrails: 'Jazdecké trasy',
    sacScale: 'Náročnosť chodníkov',
    mtbScale: 'Náročnosť MTB trás',
    smoothness: 'Kvalita povrchu ciest',
    waymarking: 'Smerovníky',
  },
  background: 'Pozadie',
  noBackground: 'Žiadne',
  noBackgroundHint: 'Kde nie je žiadna vrstva, bude export priehľadný.',
  groundCover: 'Krajinná pokrývka outdoorovej mapy',
  baseMap: 'Cesty, objekty a popisy',
  buildings: 'Budovy',
  lossless: 'Bezstratová',
  lossy: 'Stratová',
  quality: 'Kvalita',
  sizeTitle: 'Veľkosť a podrobnosť',
  zoom: 'Úroveň priblíženia',
  printScale: 'Mierka',
  mapScale: 'Rozlíšenie mapy',
  printSize: 'Veľkosť výtlačku',
  imageSize: 'Veľkosť obrázka',
  lock: 'Zamknúť',
  unlock: 'Odomknúť',
  scaleFollowsZoom: 'Nezamknutá mierka sa riadi priblížením.',
  symbolSize: ({ percent }) => (
    <>
      Texty a značky sa vytlačia na <b>{percent} %</b> bežnej veľkosti
    </>
  ),
  backgroundTiles: ({ zoom, stretch, larger }) => (
    <>
      Raster pozadia: priblíženie <b>{zoom}</b>,{' '}
      {stretch === null ? (
        <b>1:1</b>
      ) : (
        <>
          {larger ? 'zväčšený' : 'zmenšený'} <b>{stretch}×</b>
        </>
      )}
    </>
  ),
  pixelPerfect: 'Namapovať raster pozadia 1:1',
  pixelPerfectHint:
    'Upraví DPI alebo mierku, aby bol pixel rastra pozadia presne namapovaný na pixel exportovaného obrázka.',
  pixelPerfectLocked: 'Odomknite mierku alebo DPI.',
  tooLarge: ({ zoom }) =>
    zoom === null
      ? 'Oblasť je na export príliš veľká. Exportujte menšiu oblasť.'
      : `Oblasť je pre túto úroveň priblíženia príliš veľká. Znížte priblíženie na ${zoom} alebo exportujte menšiu oblasť.`,
  customLayerOrder: 'Umiestnenie mapových dát',
  orders: {
    natural: 'Prirodzené',
    topmost: 'Na vrchu',
  },
  decorations: 'Dekorácie mapy',
  scaleBar: 'Mierka',
  northArrow: 'Smerová šípka',
  attribution: 'Uvedenie zdroja',
  logo: 'Logo',
  legend: 'Legenda',
  legendWidens:
    'Legenda je vedľa mapy, takže dokument bude širší ako zvolený papier.',
  webpTooLarge:
    'WebP dovoľuje najviac 16383 px na stranu, čo tento export môže prekročiť. Zvoľte PNG alebo nižšie DPI.',
  northArrowLetter: 'S',
  glow: 'Žiara',
  ready: 'Mapa je pripravená',
  readyCredits: 'Pri publikovaní alebo zdieľaní mapy uveďte tieto zdroje:',
  readyCreditsNone: 'Renderer neoznámil, ktoré zdroje použil.',
  readyUnknownSources: 'Zdroje, ktoré sa nepodarilo pomenovať:',
  copyCredits: 'Kopírovať zdroje',
  openInNewTab: 'Otvoriť na novej karte',
  savedCredits: ({ credits }) =>
    `Mapa je uložená. Pri jej publikovaní alebo zdieľaní uveďte: ${credits}`,
};

export default sk;
