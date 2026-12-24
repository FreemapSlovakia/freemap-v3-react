import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { EmbedMessages } from './EmbedMessages.js';

const hu: DeepPartialWithRequiredObjects<EmbedMessages> = {
  code: 'A következő kódot írja be HTML-oldalába:',
  example: 'Az eredmény így fog kinézni:',
  examples: 'További példák beágyazott térképekre',
  dimensions: 'Méretek',
  height: 'Magasság',
  intro:
    'A beágyazott térkép az Ön térképét mutatja úgy, ahogy most van: a nézetét és térképeit, valamint amit hozzáadott, például rajzot, tervezett útvonalat vagy nyomvonalat. Először állítsa be a térképet, majd másolja ki a kódot.',
  pickLocation: 'Kattintson a térképre egy hely kiválasztásához',
  width: 'Szélesség',
  enableFeatures: 'Funkciók engedélyezése',
  enableSearch: 'Keresés',
  enableMapSwitch: 'Térképréteg-kapcsoló',
  enableLocateMe: 'Saját hely megtalálása',
  enableLegend: 'A színezés jelmagyarázata',
  enableLookup: 'Találat panel',
  enableMapViewMenu: '3D- és földgömbmenü',
  content: 'Megjelenítés a térképen',
  switchMaps: 'Térképek a térképréteg-kapcsolóban',
  addMap: 'Térkép hozzáadása',
  layerToolbars: 'Rétegek eszköztárai (láthatóság, radar, fotók, események)',
  toolbarsFull: 'Teljes',
  toolbarsMinimal: 'Csak név',
  toolbarsNone: 'Nincs',
  viewshedFreeTier: ({ extent }) =>
    `A látogatók nincsenek bejelentkezve, ezért számukra a láthatóság ${extent} felbontással készül, mint prémium nélkül.`,
};

export default hu;
