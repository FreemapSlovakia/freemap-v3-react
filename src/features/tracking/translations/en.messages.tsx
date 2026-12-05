import { ManualLink } from '@features/documents/components/ManualLink.js';
import { FaKey } from 'react-icons/fa';
import type { TrackingMessages } from './TrackingMessages.js';

const en: TrackingMessages = {
  subscribeNotFound: ({ id }) => (
    <>
      Watch token <i>{id}</i> doesn't exist.
    </>
  ),
  subscribeError: ({ id }) => (
    <>
      Error watching using token <i>{id}</i>.
    </>
  ),
  follow: 'Follow',
  trackedDevices: {
    button: 'Watched',
    modalTitle: 'Watched Devices',
    desc: 'Manage watched devices to see the position of your friends.',
    modifyTitle: (name) => (
      <>
        Modify watched device <i>{name}</i>
      </>
    ),
    createTitle: (name) => (
      <>
        New watched device <i>{name}</i>
      </>
    ),
    delete: (name) => (
      <>
        Do you really want to delete watched device <i>{name}</i>?
      </>
    ),
    deleteTitle: 'Watched device deletion',
    storageWarning:
      'Please note that the list of devices is only reflected in the page URL. If you want to save it, use the "My Maps" function.',
  },
  accessToken: {
    token: 'Watch Token',
    timeFrom: 'From',
    timeTo: 'To',
    listingLabel: 'Listing Label',
    note: 'Note',
    delete: (token) => (
      <>
        Do you really want to delete access token <i>{token}</i>?
      </>
    ),
    deleteTitle: 'Access token deletion',
  },
  accessTokens: {
    modalTitle: (deviceName) => (
      <>
        Watch Tokens for <i>{deviceName}</i>
      </>
    ),
    desc: (deviceName) => (
      <>
        Define watch tokens to share position of your device <i>{deviceName}</i>{' '}
        with your friends.
      </>
    ),
    createTitle: (deviceName) => (
      <>
        New watch token for <i>{deviceName}</i>
      </>
    ),
    modifyTitle: ({ token, deviceName }) => (
      <>
        Modify watch token <i>{token}</i> for <i>{deviceName}</i>
      </>
    ),
  },
  trackedDevice: {
    token: 'Watch Token',
    label: 'Label',
    fromTime: 'Since',
    maxAge: 'Max Age',
    maxCount: 'Max Count',
    splitDistance: 'Split Distance',
    splitDuration: 'Split Duration',
    color: 'Color',
    width: 'Width',
  },
  devices: {
    button: 'My Devices',
    modalTitle: 'My tracked devices',
    createTitle: 'New tracking device',
    watchTokens: 'Watch tokens',
    traccarQrCode: 'Traccar QR Code',
    watchPrivately: 'Watch privately',
    watch: 'Watch',
    delete: (name) => (
      <>
        Do you really want to delete device <i>{name}</i>?
      </>
    ),
    deleteTitle: 'Device deletion',
    modifyTitle: ({ name }) => (
      <>
        Modify tracking device <i>{name}</i>
      </>
    ),
    desc: () => (
      <>
        <p>
          Manage your devices so that others can watch your position if you give
          them watch token (you can create it through <FaKey /> icon).
        </p>

        <hr />

        <ManualLink chapter="tracking">
          How to set up your tracked device
        </ManualLink>
      </>
    ),
  },
  device: {
    token: 'Track Token',
    name: 'Name',
    maxAge: 'Max Age',
    maxCount: 'Max Count',
    generatedToken: 'will be generated on save',
  },
  visual: {
    line: 'Line',
    points: 'Points',
    'line+points': 'Line + Points',
  },
};

export default en;
