import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { GalleryMessages } from './GalleryMessages.js';

const de: DeepPartialWithRequiredObjects<GalleryMessages> = {
  sendGalleryEmails:
    'Benachrichtigungen zu Fotokommentaren per E-Mail erhalten',
  stats: {
    leaderboard: 'Bestenliste',
    country: 'Land',
    perUserPerCountry: 'Fotos pro Autor und Land',
    perUser: 'Fotos pro Autor',
    more: 'Mehr',
    less: 'Weniger',
    user: 'Autor',
    photos: 'Fotos',
    numberOfPhotos: 'Anzahl der Fotos',
    timePeriod: 'Zeitraum',
    allTime: 'Gesamter Zeitraum',
    last3months: 'Letzte 3 Monate',
    last30days: 'Letzte 30 Tage',
  },

  f: {
    '-createdAt': 'von zuletzt hochgeladenen',
    '-takenAt': 'von neuesten aufgenommenen',
    '-rating': 'von am höchsten bewerteten',
    '-lastCommentedAt': 'vom letzten Kommentar',
  },

  legendCategory: {
    mine: 'Meine',
    notMine: 'Andere',
    premium: 'Premium',
    free: 'Frei',
  },

  c: {
    mine: 'Meine hervorheben',
    userId: 'Autor',
    rating: 'Bewertung',
    takenAt: 'Aufnahmedatum',
    createdAt: 'Hochladedatum',
    season: 'Jahreszeit',
    premium: 'Premium',
    license: 'Lizenz',
  },

  viewer: {
    title: 'Foto',
    imageUnavailable: 'Bild nicht verfügbar',
    comments: 'Kommentare',
    yourRating: 'Ihre Bewertung:',
    showOnTheMap: 'Auf der Karte anzeigen',
    uploadedBy: 'Hochgeladen von',
    uploadedOn: (createdAt) => <>Hochgeladen am {createdAt}</>,
    capturedOn: 'Aufgenommen am',
    views: 'Aufrufe:',
    viewsSince: (date) => `Aufrufe seit ${date}`,
    deletePrompt: (title) =>
      title ? (
        <>
          Möchten Sie das Bild <i>{title}</i> wirklich löschen?
        </>
      ) : (
        <>Möchten Sie dieses Bild wirklich löschen?</>
      ),
    deleteTitle: 'Löschen des Bildes',
    modify: 'Bearbeiten',
    premiumOnly:
      'Dieses Foto wurde vom Autor nur für Nutzer mit Premium-Zugang freigegeben.',
    premiumPhoto: 'Dieses Foto ist Premium-Inhalt.',
    commentsNotMailed:
      'Über neue Kommentare hier erhalten Sie keine E-Mail: Ihr Konto hat keine bestätigte E-Mail-Adresse.',
    commentsNotMailedNoEmail:
      'Über neue Kommentare hier erhalten Sie keine E-Mail: Ihr Konto hat keine E-Mail-Adresse.',
    commentsNotMailedLink: 'In Ihrem Konto festlegen',
    commentsNotMailedConfirmLink: 'In Ihrem Konto bestätigen',
    wikimediaCommentNotNotified:
      'Dieses Foto stammt von Wikimedia Commons. Sein Autor wird über Ihren Kommentar nicht benachrichtigt – wir benachrichtigen nur Autoren von Fotos, die zu Freemap hochgeladen wurden.',
  },

  editForm: {
    takenAt: {
      datetime: 'Aufnahmedatum und -zeit',
      date: 'Aufnahmedatum',
      time: 'Aufnahmezeit',
    },
    name: 'Name',
    description: 'Beschreibung',
    location: 'Ort',
    azimuth: 'Azimut',
    tags: 'Tags',
    setLocation: 'Ort festlegen',
    rotateLeft: 'Nach links drehen',
    rotateRight: 'Nach rechts drehen',
  },

  uploadModal: {
    title: 'Fotos hochladen',
    uploading: (n) => `Wird hochgeladen (${n})`,
    upload: 'Hochladen',
    hint: {
      drop: 'Ziehen Sie Ihre Fotos hierher oder klicken Sie hier, um sie auszuwählen.',
      tap: 'Tippen Sie hier, um Fotos hinzuzufügen.',
    },
    rules: `
      <ul>
        <li>Laden Sie keine zu kleinen Bilder hoch (Thumbnails). Die maximale Auflösung ist nicht begrenzt, die maximale Dateigröße beträgt jedoch 10 MB. Größere Dateien werden abgelehnt.</li>
        <li>Laden Sie nur Landschafts- oder Dokumentationsfotos hoch. Porträts und Makroaufnahmen gelten als unangemessener Inhalt und werden ohne Vorwarnung gelöscht.</li>
        <li>Laden Sie nur eigene Fotos hoch oder solche, für die Sie eine Freigabe zur Veröffentlichung haben.</li>
        <li>Beschreibungen oder Kommentare, die nicht direkt mit dem Inhalt der hochgeladenen Fotos zusammenhängen oder den allgemein anerkannten Regeln des zivilisierten Zusammenlebens widersprechen, werden entfernt. Verstöße gegen diese Regel führen zu einer Verwarnung, bei wiederholtem Verstoß kann Ihr Konto gelöscht werden.</li>
        <li>Die Fotos werden unter der Lizenz weitergegeben, die Sie für jedes einzelne wählen (standardmäßig CC BY-SA 4.0).</li>
        <li>Der Betreiber (Freemap.sk) übernimmt keine Verantwortung und haftet nicht für direkte oder indirekte Schäden, die durch die Veröffentlichung eines Fotos in der Galerie entstehen. Die volle Verantwortung trägt die Person, die das Foto auf den Server hochgeladen hat.</li>
        <li>Der Betreiber behält sich das Recht vor, die Beschreibung, den Namen, die Position und die Tags eines Fotos zu ändern oder das Foto zu löschen, wenn dessen Inhalt unangemessen ist (diese Regeln verletzt).</li>
        <li>Der Betreiber behält sich das Recht vor, das Konto eines Nutzers zu löschen, wenn dieser wiederholt gegen die Galerie-Richtlinien durch das Hochladen unangemessener Inhalte verstößt.</li>
      </ul>
    `,
    success: 'Fotos wurden erfolgreich hochgeladen.',
    showPreview:
      'Vorschauen automatisch anzeigen (erhöht CPU- und Speicherbedarf)',
    premium: 'Nur für Nutzer mit Premiumzugang verfügbar machen',
    notAdded:
      'Es konnten nicht alle Dateien hinzugefügt werden – Ordner, nicht unterstützte Formate und unlesbare Dateien werden übersprungen.',
    duplicate: {
      own: (link) => <>Sie haben {link('dieses Foto')} bereits hochgeladen</>,
      others: (link, user) => (
        <>
          {link('Dieses Foto')} wurde bereits von {user} hochgeladen
        </>
      ),
      allow: 'Trotzdem hochladen',
      summary: (n) =>
        `Fotos, die bereits auf Freemap sind und nicht hochgeladen wurden: ${n}`,
      removeAll: 'Alle entfernen',
    },
    loadPreview: 'Vorschau laden',
  },
  license: {
    label: 'Lizenz',
    chooseForAll: 'Lizenz aller meiner Fotos festlegen',
    changeNote:
      'Eine Lizenzänderung gilt nur für die künftige Nutzung; früher bezogene Kopien behalten die Lizenz, unter der sie bereitgestellt wurden.',
    since: 'Seit',
    names: {
      'CC0-1.0': 'CC0 1.0 (Gemeinfrei)',
      'CC-BY-4.0': 'CC BY 4.0',
      'CC-BY-SA-4.0': 'CC BY-SA 4.0',
      'CC-BY-NC-4.0': 'CC BY-NC 4.0',
      'CC-BY-NC-SA-4.0': 'CC BY-NC-SA 4.0',
    },
    descriptions: {
      'CC0-1.0':
        'Sie verzichten auf alle Rechte und geben das Foto gemeinfrei frei — jeder darf es für alles ohne Namensnennung nutzen.',
      'CC-BY-4.0':
        'Andere dürfen das Foto teilen und bearbeiten, auch kommerziell, sofern sie den Urheber nennen.',
      'CC-BY-SA-4.0':
        'Andere dürfen das Foto teilen und bearbeiten, auch kommerziell, sofern sie den Urheber nennen und ihr Werk unter derselben Lizenz weitergeben.',
      'CC-BY-NC-4.0':
        'Andere dürfen das Foto zu nicht-kommerziellen Zwecken teilen und bearbeiten, sofern sie den Urheber nennen.',
      'CC-BY-NC-SA-4.0':
        'Andere dürfen das Foto zu nicht-kommerziellen Zwecken teilen und bearbeiten, sofern sie den Urheber nennen und ihr Werk unter derselben Lizenz weitergeben.',
    },
  },
  locationPicking: {
    title: 'Fotoposition wählen',
  },

  filterModal: {
    title: 'Foto-Filter',
    tag: 'Tag',
    createdAt: 'Hochladedatum',
    takenAt: 'Aufnahmedatum',
    author: 'Autor',
    rating: 'Bewertung',
    noTags: 'keine Tags',
    tagSearch: 'Tags durchsuchen',
    tagModeAny: 'Mindestens einer',
    tagModeAll: 'Alle',
    pano: 'Panorama',
    premium: 'Premium',
    source: 'Quelle',
    allSources: 'Alle',
    anyLicense: 'Beliebig',
  },

  linkToCommons: 'Foto bei Wikimedia Commons',
  allMyPhotos: {
    title: 'Zugriffsänderung',
    premium: 'Alle meine Fotos in Premium-Inhalte aufnehmen',
    free: 'Alle meine Fotos für alle zugänglich machen',
    confirmPremium:
      'Alle Ihre Fotos in Premium-Inhalte aufnehmen? Nur Benutzer mit Premium-Zugang können sie sehen.',
    confirmFree: 'Alle Ihre Fotos für alle zugänglich machen?',
    confirmLicense: (license) =>
      `Die Lizenz aller Ihrer Fotos auf ${license} setzen? Fotos, die bereits eine andere Lizenz verwenden, werden ab jetzt neu lizenziert.`,
  },

  legend: 'Legende',
  recentTags: 'Kürzlich verwendete Tags:',
  filter: 'Filter',
  showPhotosFrom: 'Fotos anzeigen',
  excludesWikimedia: 'Enthält keine Fotos von Wikimedia',
  showLayer: 'Ebene anzeigen',
  upload: 'Hochladen',
  colorizeBy: 'Einfärben nach',
  noColorize: 'Keine',
  showDirection: 'Aufnahmerichtung anzeigen',
  showThumbnails: 'Vorschaubilder beim Hineinzoomen anzeigen',

  deletingError: ({ err }) =>
    addError(getMessages()!, 'Fehler beim Löschen des Fotos', err),

  tagsFetchingError: ({ err }) =>
    addError(getMessages()!, 'Fehler beim Laden der Tags', err),

  pictureFetchingError: ({ err }) =>
    addError(getMessages()!, 'Fehler beim Laden des Fotos', err),

  picturesFetchingError: ({ err }) =>
    addError(getMessages()!, 'Fehler beim Laden der Fotos', err),

  savingError: ({ err }) =>
    addError(getMessages()!, 'Fehler beim Speichern des Fotos', err),

  commentAddingError: ({ err }) =>
    addError(getMessages()!, 'Fehler beim Hinzufügen des Kommentars', err),

  ratingError: ({ err }) =>
    addError(getMessages()!, 'Fehler bei der Bewertung des Fotos', err),

  missingPositionError: 'Fehlende Position.',
  invalidPositionError: 'Ungültiges Koordinatenformat.',
  invalidTakenAt: 'Ungültiges Aufnahmedatum und -zeit.',
  noPicturesFound: 'An diesem Ort wurden keine Fotos gefunden.',
  linkToWww: 'Foto auf www.freemap.sk',
  linkToImage: 'Bilddatei des Fotos',
};

export default de;
