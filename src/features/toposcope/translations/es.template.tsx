import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { ToposcopeMessages } from './ToposcopeMessages.js';

const es: DeepPartialWithRequiredObjects<ToposcopeMessages> = {
  pickCenterHint: 'Coloque el centro del dial con el botón ◎ de abajo.',
  addCenter: 'Colocar el centro',
  moveCenter: 'Mover el centro',
  centerAtMyPosition: 'Centrar en mi posición',
  pickCenterPrompt: 'Haga clic en el mapa donde se encuentra el toposcopio',
  addPointsHint:
    'Añada puntos de dibujo; cada uno se convierte en un radio del dial. El centro también es un punto dibujado: etiquételo y muévalo en la herramienta de dibujo.',
  downloadAsSvg: 'Descargar como SVG',
  osmAttribution: '© colaboradores de OpenStreetMap',
  credit: ({ site }) => `Toposcopio de ${site}`,
  settings: {
    title: 'Toposcopio',
    inscriptions: 'Inscripciones',
    innerCircleRadius: 'Radio del círculo interior',
    outerCircleRadius: 'Radio del círculo exterior',
    scale: 'Escala',
    scaleHint:
      'Tamaño del texto con respecto al dial. Al cambiar el tamaño del panel, todo el dibujo se escala a la vez.',
    preventUpturnedText: 'Evitar el texto boca abajo',
    line1: 'Primera línea',
    line2: 'Segunda línea',
    lineHint:
      'Disponibles: {label}, {elevation}, {elevation_ft}, {distance}, {distance_mi}, {azimuth}, {location} y {p:nombre} para cualquier propiedad del punto. Una parte entre [corchetes] solo se escribe cuando todo lo que contiene tiene un valor, como en [{elevation} · ]{distance}.',
    placeholders:
      'Una inscripción puede incluir {attribution} para el crédito del mapa y {credit} para el de este portal.',
  },
};

export default es;
