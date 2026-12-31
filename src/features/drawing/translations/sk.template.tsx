import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { DrawingMessages } from './DrawingMessages.js';

const sk: DeepPartialWithRequiredObjects<DrawingMessages> = {
  modify: 'Vlastnosti',
  snapping: {
    label: 'Prichytávať',
    hint: ({ ctrl }) => (
      <>
        Body, vrátane ovládacích bodov čiar, polygónov a trás, sa prichytia k
        tomu, čo je na mape. Podržaním <kbd>{ctrl}</kbd> sa prichytávanie
        dočasne vypne, alebo zapne, ak je vypnuté.
      </>
    ),
  },
  edit: {
    pointKeys:
      'Napíšte {p:nazov} pre vlastnosť s názvom nazov a {location} pre polohu.',
    lineKeys:
      'Napíšte {p:nazov} pre vlastnosť s názvom nazov, {length} pre dĺžku ({length_m}, {length_km}, {length_mi}) a {azimuth} pri priamej čiare z dvoch bodov.',
    polygonKeys:
      'Napíšte {p:nazov} pre vlastnosť s názvom nazov, {area} pre plochu ({area_m2}, {area_a}, {area_ha}, {area_km2}, {area_ac}) a {perimeter} pre obvod ({perimeter_m}, {perimeter_km}, {perimeter_mi}).',
    optionalKeys:
      'Časť v [hranatých zátvorkách] sa vypíše, len keď má všetko v nej hodnotu: {p:nazov}[, {p:ele} m] vynechá výšku, ak chýba.',
    properties: 'Vlastnosti',
    labelProperties: 'Vlastnosti:',
    propertyKey: 'Názov',
    propertyValue: 'Hodnota',
    propertyTypeText: 'Text',
    propertyTypeNumber: 'Číslo',
    propertyTypeMultiline: 'Viacriadkový text',
    propertyKeyMissing: 'Zadajte názov.',
    propertyKeyDuplicate: 'Tento názov má už iná vlastnosť.',
    propertyNumberInvalid: 'Zadajte číslo.',
    propertyJsonInvalid: 'Toto nie je platný JSON.',
    removeProperty: 'Odstrániť vlastnosť',
    showLabel: 'Zobraziť popis',
    labelVisibility: {
      always: 'Vždy',
      hover: 'Pri prejdení myšou',
      selected: 'Keď je vybraný',
      'hover-selected': 'Pri prejdení myšou alebo keď je vybraný',
    },
    labelMinZoom: 'Zobraziť popis vždy od priblíženia',
    labelMinZoomNever: 'Nikdy',
    currentZoom: ({ zoom }) => `Aktuálne priblíženie: ${zoom}`,
    different: '<rôzne>',
    change: 'Zmeniť',
    keep: 'Ponechať',
    title: 'Vlastnosti',
    color: 'Farba',
    fillColor: 'Farba výplne',
    label: 'Popis',
    width: 'Šírka',
    hint: 'Klávesom Enter začnete nový riadok. Ak chcete popis odstrániť, nechajte pole prázdne.',
    shape: 'Tvar',
    text: 'Text',
    or: 'alebo',
    textHint: 'Ikona alebo najviac 2 znaky zobrazené v značke.',
    type: 'Typ geometrie',
    kind: 'Druh',
    kindLine: 'Čiara',
    kindTrack: 'Záznam trasy',
    kindRoute: 'Plánovaná trasa',
    kindHint:
      'Záznam aj plánovaná trasa majú značky štartu a cieľa; plánovaná trasa sa do GPX exportuje ako route, nie track.',
    style: 'Štýl',
    trackDetails: 'Údaje záznamu',
    routeDetails: 'Údaje trasy',
    pointDetails: 'Podrobnosti bodu',
    pointType: 'Druh',
    time: 'Čas',
    elevation: 'Nadmorská výška',
    eleInvalid: 'Zadajte číslo.',
    desc: 'Popis',
    cmt: 'Komentár',
    activityType: 'Druh aktivity',
    source: 'Zdroj',
    sourceHint:
      'Odkiaľ dáta pochádzajú, napríklad zariadenie, ktoré ich zaznamenalo.',
    number: 'Číslo',
    numberInvalid: 'Zadajte celé číslo.',
    detailsFilled: ({ n }) => `vyplnené: ${n}`,
    channels: 'Hodnoty v bodoch',
    addChannel: 'Pridať hodnotu',
    removeChannel: 'Odstrániť z celej čiary',
    channelsHint:
      'Pridaná hodnota je spočiatku vo všetkých bodoch prázdna; vypĺňa sa bod po bode v Údajoch bodu.',
    dashArray: 'Štýl prerušovania',
    lineCap: 'Koniec čiary',
    lineCapRound: 'Okrúhly',
    lineCapButt: 'Rovný',
    lineCapSquare: 'Štvorcový',
    lineJoin: 'Spoj čiar',
    lineJoinRound: 'Okrúhly',
    lineJoinMiter: 'Ostrý',
    lineJoinBevel: 'Skosený',
  },
  batch: {
    title: 'Hromadné nastavenie vlastností',
    dialogTitle: ({ kind, count }) =>
      `Hromadné nastavenie vlastností – ${kind} (${count})`,
    all: 'Všetky prvky',
    points: 'Všetky body',
    lines: 'Všetky čiary',
    polygons: 'Všetky polygóny',
  },
  continue: 'Pokračovať',
  split: 'Rozdeliť',
  stopDrawing: 'Ukončiť kreslenie',
  defProps: {
    menuItem: 'Nastaviť predvolený štýl',
    title: 'Nastavenie štýlu kreslenia',
    applyToAll: 'Uložiť a aplikovať na všetko',
  },
  projection: {
    projectPoint: 'Zamerať nový bod',
    distance: 'Vzdialenosť',
    azimuth: 'Azimut',
    add: 'Pridať',
  },
  reverse: 'Obrátiť smer',
  cutHole: 'Vyrezať dieru',
  cutHoleHint: 'Nakreslite dieru vo vnútri tohto polygónu.',
  makeHole: 'Zmeniť na dieru v obklopujúcom polygóne',
  detachHole: 'Oddeliť dieru',
};

export default sk;
