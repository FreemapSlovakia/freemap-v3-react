import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { EmbedMessages } from './EmbedMessages.js';

const sl: DeepPartialWithRequiredObjects<EmbedMessages> = {
  code: 'Na svojo spletno stran vstavite to kodo HTML:',
  example: 'Rezultat bo videti takole:',
  examples: 'Več primerov vdelanih zemljevidov',
  dimensions: 'Velikost',
  height: 'Višina',
  intro:
    'Vdelani zemljevid prikaže vaš zemljevid takšen, kot je zdaj: njegov izsek in zemljevide ter to, kar ste mu dodali, na primer risbo, načrtovano pot ali sled. Najprej pripravite zemljevid, nato kopirajte kodo.',
  pickLocation: 'Kliknite na zemljevid, da izberete kraj',
  width: 'Širina',
  enableFeatures: 'Omogoči funkcije',
  enableSearch: 'Iskanje',
  enableMapSwitch: 'Preklapljanje slojev zemljevida',
  enableLocateMe: 'Poišči me',
  enableLegend: 'Legenda obarvanja',
  enableLookup: 'Plošča zadetka',
  enableMapViewMenu: 'Meni 3D in globusa',
  content: 'Prikaži na zemljevidu',
  switchMaps: 'Zemljevidi v preklapljanju slojev',
  addMap: 'Dodaj zemljevid',
  layerToolbars: 'Orodne vrstice slojev (vidnost, radar, fotografije, dogodki)',
  toolbarsFull: 'Celotne',
  toolbarsMinimal: 'Samo ime',
  toolbarsNone: 'Brez',
  viewshedFreeTier: ({ extent }) =>
    `Obiskovalci niso prijavljeni, zato se jim vidnost izriše v obsegu ${extent}, kot brez premium dostopa.`,
};

export default sl;
