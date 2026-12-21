import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { MapToDocumentExportMessages } from './MapToDocumentExportMessages.js';

const sl: DeepPartialWithRequiredObjects<MapToDocumentExportMessages> = {
  exportError: ({ err }) =>
    addError(getMessages()!, 'Napaka pri izvozu zemljevida', err),
  cancelExportTitle: 'Prekliči izvoz',
  labelTitle: 'Oznake',
  cancelExportQuestion: 'Ali res želite preklicati potekajoči izvoz?',
  discardExportTitle: 'Zavrzi izvoz',
  discardExportQuestion:
    'Izvožen zemljevid še ni bil shranjen. Ali ga želite zavreči?',
  area: 'Izvozi območje',
  format: 'Format',
  layersTitle: 'Sloji zemljevida Outdoor',
  mapDataTitle: 'Podatki zemljevida',
  mapTitle: 'Zemljevid',
  layers: {
    contours: 'Plastnice',
    shading: 'Senčen relief',
    hikingTrails: 'Pohodniške poti',
    bicycleTrails: 'Kolesarske poti',
    skiTrails: 'Smučarske proge',
    horseTrails: 'Konjeniške poti',
    sacScale: 'Zahtevnost poti',
    mtbScale: 'Zahtevnost MTB poti',
    smoothness: 'Stanje cestišča',
    waymarking: 'Smerokazi',
  },
  background: 'Ozadje',
  noBackground: 'Brez',
  noBackgroundHint: 'Kjer ni nobenega sloja, je izvoz prosojen.',
  groundCover: 'Pokrovnost tal zemljevida Outdoor',
  baseMap: 'Poti, objekti in oznake',
  buildings: 'Stavbe',
  lossless: 'Brez izgub',
  lossy: 'Z izgubami',
  quality: 'Kakovost',
  sizeTitle: 'Velikost in podrobnost',
  zoom: 'Stopnja povečave',
  printScale: 'Merilo',
  mapScale: 'Ločljivost zemljevida',
  printSize: 'Velikost natisa',
  imageSize: 'Velikost slike',
  lock: 'Zakleni',
  unlock: 'Odkleni',
  scaleFollowsZoom: 'Nezaklenjeno merilo sledi povečavi.',
  symbolSize: ({ percent }) => (
    <>
      Besedila in znaki se natisnejo v <b>{percent} %</b> običajne velikosti
    </>
  ),
  backgroundTiles: ({ zoom, stretch, larger }) => (
    <>
      Raster ozadja: raven povečave <b>{zoom}</b>,{' '}
      {stretch === null ? (
        <b>1:1</b>
      ) : (
        <>
          {larger ? 'povečan' : 'pomanjšan'} <b>{stretch}×</b>
        </>
      )}
    </>
  ),
  pixelPerfect: 'Preslikaj raster ozadja 1:1',
  pixelPerfectHint:
    'Prilagodi DPI ali merilo, da se vsaka slikovna pika rastra ozadja natanko preslika na slikovno piko izvožene slike.',
  pixelPerfectLocked: 'Odklenite merilo ali DPI.',
  tooLarge: ({ zoom }) =>
    zoom === null
      ? 'Območje je za izvoz preveliko. Izvozite manjše območje.'
      : `Območje je za to stopnjo povečave preveliko. Zmanjšajte povečavo na ${zoom} ali izvozite manjše območje.`,
  customLayerOrder: 'Postavitev podatkov zemljevida',
  orders: {
    natural: 'Naravno',
    topmost: 'Na vrhu',
  },
  decorations: 'Okraski zemljevida',
  scaleBar: 'Merilo',
  northArrow: 'Smerna puščica',
  attribution: 'Navedba vira',
  logo: 'Logotip',
  legend: 'Legenda',
  legendWidens:
    'Legenda je ob zemljevidu, zato bo dokument širši od izbranega papirja.',
  webpTooLarge:
    'WebP dovoli največ 16383 px na stranico, kar lahko ta izvoz preseže. Izberite PNG ali nižji DPI.',
  northArrowLetter: 'S',
  glow: 'Sij',
  ready: 'Zemljevid je pripravljen',
  readyCredits: 'Pri objavi ali deljenju zemljevida navedite te vire:',
  readyCreditsNone: 'Izrisovalnik ni sporočil, katere vire je uporabil.',
  readyUnknownSources: 'Viri, ki jih ni bilo mogoče poimenovati:',
  copyCredits: 'Kopiraj vire',
  openInNewTab: 'Odpri v novem zavihku',
  savedCredits: ({ credits }) =>
    `Zemljevid je shranjen. Pri objavi ali deljenju navedite: ${credits}`,
};

export default sl;
