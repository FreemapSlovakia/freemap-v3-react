import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { DrawingMessages } from './DrawingMessages.js';

const fr: DeepPartialWithRequiredObjects<DrawingMessages> = {
  modify: 'Propriétés',
  snapping: {
    label: 'Accrochage',
    hint: ({ ctrl }) => (
      <>
        Les points, y compris les points de contrôle des lignes, polygones et
        itinéraires, s’accrochent à ce qui se trouve sur la carte. Maintenir{' '}
        <kbd>{ctrl}</kbd> désactive temporairement l’accrochage, ou l’active
        s’il est désactivé.
      </>
    ),
  },
  edit: {
    pointKeys:
      'Écrivez {p:nom} pour une propriété nommée nom et {location} pour la position.',
    lineKeys:
      'Écrivez {p:nom} pour une propriété nommée nom, {length} pour la longueur ({length_m}, {length_km}, {length_mi}) et {azimuth} pour une ligne droite de deux points.',
    polygonKeys:
      'Écrivez {p:nom} pour une propriété nommée nom, {area} pour la surface ({area_m2}, {area_a}, {area_ha}, {area_km2}, {area_ac}) et {perimeter} pour le périmètre ({perimeter_m}, {perimeter_km}, {perimeter_mi}).',
    optionalKeys:
      'Une partie entre [crochets] n’est écrite que si tout ce qu’elle contient a une valeur : {p:nom}[, {p:ele} m] omet l’altitude lorsqu’elle manque.',
    properties: 'Propriétés',
    propertyKey: 'Nom',
    propertyValue: 'Valeur',
    removeProperty: 'Supprimer la propriété',
    showLabel: "Afficher l'étiquette",
    labelVisibility: {
      always: 'Toujours',
      hover: 'Au survol',
      selected: 'Si sélectionné',
      'hover-selected': 'Au survol ou si sélectionné',
    },
    labelMinZoom: "Toujours afficher l'étiquette à partir du zoom",
    labelMinZoomNever: 'Jamais',
    currentZoom: ({ zoom }) => `Zoom actuel : ${zoom}`,
    different: '<différent>',
    change: 'Modifier',
    keep: 'Conserver',
    title: 'Propriétés',
    color: 'Couleur',
    fillColor: 'Couleur de remplissage',
    label: 'Étiquette',
    width: 'Largeur',
    hint: 'Entrée passe à la ligne. Pour supprimer l’étiquette, laissez ce champ vide.',
    shape: 'Forme',
    text: 'Texte',
    or: 'ou',
    textHint: 'Icône ou 2 caractères au maximum affichés dans le marqueur.',
    type: 'Type de géométrie',
    dashArray: 'Style de pointillés',
    lineCap: 'Extrémité de ligne',
    lineCapRound: 'Arrondie',
    lineCapButt: 'Plate',
    lineCapSquare: 'Carrée',
    lineJoin: 'Jointure de lignes',
    lineJoinRound: 'Arrondie',
    lineJoinMiter: 'En pointe',
    lineJoinBevel: 'Biseautée',
    kind: 'Type de ligne',
    kindLine: 'Ligne',
    kindTrack: 'Trace enregistrée',
    kindRoute: 'Itinéraire planifié',
    kindHint:
      'Une trace ou un itinéraire reçoit des marqueurs de départ et d’arrivée ; un itinéraire est exporté en GPX comme route et non comme track.',
    style: 'Style',
    trackDetails: 'Détails de la trace',
    routeDetails: 'Détails de l’itinéraire',
    pointDetails: 'Détails du point',
    pointType: 'Type',
    time: 'Heure',
    elevation: 'Altitude',
    eleInvalid: 'Saisissez un nombre.',
    desc: 'Description',
    cmt: 'Commentaire',
    activityType: 'Type d’activité',
    source: 'Source',
    sourceHint:
      'Provenance des données, par exemple l’appareil qui les a enregistrées.',
    number: 'Numéro',
    numberInvalid: 'Saisissez un nombre entier.',
    detailsFilled: ({ n }) => `${n} renseigné(s)`,
    channels: 'Valeurs par point',
    addChannel: 'Ajouter une valeur',
    removeChannel: 'Supprimer de toute la ligne',
    channelsHint:
      'Une valeur ajoutée est d’abord vide en chaque point ; elle se renseigne point par point dans Données du point.',
    labelProperties: 'Propriétés :',
    propertyTypeText: 'Texte',
    propertyTypeNumber: 'Nombre',
    propertyTypeMultiline: 'Texte multiligne',
    propertyKeyMissing: 'Saisissez un nom.',
    propertyKeyDuplicate: 'Une autre propriété porte déjà ce nom.',
    propertyNumberInvalid: 'Saisissez un nombre.',
    propertyJsonInvalid: 'Ce n’est pas un JSON valide.',
  },
  batch: {
    title: 'Propriétés en masse',
    dialogTitle: ({ kind, count }) =>
      `Propriétés en masse – ${kind} (${count})`,
    all: 'Tous les éléments',
    points: 'Tous les points',
    lines: 'Toutes les lignes',
    polygons: 'Tous les polygones',
  },
  continue: 'Continuer',
  split: 'Diviser',
  stopDrawing: 'Arrêter le dessin',
  defProps: {
    menuItem: 'Définir le style par défaut',
    title: 'Réglages de style de dessin par défaut',
    applyToAll: 'Enregistrer et appliquer à tout',
  },
  projection: {
    projectPoint: 'Projeter un nouveau point',
    azimuth: 'Azimut',
    distance: 'Distance',
    add: 'Ajouter',
  },
  reverse: 'Inverser le sens',
  cutHole: 'Découper un trou',
  cutHoleHint: 'Dessinez le trou à l’intérieur de ce polygone.',
  makeHole: 'Transformer en trou du polygone englobant',
  detachHole: 'Détacher le trou',
};

export default fr;
