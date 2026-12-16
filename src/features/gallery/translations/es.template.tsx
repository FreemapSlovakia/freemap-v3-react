import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { GalleryMessages } from './GalleryMessages.js';

const es: DeepPartialWithRequiredObjects<GalleryMessages> = {
  sendGalleryEmails:
    'Notificar por correo electrónico los comentarios de fotos',
  stats: {
    leaderboard: 'Clasificación',
    country: 'País',
    perUserPerCountry: 'Fotos por autor y país',
    perUser: 'Fotos por autor',
    more: 'Más',
    less: 'Menos',
    user: 'Autor',
    photos: 'Fotos',
    numberOfPhotos: 'Número de fotos',
    timePeriod: 'Periodo',
    allTime: 'Desde siempre',
    last3months: 'Últimos 3 meses',
    last30days: 'Últimos 30 días',
  },
  legend: 'Leyenda',
  recentTags: 'Etiquetas recientes para asignar:',
  filter: 'Filtro',
  showPhotosFrom: 'Ver fotos',
  excludesWikimedia: 'No incluye fotos de Wikimedia',
  showLayer: 'Mostrar la capa',
  upload: 'Subir',
  f: {
    '-createdAt': 'últimas subidas primero',
    '-takenAt': 'más recientes primero',
    '-rating': 'mejor valoradas primero',
    '-lastCommentedAt': 'último comentario primero',
  },
  colorizeBy: 'Colorear según',
  noColorize: 'Ninguno',
  showDirection: 'Mostrar la dirección de la toma',
  showThumbnails: 'Mostrar miniaturas al acercar el mapa',
  c: {
    mine: 'Distinguir las mías',
    userId: 'Autor',
    rating: 'Valoración',
    takenAt: 'Fecha de captura',
    createdAt: 'Fecha de subida',
    season: 'Estación del año',
    premium: 'Premium',
    license: 'Licencia',
  },
  legendCategory: {
    mine: 'Mías',
    notMine: 'Otras',
    premium: 'Premium',
    free: 'Gratuitas',
  },
  viewer: {
    title: 'Foto',
    imageUnavailable: 'Imagen no disponible',
    comments: 'Comentarios',
    yourRating: 'Su valoración:',
    showOnTheMap: 'Mostrar en el mapa',
    uploadedBy: 'Subida por',
    uploadedOn: (createdAt) => <>Subida el {createdAt}</>,
    capturedOn: 'Tomada el',
    views: 'Visualizaciones:',
    viewsSince: (date) => `Visualizaciones desde ${date}`,
    deletePrompt: (title) =>
      title ? (
        <>
          ¿Realmente desea eliminar la foto <i>{title}</i>?
        </>
      ) : (
        <>¿Realmente desea eliminar esta foto?</>
      ),
    deleteTitle: 'Eliminación de foto',
    modify: 'Modificar',
    premiumOnly:
      'Su autor ha puesto esta foto a disposición solo de los usuarios con acceso premium.',
    premiumPhoto: 'Esta foto es contenido premium.',
    commentsNotMailed:
      'No recibirá correos electrónicos sobre nuevos comentarios aquí: su cuenta no tiene una dirección de correo electrónico confirmada.',
    commentsNotMailedNoEmail:
      'No recibirá correos electrónicos sobre nuevos comentarios aquí: su cuenta no tiene dirección de correo electrónico.',
    commentsNotMailedLink: 'Indíquela en su cuenta',
    commentsNotMailedConfirmLink: 'Confírmela en su cuenta',
    wikimediaCommentNotNotified:
      'Esta foto procede de Wikimedia Commons. Su autor no recibirá ninguna notificación de su comentario: solo notificamos a los autores de fotos subidas a Freemap.',
  },
  editForm: {
    name: 'Nombre',
    description: 'Descripción',
    takenAt: {
      datetime: 'Fecha y hora de captura',
      date: 'Fecha de captura',
      time: 'Hora de captura',
    },
    location: 'Ubicación',
    azimuth: 'Acimut',
    tags: 'Etiquetas',
    setLocation: 'Establecer la ubicación',
    rotateLeft: 'Girar a la izquierda',
    rotateRight: 'Girar a la derecha',
  },
  uploadModal: {
    title: 'Subir fotos',
    uploading: (n) => `Subiendo (${n})`,
    upload: 'Subir',
    hint: {
      drop: 'Suelte aquí sus fotos o haga clic aquí para seleccionarlas.',
      tap: 'Toque aquí para añadir fotos.',
    },
    rules: `
      <ul>
        <li>No suba fotos demasiado pequeñas (miniaturas). Las dimensiones máximas no están limitadas. El tamaño máximo de archivo es de 10 MB; los archivos más grandes se rechazarán.</li>
        <li>Suba solo fotos de paisajes o fotos documentales. Los retratos y las fotos macro no son deseables y se eliminarán sin previo aviso.</li>
        <li>Suba únicamente sus propias fotos.</li>
        <li>Se eliminarán los títulos o comentarios que no guarden relación directa con el contenido de las fotos subidas o que contravengan los principios de convivencia civilizada generalmente aceptados. Quienes infrinjan esta norma recibirán una advertencia y, en caso de infracciones reiteradas, su cuenta en la aplicación podrá ser cancelada.</li>
        <li>Al subir las fotos, acepta que se distribuyan según las condiciones de la licencia que elija para cada una de ellas (CC BY-SA 4.0 de forma predeterminada).</li>
        <li>El operador (Freemap.sk) declina toda responsabilidad y no responde de daños directos o indirectos derivados de la publicación de una foto en la galería. La persona que ha subido la foto al servidor es plenamente responsable de ella.</li>
        <li>El operador se reserva el derecho de modificar la descripción, el nombre, la posición y las etiquetas de una foto, o de eliminarla si su contenido es inapropiado (infringe estas normas).</li>
        <li>El operador se reserva el derecho de eliminar la cuenta si el usuario infringe repetidamente las normas de la galería publicando contenido inapropiado.</li>
      </ul>
    `,
    success: 'Las fotos se han subido correctamente.',
    showPreview:
      'Mostrar automáticamente las vistas previas (consume más CPU y memoria)',
    loadPreview: 'Cargar vista previa',
    premium: 'Poner a disposición solo de los usuarios con acceso premium',
    notAdded:
      'No se han podido añadir todos los archivos: se omiten las carpetas, los formatos no compatibles y los archivos ilegibles.',
    duplicate: {
      own: (link) => <>Ya ha subido {link('esta foto')}</>,
      others: (link, user) => (
        <>
          {user} ya ha subido {link('esta foto')}
        </>
      ),
      allow: 'Subir de todos modos',
      summary: (n) => `Fotos que ya están en Freemap y no se han subido: ${n}`,
      removeAll: 'Quitarlas todas',
    },
  },
  license: {
    label: 'Licencia',
    chooseForAll: 'Establecer la licencia de todas mis fotos',
    changeNote:
      'El cambio de licencia solo se aplica al uso futuro; las copias obtenidas antes conservan la licencia con la que se concedieron.',
    since: 'Desde',
    names: {
      'CC0-1.0': 'CC0 1.0 (dominio público)',
      'CC-BY-4.0': 'CC BY 4.0',
      'CC-BY-SA-4.0': 'CC BY-SA 4.0',
      'CC-BY-NC-4.0': 'CC BY-NC 4.0',
      'CC-BY-NC-SA-4.0': 'CC BY-NC-SA 4.0',
    },
    descriptions: {
      'CC0-1.0':
        'Renuncia a todos los derechos y pone la foto en el dominio público: cualquiera puede usarla para cualquier fin sin citar la autoría.',
      'CC-BY-4.0':
        'Otros pueden compartir y adaptar la foto, también con fines comerciales, siempre que citen la autoría.',
      'CC-BY-SA-4.0':
        'Otros pueden compartir y adaptar la foto, también con fines comerciales, siempre que citen la autoría y compartan su obra bajo la misma licencia.',
      'CC-BY-NC-4.0':
        'Otros pueden compartir y adaptar la foto con fines no comerciales, siempre que citen la autoría.',
      'CC-BY-NC-SA-4.0':
        'Otros pueden compartir y adaptar la foto con fines no comerciales, siempre que citen la autoría y compartan su obra bajo la misma licencia.',
    },
  },
  locationPicking: {
    title: 'Seleccione la ubicación de la foto',
  },
  deletingError: ({ err }) =>
    addError(getMessages()!, 'Error al eliminar la foto', err),
  tagsFetchingError: ({ err }) =>
    addError(getMessages()!, 'Error al obtener las etiquetas', err),
  pictureFetchingError: ({ err }) =>
    addError(getMessages()!, 'Error al obtener la foto', err),
  picturesFetchingError: ({ err }) =>
    addError(getMessages()!, 'Error al obtener las fotos', err),
  savingError: ({ err }) =>
    addError(getMessages()!, 'Error al guardar la foto', err),
  commentAddingError: ({ err }) =>
    addError(getMessages()!, 'Error al añadir el comentario', err),
  ratingError: ({ err }) =>
    addError(getMessages()!, 'Error al valorar la foto', err),
  missingPositionError: 'Falta la ubicación.',
  invalidPositionError: 'Formato de coordenadas de ubicación no válido.',
  invalidTakenAt: 'Fecha y hora de captura no válidas.',
  filterModal: {
    title: 'Filtrado de fotos',
    tag: 'Etiqueta',
    createdAt: 'Fecha de subida',
    takenAt: 'Fecha de captura',
    author: 'Autor',
    rating: 'Valoración',
    noTags: 'sin etiquetas',
    tagSearch: 'Buscar etiquetas',
    tagModeAny: 'Cualquiera de ellas',
    tagModeAll: 'Todas ellas',
    pano: 'Panorama',
    premium: 'Premium',
    source: 'Fuente',
    allSources: 'Todas',
    anyLicense: 'Cualquiera',
  },
  noPicturesFound: 'No se han encontrado fotos en este lugar.',
  linkToWww: 'foto en www.freemap.sk',
  linkToImage: 'archivo de imagen de la foto',
  linkToCommons: 'foto en Wikimedia Commons',
  allMyPhotos: {
    title: 'Cambio de acceso',
    premium: 'Incluir todas mis fotos en el contenido premium',
    free: 'Hacer todas mis fotos accesibles para todos',
    confirmPremium:
      '¿Incluir todas sus fotos en el contenido premium? Solo los usuarios con acceso premium podrán verlas.',
    confirmFree: '¿Hacer todas sus fotos accesibles para todos?',
    confirmLicense: (license) =>
      `¿Establecer la licencia de todas sus fotos en ${license}? Las fotos que ya usan otra licencia pasarán a tener la nueva a partir de ahora.`,
  },
};

export default es;
