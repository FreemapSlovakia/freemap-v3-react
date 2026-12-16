import { getMessages } from '@features/l10n/messagesStore.js';
import { addError } from '@/translations/messagesInterface.js';
import type { GalleryMessages } from './GalleryMessages.js';

const en: GalleryMessages = {
  sendGalleryEmails: 'Notify photos comments via email',
  stats: {
    leaderboard: 'Leaderboard',
    country: 'Country',
    perUserPerCountry: 'Photos per Author per Country',
    perUser: 'Photos per Author',
    more: 'More',
    less: 'Less',
    user: 'Author',
    photos: 'Photos',
    numberOfPhotos: 'Number of Photos',
    timePeriod: 'Time Period',
    allTime: 'All Time',
    last3months: 'Last 3 Months',
    last30days: 'Last 30 Days',
  },
  legend: 'Legend',
  recentTags: 'Recent tags to assign:',
  filter: 'Filter',
  showPhotosFrom: 'View photos',
  excludesWikimedia: "Doesn't include photos from Wikimedia",
  showLayer: 'Show the layer',
  upload: 'Upload',
  f: {
    '-createdAt': 'from last uploaded',
    '-takenAt': 'from newest',
    '-rating': 'from most rated',
    '-lastCommentedAt': 'from last comment',
  },
  colorizeBy: 'Colorize by',
  noColorize: 'None',
  showDirection: 'Show shooting direction',
  showThumbnails: 'Show thumbnails when zoomed in',
  c: {
    mine: 'Differ mine',
    userId: 'Author',
    rating: 'Rating',
    takenAt: 'Taken date',
    createdAt: 'Upload date',
    season: 'Season',
    premium: 'Premium',
    license: 'License',
  },
  legendCategory: {
    mine: 'Mine',
    notMine: 'Others',
    premium: 'Premium',
    free: 'Free',
  },
  viewer: {
    title: 'Photo',
    imageUnavailable: 'Image unavailable',
    comments: 'Comments',
    yourRating: 'Your rating:',
    showOnTheMap: 'Show on the map',
    uploadedBy: 'Uploaded by',
    uploadedOn: (createdAt) => <>Uploaded on {createdAt}</>,
    capturedOn: 'Captured on',
    views: 'Views:',
    viewsSince: (date) => `Views since ${date}`,
    deletePrompt: (title) =>
      title ? (
        <>
          Do you really want to delete picture <i>{title}</i>?
        </>
      ) : (
        <>Do you really want to delete this picture?</>
      ),
    deleteTitle: 'Picture deletion',
    modify: 'Modify',
    premiumOnly:
      'This photo has been made available by its author only to users with premium access.',
    premiumPhoto: 'This photo is premium content.',
    commentsNotMailed:
      'You will not get an email about new comments here: your account has no confirmed email address.',
    commentsNotMailedNoEmail:
      'You will not get an email about new comments here: your account has no email address.',
    commentsNotMailedLink: 'Set it in your account',
    commentsNotMailedConfirmLink: 'Confirm it in your account',
    wikimediaCommentNotNotified:
      'This photo comes from Wikimedia Commons. Its author will not be notified of your comment — we only notify authors of photos uploaded to Freemap.',
  },
  editForm: {
    name: 'Name',
    description: 'Description',
    takenAt: {
      datetime: 'Capture date and time',
      date: 'Capture date',
      time: 'Capture time',
    },
    location: 'Location',
    azimuth: 'Azimuth',
    tags: 'Tags',
    setLocation: 'Set the location',
    rotateLeft: 'Rotate left',
    rotateRight: 'Rotate right',
  },
  uploadModal: {
    title: 'Upload photos',
    uploading: (n) => `Uploading (${n})`,
    upload: 'Upload',
    hint: {
      drop: 'Drop your photos here or click here to select them.',
      // Deliberately silent about where the photos come from: whether the
      // picker offers the camera is up to the OS and cannot be detected.
      tap: 'Tap here to add photos.',
    },
    rules: `
      <ul>
        <li>Do not upload too small photos (thumbnails). Maximum dimensions are not limited. The maximum file size is limited to 10MB. Bigger files will be rejected.</li>
        <li>Upload only photos of landscapes or documentation pictures. Portraits and macro photos are undesirable and will be deleted without warning.</li>
        <li>Please upload only your own photos.</li>
        <li>Captions or comments that do not directly relate to the content of the uploaded photos, or contradict generally accepted principles of civilized coexistence will be removed. Violators of this rule will be warned, and in case of repeated violations, their account in the application may be canceled.</li>
        <li>By uploading the photos, you agree they will be distributed under the terms of the license you choose for each of them (CC BY-SA 4.0 by default).</li>
        <li>The operator (Freemap.sk) hereby disclaims all liability and is not liable for direct or indirect damages resulting from publication of a photo in the gallery. The person who has uploaded the picture on the server is fully responsible for the photo.</li>
        <li>The operator reserves the right to edit the description, name, position and tags of photo, or to delete the photo if the content is inappropriate (violate these rules).</li>
        <li>The operator reserves the right to delete the account in case that the user repeatedly violates the gallery policy by publishing inappropriate content.</li>
      </ul>
    `,
    success: 'Pictures have been successfully uploaded.',
    showPreview: 'Automatically show previews (uses more CPU load and memory)',
    loadPreview: 'Load preview',
    premium: 'Make available only to users with premium access',
    notAdded:
      'Not all files could be added — folders, unsupported formats and unreadable files are skipped.',
    duplicate: {
      own: (link) => <>You have already uploaded {link('this photo')}</>,
      others: (link, user) => (
        <>
          {link('This photo')} has already been uploaded by {user}
        </>
      ),
      allow: 'Upload anyway',
      summary: (n) => `Photos already on Freemap, not uploaded: ${n}`,
      removeAll: 'Remove them all',
    },
  },
  license: {
    label: 'License',
    chooseForAll: 'Set the license of all my photos',
    changeNote:
      'Changing the license applies only to future use; copies obtained earlier keep the license they were given under.',
    since: 'Since',
    names: {
      'CC0-1.0': 'CC0 1.0 (Public Domain)',
      'CC-BY-4.0': 'CC BY 4.0',
      'CC-BY-SA-4.0': 'CC BY-SA 4.0',
      'CC-BY-NC-4.0': 'CC BY-NC 4.0',
      'CC-BY-NC-SA-4.0': 'CC BY-NC-SA 4.0',
    },
    descriptions: {
      'CC0-1.0':
        'You waive all rights and place the photo in the public domain — anyone may use it for anything without credit.',
      'CC-BY-4.0':
        'Others may share and adapt the photo, including commercially, as long as they give credit.',
      'CC-BY-SA-4.0':
        'Others may share and adapt the photo, including commercially, as long as they give credit and share their work under the same license.',
      'CC-BY-NC-4.0':
        'Others may share and adapt the photo for non-commercial purposes, as long as they give credit.',
      'CC-BY-NC-SA-4.0':
        'Others may share and adapt the photo for non-commercial purposes, as long as they give credit and share their work under the same license.',
    },
  },
  locationPicking: {
    title: 'Select photo location',
  },
  deletingError: ({ err }) =>
    addError(getMessages()!, 'Error deleting photo', err),
  tagsFetchingError: ({ err }) =>
    addError(getMessages()!, 'Error fetching tags', err),
  pictureFetchingError: ({ err }) =>
    addError(getMessages()!, 'Error fetching photo', err),
  picturesFetchingError: ({ err }) =>
    addError(getMessages()!, 'Error fetching photos', err),
  savingError: ({ err }) => addError(getMessages()!, 'Error saving photo', err),
  commentAddingError: ({ err }) =>
    addError(getMessages()!, 'Error adding comment', err),
  ratingError: ({ err }) => addError(getMessages()!, 'Error rating photo', err),
  missingPositionError: 'Missing location.',
  invalidPositionError: 'Invalid location coordinates format.',
  invalidTakenAt: 'Invalid capture date and time.',
  filterModal: {
    title: 'Photo filtering',
    tag: 'Tag',
    createdAt: 'Upload date',
    takenAt: 'Capture date',
    author: 'Author',
    rating: 'Rating',
    noTags: 'no tags',
    tagSearch: 'Search tags',
    tagModeAny: 'Any of them',
    tagModeAll: 'All of them',
    pano: 'Panorama',
    premium: 'Premium',
    source: 'Source',
    allSources: 'All',
    anyLicense: 'Any',
  },
  noPicturesFound: 'There were no photos found on this place.',
  linkToWww: 'photo at www.freemap.sk',
  linkToImage: 'photo image file',
  linkToCommons: 'photo at Wikimedia Commons',
  allMyPhotos: {
    title: 'Access change',
    premium: 'Include all my photos in premium content',
    free: 'Make all my photos accessible to everyone',
    confirmPremium:
      'Include all your photos in premium content? Only users with premium access will be able to see them.',
    confirmFree: 'Make all your photos accessible to everyone?',
    confirmLicense: (license) =>
      `Set the license of all your photos to ${license}? Photos that already use a different license will be relicensed from now on.`,
  },
};

export default en;
