import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { DrawingMessages } from './DrawingMessages.js';

const hu: DeepPartialWithRequiredObjects<DrawingMessages> = {
  modify: 'Tulajdonságok',
  snapping: {
    label: 'Illesztés',
    hint: ({ ctrl }) => (
      <>
        A pontok, beleértve a vonalak, sokszögek és útvonalak vezérlőpontjait
        is, a térképen lévő elemekhez illeszkednek. A <kbd>{ctrl}</kbd> nyomva
        tartása átmenetileg kikapcsolja az illesztést, vagy bekapcsolja, ha ki
        van kapcsolva.
      </>
    ),
  },
  edit: {
    pointKeys:
      'Írjon {p:nev} elemet a nev nevű tulajdonsághoz és {location} elemet a helyzethez.',
    lineKeys:
      'Írjon {p:nev} elemet a nev nevű tulajdonsághoz, {length} elemet a hosszhoz ({length_m}, {length_km}, {length_mi}), és {azimuth} elemet két pontból álló egyenes vonalhoz.',
    polygonKeys:
      'Írjon {p:nev} elemet a nev nevű tulajdonsághoz, {area} elemet a területhez ({area_m2}, {area_a}, {area_ha}, {area_km2}, {area_ac}) és {perimeter} elemet a kerülethez ({perimeter_m}, {perimeter_km}, {perimeter_mi}).',
    optionalKeys:
      'A [szögletes zárójelbe] tett rész csak akkor jelenik meg, ha benne mindennek van értéke: {p:nev}[, {p:ele} m] elhagyja a magasságot, ha hiányzik.',
    properties: 'Tulajdonságok',
    propertyKey: 'Név',
    propertyValue: 'Érték',
    removeProperty: 'Tulajdonság eltávolítása',
    showLabel: 'Felirat megjelenítése',
    labelVisibility: {
      always: 'Mindig',
      hover: 'Rámutatáskor',
      selected: 'Kijelöléskor',
      'hover-selected': 'Rámutatáskor vagy kijelöléskor',
    },
    labelMinZoom: 'Felirat megjelenítése mindig, ettől a nagyítástól',
    labelMinZoomNever: 'Soha',
    currentZoom: ({ zoom }) => `Jelenlegi nagyítás: ${zoom}`,
    different: '<eltérő>',
    change: 'Módosítás',
    keep: 'Megtartás',
    title: 'Tulajdonságok',
    color: 'Szín',
    fillColor: 'Kitöltőszín',
    label: 'Felirat',
    width: 'Szélesség',
    hint: 'Az Enter új sort kezd. A felirat eltávolításához hagyja üresen ezt a mezőt.',
    shape: 'Forma',
    text: 'Szöveg',
    or: 'vagy',
    textHint: 'Ikon vagy legfeljebb 2 karakter jelenik meg a jelölőn belül.',
    type: 'Geometria típusa',
    dashArray: 'Szaggatás stílusa',
    lineCap: 'Vonalvég',
    lineCapRound: 'Kerek',
    lineCapButt: 'Lapos',
    lineCapSquare: 'Négyzetes',
    lineJoin: 'Vonalcsatlakozás',
    lineJoinRound: 'Kerek',
    lineJoinMiter: 'Éles',
    lineJoinBevel: 'Ferde',
    kind: 'Fajta',
    kindLine: 'Vonal',
    kindTrack: 'Rögzített nyomvonal',
    kindRoute: 'Tervezett útvonal',
    kindHint:
      'A nyomvonal és az útvonal kezdő- és végpontjelölőt kap; az útvonal GPX-be route-ként, nem trackként exportálódik.',
    style: 'Stílus',
    trackDetails: 'Nyomvonal adatai',
    routeDetails: 'Útvonal adatai',
    pointDetails: 'Útpont adatai',
    pointType: 'Típus',
    time: 'Idő',
    elevation: 'Tengerszint feletti magasság',
    eleInvalid: 'Adjon meg egy számot.',
    desc: 'Leírás',
    cmt: 'Megjegyzés',
    activityType: 'Tevékenység típusa',
    source: 'Forrás',
    sourceHint: 'Az adatok eredete, például az eszköz, amely rögzítette őket.',
    number: 'Szám',
    numberInvalid: 'Adjon meg egy egész számot.',
    detailsFilled: ({ n }) => `kitöltve: ${n}`,
    channels: 'Pontonkénti értékek',
    addChannel: 'Érték hozzáadása',
    removeChannel: 'Eltávolítás az egész vonalról',
    channelsHint:
      'A hozzáadott érték kezdetben minden pontban üres; pontonként a Pont adatai részben tölthető ki.',
    labelProperties: 'Tulajdonságok:',
    propertyTypeText: 'Szöveg',
    propertyTypeNumber: 'Szám',
    propertyTypeMultiline: 'Többsoros szöveg',
    propertyKeyMissing: 'Adjon meg egy nevet.',
    propertyKeyDuplicate: 'Ezt a nevet már egy másik tulajdonság viseli.',
    propertyNumberInvalid: 'Adjon meg egy számot.',
    propertyJsonInvalid: 'Ez nem érvényes JSON.',
  },
  batch: {
    title: 'Tulajdonságok tömeges beállítása',
    dialogTitle: ({ kind, count }) =>
      `Tulajdonságok tömeges beállítása – ${kind} (${count})`,
    all: 'Minden elem',
    points: 'Minden pont',
    lines: 'Minden vonal',
    polygons: 'Minden sokszög',
  },
  continue: 'Folytatás',
  split: 'Felosztás',
  stopDrawing: 'Rajzolás befejezése',
  reverse: 'Irány megfordítása',
  cutHole: 'Lyuk kivágása',
  cutHoleHint: 'Rajzolja meg a lyukat ezen a sokszögön belül.',
  makeHole: 'Átalakítás a befoglaló sokszög lyukává',
  detachHole: 'Lyuk leválasztása',
  defProps: {
    menuItem: 'Alapértelmezett stílus beállítása',
    title: 'Rajzolási stílus beállításai',
    applyToAll: 'Mentés és alkalmazás mindegyikre',
  },

  projection: {
    projectPoint: 'Új pont vetítése',
    distance: 'Távolság',
    azimuth: 'Azimut',
    add: 'Hozzáadás',
  },
};

export default hu;
