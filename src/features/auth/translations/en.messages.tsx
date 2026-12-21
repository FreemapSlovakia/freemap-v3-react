import { getMessages } from '@features/l10n/messagesStore.js';
import { addError } from '@/translations/messagesInterface.js';
import type { AuthMessages } from './AuthMessages.js';

const en: AuthMessages = {
  account: {
    name: 'Name',
    email: 'Email',
    description: 'About me',
    delete: 'Delete account',
    deleteWarning:
      'Are you sure to delete your account? It will remove all your photos, photo comments and ratings, your maps, and tracked devices.',
    personalInfo: 'Personal information',
    notifications: 'Email notifications',
    notifyGallery: 'Comments on photos',
    notifyEvents: 'Events: comments, changes, deletion and attendance',
    notificationsHint:
      'On each event and photo, the bell button turns email notifications about it on or off.',
    authProviders: 'Login providers',
    picture: 'Profile picture',
    choosePicture: 'Choose picture',
    pictureTooLarge: 'Picture is too large. Maximum size is 5 MB.',
    placesSection: 'My places',
    noPlaces: 'No places yet',
    placesPremium: 'More than one place is available with premium access.',
    roles: 'My roles',
    publicFields: ({ profile }) => <>Show on {profile('my public profile')}</>,
    emailUnconfirmed:
      'This address is not confirmed yet. Until it is, Freemap sends no emails to it and it cannot be used to log in.',
    emailChangeHint:
      'The address changes once you enter the code we send to it.',
    emailConfirmed: 'Your email address has been confirmed.',
    mergeConflict:
      'Another account with this address confirmed is linked to a different account of the same login provider, so the two cannot be joined.',
    emailMissing:
      'Without an email address, Freemap cannot send you any email.',
    emailOnlyLogin:
      'Email is the only way to log in to your account, so it cannot be removed.',
    emailUnconfirmedBar: 'Your email address is not confirmed yet.',
    emailUnconfirmedBarLink: 'Confirm it in your account',
    emailMissingBar:
      'Your account has no email address, so Freemap cannot send you any email.',
    emailMissingBarLink: 'Add it in your account',
    dontRemind: 'Don’t remind me',
  },
  emailCode: {
    or: 'or with an email code',
    email: 'Email address',
    send: 'Send code',
    sent: ({ email }) => (
      <>
        We have sent a 6-digit code to <b>{email}</b>. If it does not arrive,
        check your spam folder.
      </>
    ),
    code: 'Code',
    logIn: 'Log in',
    confirm: 'Confirm',
    resend: 'Send again',
    resendIn: ({ seconds }) => `Send again (${seconds} s)`,
    otherAddress: 'Use another address',
    confirmError: ({ err }) =>
      addError(getMessages()!, 'Error confirming the code', err),
    wrongCode: 'The code is wrong or has expired.',
    tooMany: 'Too many attempts. Try again later.',
    error: ({ err }) => addError(getMessages()!, 'Error sending the code', err),
  },
  roleNames: {
    userManager: 'User manager',
    galleryModerator: 'Photo moderator',
    mapModerator: 'Map moderator',
    eventManager: 'Event manager',
    trackingManager: 'Tracking manager',
    layerPreview: 'Upcoming map layer tester',
    feedbackManager: 'Feedback manager',
  },
  appTokens: {
    title: 'App tokens',
    about: 'What are app tokens?',
    intro:
      'An app token lets another application or a script use Freemap as you, for example to show premium photos. It can do only what its permissions allow, and nothing with your account itself unless you are a user manager and give it the user account permissions.',
    usage: (
      <>
        Send the token in the HTTP <code>Authorization</code> header of each
        request to the Freemap API:
      </>
    ),
    tiles: (
      <>
        An app such as Locus takes the outdoor map with the token in the tile
        URL (JOSM needs none):
      </>
    ),
    keepSecret:
      'Keep the token secret, like a password. If someone else may have got hold of it, delete it and create a new one.',
    none: 'You have no app tokens.',
    create: 'New token',
    note: 'Note',
    scopes: 'Permissions',
    scopeNames: {
      'gallery:read': 'View photos, including premium ones if you have premium',
      'gallery:write': 'Upload, edit, rate and comment on photos',
      'maps:read': 'View my maps',
      'maps:write': 'Create, change and delete my maps',
      'events:read': 'View events and whether I am interested or going',
      'events:write':
        'Create, change and delete my events, and say I am interested or going',
      'events:calendar':
        'Calendar subscription: my events and my saved filters’ events',
      'tracking:read': 'View my tracked devices',
      'tracking:write': 'Manage my tracked devices and their sharing',
      'tiles:outdoor':
        'Premium zooms (19+) of the outdoor map in apps such as Locus, if you have premium',
      'tiles:shading':
        'Premium zooms (16+) of the terrain shadings in apps such as Locus, if you have premium',
      'tiles:aerial':
        'Premium zooms (20) of the Slovak and Czech aerial imagery in apps such as Locus, if you have premium',
      'elevation:read':
        'Elevations from the elevation API, high-precision if you have premium',
      'users:read': 'Find and view user accounts (user manager)',
      'users:write': 'Change and merge user accounts (user manager)',
    },
    expiration: 'Expires',
    never: 'Never',
    days: ({ count }) => `In ${count} days`,
    customDate: 'On a date',
    roleScopeExpiry:
      'A token with user account permissions must expire within 7 days of its creation.',
    pastDate: 'The expiry date must be in the future.',
    lastUsed: 'Last used',
    neverUsed: 'Not used yet',
    created: 'Save the token now. Later it will not be available here to read.',
    revoke: 'Delete',
    revokeConfirm: ({ name }) =>
      `Delete the token “${name}”? Applications using it will stop working.`,
    noNote: 'Untitled',
    edit: 'Edit token',
  },
  connectLabel: 'Connect',
  connectSuccess: ({ provider }) =>
    `Your ${provider} account has been connected to your Freemap account. You can now also log in with it.`,
  differentAccount: ({ provider }) =>
    `You authorized a different ${provider} account than the one connected to your Freemap account. Log out of ${provider}, log in with the connected account and try again.`,
  disconnectLabel: 'Disconnect',
  disconnectSuccess: 'Disconnected',
  lastProvider:
    'This is the last way to log in to your account, so it cannot be disconnected. Reload the page to see the current state.',
  logInWith: 'Choose a login provider',
  logInSuccess: 'You have been successfully logged in.',
  logInError: ({ err }) => addError(getMessages()!, 'Error logging in', err),
  logInError2: 'Error logging in.',
  verifyError: ({ err }) =>
    addError(getMessages()!, 'Error verifying authentication', err),
  logOutSuccess: 'You have been successfully logged out.',
  logOutError: ({ err }) => addError(getMessages()!, 'Error logging out', err),
};

export default en;
