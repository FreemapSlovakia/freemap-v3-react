import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { DrawingMessages } from './DrawingMessages.js';

const pl: DeepPartialWithRequiredObjects<DrawingMessages> = {
  edit: {
    pointKeys:
      'Wpisz {p:nazwa} dla właściwości o nazwie nazwa i {location} dla położenia.',
    lineKeys:
      'Wpisz {p:nazwa} dla właściwości o nazwie nazwa, {length} dla długości ({length_m}, {length_km}, {length_mi}) oraz {azimuth} dla prostej linii z dwóch punktów.',
    polygonKeys:
      'Wpisz {p:nazwa} dla właściwości o nazwie nazwa, {area} dla powierzchni ({area_m2}, {area_a}, {area_ha}, {area_km2}, {area_ac}) i {perimeter} dla obwodu ({perimeter_m}, {perimeter_km}, {perimeter_mi}).',
    optionalKeys:
      'Część w [nawiasach kwadratowych] pojawi się tylko wtedy, gdy wszystko w niej ma wartość: {p:nazwa}[, {p:ele} m] pomija wysokość, gdy jej nie ma.',
    properties: 'Właściwości',
    propertyKey: 'Nazwa',
    propertyValue: 'Wartość',
    removeProperty: 'Usuń właściwość',
    showLabel: 'Pokaż etykietę',
    labelVisibility: {
      always: 'Zawsze',
      hover: 'Po najechaniu',
      selected: 'Po zaznaczeniu',
      'hover-selected': 'Po najechaniu lub zaznaczeniu',
    },
    labelMinZoom: 'Pokaż etykietę zawsze od przybliżenia',
    labelMinZoomNever: 'Nigdy',
    currentZoom: ({ zoom }) => `Bieżące przybliżenie: ${zoom}`,
    different: '<różne>',
    change: 'Zmień',
    keep: 'Zachowaj',
    title: 'Właściwości',
    color: 'Kolor',
    fillColor: 'Kolor wypełnienia',
    label: 'Etykieta',
    width: 'Szerokość',
    hint: 'Enter zaczyna nowy wiersz. Aby usunąć etykietę, pozostaw to pole puste.',
    shape: 'Kształt',
    text: 'Tekst',
    or: 'lub',
    textHint: 'Ikona lub maksymalnie 2 znaki wyświetlane w znaczniku.',
    type: 'Typ geometrii',
    dashArray: 'Styl kreskowania',
    lineCap: 'Zakończenie linii',
    lineCapRound: 'Okrągłe',
    lineCapButt: 'Płaskie',
    lineCapSquare: 'Kwadratowe',
    lineJoin: 'Połączenie linii',
    lineJoinRound: 'Okrągłe',
    lineJoinMiter: 'Ostre',
    lineJoinBevel: 'Ścięte',
    kind: 'Rodzaj',
    kindLine: 'Linia',
    kindTrack: 'Zarejestrowany ślad',
    kindRoute: 'Zaplanowana trasa',
    kindHint:
      'Ślad i trasa otrzymują znaczniki startu i mety; trasa jest eksportowana do GPX jako route, a nie track.',
    style: 'Styl',
    trackDetails: 'Dane śladu',
    routeDetails: 'Dane trasy',
    pointDetails: 'Szczegóły punktu',
    pointType: 'Rodzaj',
    time: 'Czas',
    elevation: 'Wysokość n.p.m.',
    eleInvalid: 'Wpisz liczbę.',
    desc: 'Opis',
    cmt: 'Komentarz',
    activityType: 'Rodzaj aktywności',
    source: 'Źródło',
    sourceHint:
      'Skąd pochodzą dane, na przykład urządzenie, które je zarejestrowało.',
    number: 'Numer',
    numberInvalid: 'Wpisz liczbę całkowitą.',
    detailsFilled: ({ n }) => `wypełnione: ${n}`,
    channels: 'Wartości w punktach',
    addChannel: 'Dodaj wartość',
    removeChannel: 'Usuń z całej linii',
    channelsHint:
      'Dodana wartość jest początkowo pusta we wszystkich punktach; wypełnia się ją punkt po punkcie w Danych punktu.',
    labelProperties: 'Właściwości:',
    propertyTypeText: 'Tekst',
    propertyTypeNumber: 'Liczba',
    propertyTypeMultiline: 'Tekst wielowierszowy',
    propertyKeyMissing: 'Wpisz nazwę.',
    propertyKeyDuplicate: 'Inna właściwość ma już tę nazwę.',
    propertyNumberInvalid: 'Wpisz liczbę.',
    propertyJsonInvalid: 'To nie jest prawidłowy JSON.',
  },
  defProps: {
    menuItem: 'Ustaw domyślny styl',
    title: 'Domyślne ustawienia stylu rysowania',
    applyToAll: 'Zapisz i zastosuj do wszystkich',
  },
  projection: {
    projectPoint: 'Wyznacz nowy punkt',
    azimuth: 'Azymut',
    distance: 'Dystans',
    add: 'Dodaj',
  },
  modify: 'Właściwości',
  snapping: {
    label: 'Przyciąganie',
    hint: ({ ctrl }) => (
      <>
        Punkty, w tym punkty kontrolne linii, wielokątów i tras, są przyciągane
        do tego, co jest na mapie. Przytrzymanie <kbd>{ctrl}</kbd> tymczasowo
        wyłącza przyciąganie lub włącza je, gdy jest wyłączone.
      </>
    ),
  },
  batch: {
    title: 'Zbiorcze ustawienie właściwości',
    dialogTitle: ({ kind, count }) =>
      `Zbiorcze ustawienie właściwości – ${kind} (${count})`,
    all: 'Wszystkie obiekty',
    points: 'Wszystkie punkty',
    lines: 'Wszystkie linie',
    polygons: 'Wszystkie wielokąty',
  },
  continue: 'Kontynuuj',
  split: 'Podziel',
  stopDrawing: 'Zakończ rysowanie',
  reverse: 'Odwróć kierunek',
  cutHole: 'Wytnij otwór',
  cutHoleHint: 'Narysuj otwór wewnątrz tego wielokąta.',
  makeHole: 'Zamień na otwór w otaczającym wielokącie',
  detachHole: 'Odłącz otwór',
};

export default pl;
