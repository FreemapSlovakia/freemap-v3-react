import { ManualLink } from '@features/documents/components/ManualLink.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { FaKey } from 'react-icons/fa';
import type { TrackingMessages } from './TrackingMessages.js';

const es: DeepPartialWithRequiredObjects<TrackingMessages> = {
  subscribeNotFound: ({ id }) => (
    <>
      El token de seguimiento <i>{id}</i> no existe.
    </>
  ),
  subscribeError: ({ id }) => (
    <>
      Error al seguir con el token <i>{id}</i>.
    </>
  ),
  follow: 'Centrar',
  trackedDevices: {
    button: 'Seguidos',
    modalTitle: 'Dispositivos seguidos',
    desc: 'Gestione los dispositivos seguidos para ver la posición de sus amigos.',
    modifyTitle: (name) => (
      <>
        Modificar el dispositivo seguido <i>{name}</i>
      </>
    ),
    createTitle: (name) => (
      <>
        Nuevo dispositivo seguido <i>{name}</i>
      </>
    ),
    delete: (name) => (
      <>
        ¿Desea eliminar realmente el dispositivo seguido <i>{name}</i>?
      </>
    ),
    deleteTitle: 'Eliminación del dispositivo seguido',
    storageWarning:
      'Tenga en cuenta que la lista de dispositivos solo se refleja en la URL de la página. Si desea guardarla, use la función «Mis mapas».',
  },
  accessToken: {
    token: 'Token de seguimiento',
    timeFrom: 'Desde',
    timeTo: 'Hasta',
    listingLabel: 'Etiqueta en la lista',
    note: 'Nota',
    delete: (token) => (
      <>
        ¿Desea eliminar realmente el token de acceso <i>{token}</i>?
      </>
    ),
    deleteTitle: 'Eliminación del token de acceso',
  },
  accessTokens: {
    modalTitle: (deviceName) => (
      <>
        Tokens de seguimiento de <i>{deviceName}</i>
      </>
    ),
    desc: (deviceName) => (
      <>
        Defina tokens de seguimiento para compartir con sus amigos la posición
        de su dispositivo <i>{deviceName}</i>.
      </>
    ),
    createTitle: (deviceName) => (
      <>
        Nuevo token de seguimiento para <i>{deviceName}</i>
      </>
    ),
    modifyTitle: ({ token, deviceName }) => (
      <>
        Modificar el token de seguimiento <i>{token}</i> de <i>{deviceName}</i>
      </>
    ),
  },
  trackedDevice: {
    token: 'Token de seguimiento',
    label: 'Etiqueta',
    fromTime: 'Desde',
    maxAge: 'Antigüedad máxima',
    maxCount: 'Número máximo',
    splitDistance: 'Distancia de división',
    splitDuration: 'Duración de división',
    color: 'Color',
    width: 'Grosor',
  },
  devices: {
    button: 'Mis dispositivos',
    modalTitle: 'Mis dispositivos rastreados',
    createTitle: 'Nuevo dispositivo de rastreo',
    watchTokens: 'Tokens de seguimiento',
    traccarQrCode: 'Código QR de Traccar',
    watchPrivately: 'Seguir en privado',
    watch: 'Seguir',
    delete: (name) => (
      <>
        ¿Desea eliminar realmente el dispositivo <i>{name}</i>?
      </>
    ),
    deleteTitle: 'Eliminación del dispositivo',
    modifyTitle: ({ name }) => (
      <>
        Modificar el dispositivo de rastreo <i>{name}</i>
      </>
    ),
    desc: () => (
      <>
        <p>
          Gestione sus dispositivos para que otras personas puedan seguir su
          posición si les da un token de seguimiento (puede crearlo con el icono{' '}
          <FaKey />
          ).
        </p>

        <hr />

        <ManualLink chapter="tracking">
          Cómo configurar su dispositivo rastreado
        </ManualLink>
      </>
    ),
  },
  device: {
    token: 'Token de rastreo',
    name: 'Nombre',
    maxAge: 'Antigüedad máxima',
    maxCount: 'Número máximo',
    generatedToken: 'se generará al guardar',
  },
  visual: {
    line: 'Línea',
    points: 'Puntos',
    'line+points': 'Línea + puntos',
  },
};

export default es;
