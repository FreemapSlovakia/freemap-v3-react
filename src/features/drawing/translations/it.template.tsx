import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { DrawingMessages } from './DrawingMessages.js';

const it: DeepPartialWithRequiredObjects<DrawingMessages> = {
  modify: 'Proprietà',
  snapping: {
    label: 'Aggancio',
    hint: ({ ctrl }) => (
      <>
        I punti, compresi i punti di controllo di linee, poligoni e percorsi, si
        agganciano a ciò che è sulla mappa. Tenendo premuto <kbd>{ctrl}</kbd>,
        l’aggancio si disattiva temporaneamente, o si attiva se è disattivato.
      </>
    ),
  },
  edit: {
    pointKeys:
      'Scriva {p:nome} per una proprietà chiamata nome e {location} per la posizione.',
    lineKeys:
      'Scriva {p:nome} per una proprietà chiamata nome, {length} per la lunghezza ({length_m}, {length_km}, {length_mi}) e {azimuth} per una linea dritta di due punti.',
    polygonKeys:
      'Scriva {p:nome} per una proprietà chiamata nome, {area} per l’area ({area_m2}, {area_a}, {area_ha}, {area_km2}, {area_ac}) e {perimeter} per il perimetro ({perimeter_m}, {perimeter_km}, {perimeter_mi}).',
    optionalKeys:
      'Una parte tra [parentesi quadre] viene scritta solo se tutto ciò che contiene ha un valore: {p:nome}[, {p:ele} m] omette la quota quando manca.',
    properties: 'Proprietà',
    propertyKey: 'Nome',
    propertyValue: 'Valore',
    removeProperty: 'Rimuovi proprietà',
    showLabel: 'Mostra etichetta',
    labelVisibility: {
      always: 'Sempre',
      hover: 'Al passaggio del mouse',
      selected: 'Se selezionato',
      'hover-selected': 'Al passaggio del mouse o se selezionato',
    },
    labelMinZoom: 'Mostra etichetta sempre dal livello di zoom',
    labelMinZoomNever: 'Mai',
    currentZoom: ({ zoom }) => `Zoom attuale: ${zoom}`,
    different: '<diversi>',
    change: 'Cambia',
    keep: 'Mantieni',
    title: 'Proprietà',
    color: 'Colore',
    fillColor: 'Colore di riempimento',
    label: 'Etichetta',
    width: 'Larghezza',
    hint: "Invio va a capo. Per rimuovere l'etichetta lasci il campo vuoto.",
    shape: 'Forma',
    text: 'Testo',
    or: 'o',
    textHint: 'Icona o massimo 2 caratteri mostrati nel marcatore.',
    type: 'Tipo di geometria',
    dashArray: 'Stile tratteggio',
    lineCap: 'Terminazione linea',
    lineCapRound: 'Arrotondata',
    lineCapButt: 'Piatta',
    lineCapSquare: 'Quadrata',
    lineJoin: 'Giunzione linea',
    lineJoinRound: 'Arrotondata',
    lineJoinMiter: 'A punta',
    lineJoinBevel: 'Smussata',
    kind: 'Tipo',
    kindLine: 'Linea',
    kindTrack: 'Traccia registrata',
    kindRoute: 'Percorso pianificato',
    kindHint:
      'Una traccia o un percorso riceve i marcatori di partenza e di arrivo; un percorso viene esportato in GPX come route anziché come track.',
    style: 'Stile',
    trackDetails: 'Dati della traccia',
    routeDetails: 'Dati del percorso',
    pointDetails: 'Dettagli del punto',
    pointType: 'Tipo',
    time: 'Ora',
    elevation: 'Quota',
    eleInvalid: 'Inserisca un numero.',
    desc: 'Descrizione',
    cmt: 'Commento',
    activityType: 'Tipo di attività',
    source: 'Origine',
    sourceHint:
      'Da dove provengono i dati, ad esempio il dispositivo che li ha registrati.',
    number: 'Numero',
    numberInvalid: 'Inserisca un numero intero.',
    detailsFilled: ({ n }) => `compilati: ${n}`,
    channels: 'Valori per punto',
    addChannel: 'Aggiungi valore',
    removeChannel: "Rimuovi dall'intera linea",
    channelsHint:
      'Un valore aggiunto è inizialmente vuoto in ogni punto; si compila punto per punto in Dati del punto.',
    labelProperties: 'Proprietà:',
    propertyTypeText: 'Testo',
    propertyTypeNumber: 'Numero',
    propertyTypeMultiline: 'Testo su più righe',
    propertyKeyMissing: 'Inserisca un nome.',
    propertyKeyDuplicate: "Questo nome è già usato da un'altra proprietà.",
    propertyNumberInvalid: 'Inserisca un numero.',
    propertyJsonInvalid: 'Questo non è un JSON valido.',
  },
  batch: {
    title: 'Proprietà in blocco',
    dialogTitle: ({ kind, count }) =>
      `Proprietà in blocco – ${kind} (${count})`,
    all: 'Tutti gli elementi',
    points: 'Tutti i punti',
    lines: 'Tutte le linee',
    polygons: 'Tutti i poligoni',
  },
  continue: 'Continua',
  split: 'Separa',
  stopDrawing: 'Ferma il disegno',
  reverse: 'Inverti direzione',
  cutHole: 'Ritaglia un buco',
  cutHoleHint: 'Disegni il buco all’interno di questo poligono.',
  makeHole: 'Trasforma in un buco del poligono che lo racchiude',
  detachHole: 'Stacca il buco',
  defProps: {
    menuItem: 'Imposta stile predefinito',
    title: 'Impostazioni dello stile di disegno',
    applyToAll: 'Salva e applica a tutti',
  },

  projection: {
    projectPoint: 'Proietta un nuovo punto',
    distance: 'Distanza',
    azimuth: 'Azimut',
    add: 'Aggiungi',
  },
};

export default it;
