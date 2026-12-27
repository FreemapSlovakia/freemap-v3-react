import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { FeedbackMessages } from './FeedbackMessages.js';

const es: DeepPartialWithRequiredObjects<FeedbackMessages> = {
  intro:
    'Informe de un problema en la aplicación o en el mapa o de una mala traducción, o proponga una mejora. El mensaje llegará al equipo de Freemap.',
  kind: 'Categoría del comentario',
  kinds: {
    mapData: 'Problema en los datos del mapa',
    mapAppearance: 'Aspecto del mapa',
    app: 'Problema en la aplicación',
    translation: 'Traducción',
    idea: 'Idea o mejora',
    other: 'Otro',
  },
  osmHint:
    'La mayoría de los datos del mapa proceden de OpenStreetMap. Usted mismo puede corregirlos allí o dejar una nota para los mapeadores locales.',
  osmEdit: 'Editar el mapa en OpenStreetMap',
  osmNote: 'Añadir una nota en OpenStreetMap',
  translationHint:
    'Parte de la traducción se hizo automáticamente. Cite el texto erróneo y proponga uno mejor.',
  description: 'Descripción',
  screenshots: 'Capturas de pantalla',
  screenshotsHint:
    'Hasta 3 imágenes. También se pueden pegar (Ctrl+V) o arrastrar aquí.',
  addScreenshot: 'Añadir una imagen',
  email: 'Correo electrónico para la respuesta',
  noEmailHint:
    'Sin una dirección de correo electrónico no podemos responderle.',
  attached:
    'El mensaje incluye también el enlace a la vista actual del mapa, el navegador, el idioma y el tamaño de la pantalla.',
  send: 'Enviar',
  sent: 'Gracias. El mensaje ha sido enviado.',
  tooMany:
    'Demasiados mensajes desde esta dirección. Vuelva a intentarlo más tarde.',
};

export default es;
