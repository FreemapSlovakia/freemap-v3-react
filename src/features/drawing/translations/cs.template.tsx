import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { DrawingMessages } from './DrawingMessages.js';

const cs: DeepPartialWithRequiredObjects<DrawingMessages> = {
  modify: 'Vlastnosti',
  snapping: {
    label: 'Přichytávat',
    hint: ({ ctrl }) => (
      <>
        Body, včetně řídicích bodů čar, polygonů a tras, se přichytí k tomu, co
        je na mapě. Podržením <kbd>{ctrl}</kbd> se přichytávání dočasně vypne,
        nebo zapne, je-li vypnuté.
      </>
    ),
  },
  edit: {
    pointKeys:
      'Napište {p:nazev} pro vlastnost s názvem nazev a {location} pro polohu.',
    lineKeys:
      'Napište {p:nazev} pro vlastnost s názvem nazev, {length} pro délku ({length_m}, {length_km}, {length_mi}) a {azimuth} u přímé čáry ze dvou bodů.',
    polygonKeys:
      'Napište {p:nazev} pro vlastnost s názvem nazev, {area} pro plochu ({area_m2}, {area_a}, {area_ha}, {area_km2}, {area_ac}) a {perimeter} pro obvod ({perimeter_m}, {perimeter_km}, {perimeter_mi}).',
    optionalKeys:
      'Část v [hranatých závorkách] se vypíše, jen když má všechno v ní hodnotu: {p:nazev}[, {p:ele} m] vynechá výšku, pokud chybí.',
    properties: 'Vlastnosti',
    labelProperties: 'Vlastnosti:',
    propertyKey: 'Název',
    propertyValue: 'Hodnota',
    propertyTypeText: 'Text',
    propertyTypeNumber: 'Číslo',
    propertyTypeMultiline: 'Víceřádkový text',
    propertyKeyMissing: 'Zadejte název.',
    propertyKeyDuplicate: 'Tento název už má jiná vlastnost.',
    propertyNumberInvalid: 'Zadejte číslo.',
    propertyJsonInvalid: 'Toto není platný JSON.',
    removeProperty: 'Odstranit vlastnost',
    showLabel: 'Zobrazit popis',
    labelVisibility: {
      always: 'Vždy',
      hover: 'Při najetí myší',
      selected: 'Když je vybraný',
      'hover-selected': 'Při najetí myší nebo když je vybraný',
    },
    labelMinZoom: 'Zobrazit popis vždy od přiblížení',
    labelMinZoomNever: 'Nikdy',
    currentZoom: ({ zoom }) => `Aktuální přiblížení: ${zoom}`,
    different: '<různé>',
    change: 'Změnit',
    keep: 'Ponechat',
    title: 'Vlastnosti',
    color: 'Barva',
    fillColor: 'Barva výplně',
    label: 'Popis',
    width: 'Šířka',
    hint: 'Klávesou Enter začnete nový řádek. Pokud chcete popis odstranit, nechte pole prázdné.',
    shape: 'Tvar',
    text: 'Text',
    or: 'nebo',
    textHint: 'Ikona nebo nejvýše 2 znaky zobrazené ve značce.',
    type: 'Typ geometrie',
    kind: 'Druh',
    kindLine: 'Čára',
    kindTrack: 'Záznam trasy',
    kindRoute: 'Plánovaná trasa',
    kindHint:
      'Záznam i plánovaná trasa mají značky startu a cíle; plánovaná trasa se do GPX exportuje jako route, ne track.',
    style: 'Styl',
    trackDetails: 'Údaje záznamu',
    routeDetails: 'Údaje trasy',
    pointDetails: 'Podrobnosti bodu',
    pointType: 'Druh',
    time: 'Čas',
    elevation: 'Nadmořská výška',
    eleInvalid: 'Zadejte číslo.',
    desc: 'Popis',
    cmt: 'Komentář',
    activityType: 'Druh aktivity',
    source: 'Zdroj',
    sourceHint:
      'Odkud data pocházejí, například zařízení, které je zaznamenalo.',
    number: 'Číslo',
    numberInvalid: 'Zadejte celé číslo.',
    detailsFilled: ({ n }) => `vyplněno: ${n}`,
    channels: 'Hodnoty v bodech',
    addChannel: 'Přidat hodnotu',
    removeChannel: 'Odstranit z celé čáry',
    channelsHint:
      'Přidaná hodnota je zpočátku ve všech bodech prázdná; vyplňuje se bod po bodu v Údajích bodu.',
    dashArray: 'Styl čárkování',
    lineCap: 'Konec čáry',
    lineCapRound: 'Kulatý',
    lineCapButt: 'Rovný',
    lineCapSquare: 'Čtvercový',
    lineJoin: 'Spoj čar',
    lineJoinRound: 'Kulatý',
    lineJoinMiter: 'Ostrý',
    lineJoinBevel: 'Zkosený',
  },
  batch: {
    title: 'Hromadné nastavení vlastností',
    dialogTitle: ({ kind, count }) =>
      `Hromadné nastavení vlastností – ${kind} (${count})`,
    all: 'Všechny prvky',
    points: 'Všechny body',
    lines: 'Všechny čáry',
    polygons: 'Všechny polygony',
  },
  continue: 'Pokračovat',
  split: 'Rozdělit',
  stopDrawing: 'Ukončit kreslení',
  defProps: {
    menuItem: 'Nastavit výchozí styl',
    title: 'Nastavení stylu kreslení',
    applyToAll: 'Uložit a aplikovat na všechno',
  },
  projection: {
    projectPoint: 'Zaměřit nový bod',
    distance: 'Vzdálenost',
    azimuth: 'Azimut',
    add: 'Přidat',
  },
  reverse: 'Obrátit směr',
  cutHole: 'Vyříznout díru',
  cutHoleHint: 'Nakreslete díru uvnitř tohoto polygonu.',
  makeHole: 'Změnit na díru v obklopujícím polygonu',
  detachHole: 'Oddělit díru',
};

export default cs;
