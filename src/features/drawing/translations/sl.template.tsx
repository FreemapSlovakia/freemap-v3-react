import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { DrawingMessages } from './DrawingMessages.js';

const sl: DeepPartialWithRequiredObjects<DrawingMessages> = {
  modify: 'Lastnosti',
  snapping: {
    label: 'Pripenjanje',
    hint: ({ ctrl }) => (
      <>
        Točke, vključno s kontrolnimi točkami črt, mnogokotnikov in poti, se
        pripnejo na to, kar je na zemljevidu. Držanje tipke <kbd>{ctrl}</kbd>{' '}
        pripenjanje začasno izklopi ali pa vklopi, če je izklopljeno.
      </>
    ),
  },
  edit: {
    pointKeys:
      'Napišite {p:ime} za lastnost z imenom ime in {location} za položaj.',
    lineKeys:
      'Napišite {p:ime} za lastnost z imenom ime, {length} za dolžino ({length_m}, {length_km}, {length_mi}) in {azimuth} pri ravni črti iz dveh točk.',
    polygonKeys:
      'Napišite {p:ime} za lastnost z imenom ime, {area} za površino ({area_m2}, {area_a}, {area_ha}, {area_km2}, {area_ac}) in {perimeter} za obseg ({perimeter_m}, {perimeter_km}, {perimeter_mi}).',
    optionalKeys:
      'Del v [oglatih oklepajih] se izpiše le, kadar ima vse v njem vrednost: {p:ime}[, {p:ele} m] izpusti višino, kadar je ni.',
    properties: 'Lastnosti',
    propertyKey: 'Ime',
    propertyValue: 'Vrednost',
    removeProperty: 'Odstrani lastnost',
    showLabel: 'Prikaži oznako',
    labelVisibility: {
      always: 'Vedno',
      hover: 'Ob prehodu miške',
      selected: 'Ko je izbrano',
      'hover-selected': 'Ob prehodu miške ali ko je izbrano',
    },
    labelMinZoom: 'Prikaži oznako vedno od povečave',
    labelMinZoomNever: 'Nikoli',
    currentZoom: ({ zoom }) => `Trenutna povečava: ${zoom}`,
    different: '<različno>',
    change: 'Spremeni',
    keep: 'Ohrani',
    title: 'Lastnosti',
    color: 'Barva',
    fillColor: 'Barva polnila',
    label: 'Oznaka',
    width: 'Širina',
    hint: 'S tipko Enter začnete novo vrstico. Če želite oznako odstraniti, pustite polje prazno.',
    shape: 'Oblika',
    text: 'Besedilo',
    or: 'ali',
    textHint: 'Ikona ali največ 2 znaka, prikazana v oznaki.',
    type: 'Vrsta geometrije',
    dashArray: 'Slog črtkanja',
    lineCap: 'Konec črte',
    lineCapRound: 'Zaobljen',
    lineCapButt: 'Raven',
    lineCapSquare: 'Kvadraten',
    lineJoin: 'Spoj črt',
    lineJoinRound: 'Zaobljen',
    lineJoinMiter: 'Oster',
    lineJoinBevel: 'Prisekan',
    kind: 'Vrsta',
    kindLine: 'Črta',
    kindTrack: 'Posneta sled',
    kindRoute: 'Načrtovana pot',
    kindHint:
      'Posneta sled in načrtovana pot dobita oznaki začetka in cilja; načrtovana pot se v GPX izvozi kot route, ne kot track.',
    style: 'Slog',
    trackDetails: 'Podatki sledi',
    routeDetails: 'Podatki poti',
    pointDetails: 'Podrobnosti točke',
    pointType: 'Vrsta',
    time: 'Čas',
    elevation: 'Nadmorska višina',
    eleInvalid: 'Vnesite število.',
    desc: 'Opis',
    cmt: 'Komentar',
    activityType: 'Vrsta dejavnosti',
    source: 'Vir',
    sourceHint:
      'Od kod podatki izvirajo, na primer naprava, ki jih je posnela.',
    number: 'Številka',
    numberInvalid: 'Vnesite celo število.',
    detailsFilled: ({ n }) => `izpolnjeno: ${n}`,
    channels: 'Vrednosti v točkah',
    addChannel: 'Dodaj vrednost',
    removeChannel: 'Odstrani s cele črte',
    channelsHint:
      'Dodana vrednost je sprva v vseh točkah prazna; izpolni se točko za točko v Podatkih točke.',
    labelProperties: 'Lastnosti:',
    propertyTypeText: 'Besedilo',
    propertyTypeNumber: 'Število',
    propertyTypeMultiline: 'Večvrstično besedilo',
    propertyKeyMissing: 'Vnesite ime.',
    propertyKeyDuplicate: 'To ime že ima druga lastnost.',
    propertyNumberInvalid: 'Vnesite število.',
    propertyJsonInvalid: 'To ni veljaven JSON.',
  },
  batch: {
    title: 'Skupinska nastavitev lastnosti',
    dialogTitle: ({ kind, count }) =>
      `Skupinska nastavitev lastnosti – ${kind} (${count})`,
    all: 'Vsi elementi',
    points: 'Vse točke',
    lines: 'Vse črte',
    polygons: 'Vsi poligoni',
  },
  continue: 'Nadaljuj',
  split: 'Razdeli',
  stopDrawing: 'Ustavi risanje',
  defProps: {
    menuItem: 'Nastavi privzeti slog',
    title: 'Nastavitve privzetega sloga risanja',
    applyToAll: 'Shrani in uporabi za vse',
  },
  projection: {
    projectPoint: 'Projiciraj novo točko',
    azimuth: 'Azimut',
    distance: 'Razdalja',
    add: 'Dodaj',
  },
  reverse: 'Obrni smer',
  cutHole: 'Izreži luknjo',
  cutHoleHint: 'Narišite luknjo znotraj tega poligona.',
  makeHole: 'Spremeni v luknjo v obdajajočem poligonu',
  detachHole: 'Loči luknjo',
};

export default sl;
