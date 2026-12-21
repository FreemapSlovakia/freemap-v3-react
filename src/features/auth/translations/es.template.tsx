import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { AuthMessages } from './AuthMessages.js';

const es: DeepPartialWithRequiredObjects<AuthMessages> = {
  account: {
    name: 'Nombre',
    email: 'Correo electrónico',
    description: 'Sobre mí',
    delete: 'Eliminar cuenta',
    deleteWarning:
      '¿Seguro que desea eliminar su cuenta? Se eliminarán todas sus fotos, los comentarios y valoraciones de fotos, sus mapas y los dispositivos seguidos.',
    personalInfo: 'Información personal',
    notifications: 'Notificaciones por correo electrónico',
    notifyGallery: 'Comentarios en fotos',
    notifyEvents: 'Eventos: comentarios, cambios, eliminación y asistencia',
    notificationsHint:
      'En cada evento y cada foto, el botón de la campana activa o desactiva las notificaciones por correo electrónico sobre ellos.',
    authProviders: 'Proveedores de inicio de sesión',
    picture: 'Foto de perfil',
    choosePicture: 'Elegir foto',
    pictureTooLarge:
      'La imagen es demasiado grande. El tamaño máximo es de 5 MB.',
    placesSection: 'Mis lugares',
    noPlaces: 'Todavía no hay lugares',
    placesPremium: 'Con el acceso premium se puede tener más de un lugar.',
    roles: 'Mis roles',
    publicFields: ({ profile }) => (
      <>Mostrar en {profile('mi perfil público')}</>
    ),
    emailUnconfirmed:
      'Esta dirección aún no está confirmada. Hasta que lo esté, Freemap no le envía correos y no se puede usar para iniciar sesión.',
    emailChangeHint:
      'La dirección cambia en cuanto introduzca el código que le enviamos a ella.',
    emailConfirmed: 'Su dirección de correo electrónico ha sido confirmada.',
    mergeConflict:
      'Otra cuenta con esta dirección confirmada está vinculada a una cuenta distinta del mismo proveedor de inicio de sesión, por lo que no se pueden unir.',
    emailMissing:
      'Sin una dirección de correo electrónico, Freemap no puede enviarle ningún correo.',
    emailOnlyLogin:
      'El correo electrónico es la única forma de iniciar sesión en su cuenta, por lo que no se puede eliminar.',
    emailUnconfirmedBar:
      'Su dirección de correo electrónico aún no está confirmada.',
    emailUnconfirmedBarLink: 'Confírmela en su cuenta',
    emailMissingBar:
      'Su cuenta no tiene dirección de correo electrónico, por lo que Freemap no puede enviarle ningún correo.',
    emailMissingBarLink: 'Añádala en su cuenta',
    dontRemind: 'No volver a recordar',
  },
  emailCode: {
    or: 'o con un código por correo electrónico',
    email: 'Dirección de correo electrónico',
    send: 'Enviar código',
    sent: ({ email }) => (
      <>
        Hemos enviado un código de 6 dígitos a <b>{email}</b>. Si no llega,
        revise la carpeta de correo no deseado.
      </>
    ),
    code: 'Código',
    logIn: 'Iniciar sesión',
    confirm: 'Confirmar',
    resend: 'Volver a enviar',
    resendIn: ({ seconds }) => `Volver a enviar (${seconds} s)`,
    otherAddress: 'Usar otra dirección',
    confirmError: ({ err }) =>
      addError(getMessages()!, 'Error al confirmar el código', err),
    wrongCode: 'El código es incorrecto o ha caducado.',
    tooMany: 'Demasiados intentos. Vuelva a intentarlo más tarde.',
    error: ({ err }) =>
      addError(getMessages()!, 'Error al enviar el código', err),
  },
  roleNames: {
    userManager: 'Gestor de usuarios',
    galleryModerator: 'Moderador de fotos',
    mapModerator: 'Moderador de mapas',
    eventManager: 'Gestor de eventos',
    trackingManager: 'Gestor de seguimiento',
    layerPreview: 'Probador de próximas capas de mapa',
    feedbackManager: 'Gestor de comentarios',
  },
  appTokens: {
    title: 'Tokens de aplicación',
    about: '¿Qué son los tokens de aplicación?',
    intro:
      'Un token de aplicación permite que otra aplicación o un script use Freemap en su nombre, por ejemplo para mostrar fotos premium. Solo puede hacer lo que permiten sus permisos, y nada con la propia cuenta salvo que usted sea gestor de usuarios y le otorgue los permisos de cuentas de usuario.',
    usage: (
      <>
        Envíe el token en la cabecera HTTP <code>Authorization</code> de cada
        petición a la API de Freemap:
      </>
    ),
    tiles: (
      <>
        Una aplicación como Locus carga el mapa outdoor con el token en la URL
        de las teselas (JOSM no lo necesita):
      </>
    ),
    keepSecret:
      'Mantenga el token en secreto, como una contraseña. Si otra persona ha podido obtenerlo, elimínelo y cree uno nuevo.',
    none: 'No hay tokens de aplicación.',
    create: 'Nuevo token',
    note: 'Nota',
    scopes: 'Permisos',
    scopeNames: {
      'gallery:read': 'Ver fotos, también las premium si se tiene premium',
      'gallery:write': 'Subir, editar, valorar y comentar fotos',
      'maps:read': 'Ver mis mapas',
      'maps:write': 'Crear, modificar y eliminar mis mapas',
      'events:read': 'Ver eventos y si me interesan o asistiré',
      'events:write':
        'Crear, modificar y eliminar mis eventos, e indicar si me interesan o asistiré',
      'events:calendar':
        'Suscripción de calendario: mis eventos y los eventos de mis filtros guardados',
      'tracking:read': 'Ver mis dispositivos seguidos',
      'tracking:write':
        'Gestionar mis dispositivos seguidos y su uso compartido',
      'tiles:outdoor':
        'Zooms premium (19+) del mapa outdoor en aplicaciones como Locus, si se tiene premium',
      'tiles:shading':
        'Zooms premium (16+) de los sombreados del terreno en aplicaciones como Locus, si se tiene premium',
      'tiles:aerial':
        'Zooms premium (20) de las ortofotos de Eslovaquia y Chequia en aplicaciones como Locus, si se tiene premium',
      'elevation:read':
        'Altitudes de la API de altitud, de alta precisión si se tiene premium',
      'users:read': 'Buscar y ver cuentas de usuario (gestor de usuarios)',
      'users:write':
        'Modificar y fusionar cuentas de usuario (gestor de usuarios)',
    },
    expiration: 'Caduca',
    never: 'Nunca',
    days: ({ count }) => `Dentro de ${count} días`,
    customDate: 'En una fecha',
    roleScopeExpiry:
      'Un token con permisos de cuentas de usuario debe caducar en un plazo de 7 días desde su creación.',
    pastDate: 'La fecha de caducidad debe estar en el futuro.',
    lastUsed: 'Último uso',
    neverUsed: 'Sin usar todavía',
    created:
      'Guarde el token ahora. Más adelante no estará disponible aquí para leerlo.',
    revoke: 'Eliminar',
    revokeConfirm: ({ name }) =>
      `¿Eliminar el token «${name}»? Las aplicaciones que lo usan dejarán de funcionar.`,
    noNote: 'Sin título',
    edit: 'Editar token',
  },
  connectLabel: 'Conectar',
  connectSuccess: ({ provider }) =>
    `Su cuenta de ${provider} se ha conectado a su cuenta de Freemap. Ahora también puede iniciar sesión con ella.`,
  differentAccount: ({ provider }) =>
    `Ha autorizado una cuenta de ${provider} distinta de la conectada a su cuenta de Freemap. Cierre la sesión de ${provider}, inicie sesión con la cuenta conectada y vuelva a intentarlo.`,
  disconnectLabel: 'Desconectar',
  disconnectSuccess: 'Desconectado',
  lastProvider:
    'Esta es la última forma de iniciar sesión en su cuenta, por lo que no se puede desconectar. Recargue la página para ver el estado actual.',
  logInWith: 'Elija un proveedor de inicio de sesión',
  logInSuccess: 'Ha iniciado sesión correctamente.',
  logInError: ({ err }) =>
    addError(getMessages()!, 'Error al iniciar sesión', err),
  logInError2: 'Error al iniciar sesión.',
  verifyError: ({ err }) =>
    addError(getMessages()!, 'Error al verificar la autenticación', err),
  logOutSuccess: 'Ha cerrado sesión correctamente.',
  logOutError: ({ err }) =>
    addError(getMessages()!, 'Error al cerrar sesión', err),
};

export default es;
