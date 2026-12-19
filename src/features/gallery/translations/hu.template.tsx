import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { GalleryMessages } from './GalleryMessages.js';

const hu: DeepPartialWithRequiredObjects<GalleryMessages> = {
  sendGalleryEmails: 'Értesítés fotómegjegyzésekről e-mailben',
  stats: {
    leaderboard: 'Ranglista',
    country: 'Ország',
    perUserPerCountry: 'Fotók szerző és ország szerint',
    perUser: 'Fotók szerző szerint',
    more: 'Több',
    less: 'Kevesebb',
    user: 'Szerző',
    photos: 'Fotók',
    numberOfPhotos: 'Fotók száma',
    timePeriod: 'Időszak',
    allTime: 'Teljes időszak',
    last3months: 'Utolsó 3 hónap',
    last30days: 'Utolsó 30 nap',
  },

  legend: 'Jelmagyarázat',
  filter: 'Szűrő',
  showPhotosFrom: 'Fényképek megtekintése',
  excludesWikimedia: 'Nem tartalmazza a Wikimedia fényképeit',
  showLayer: 'Réteg megjelenítése',
  upload: 'Feltöltés',

  f: {
    '-createdAt': 'a legutóbb feltöltöttől',
    '-takenAt': 'a legutóbb készülttől',
    '-rating': 'a legjobbra értékelttől',
    '-lastCommentedAt': 'from last comment',
  },

  showDirection: 'A fényképezés irányának megjelenítése',
  showThumbnails: 'Bélyegképek megjelenítése nagyításkor',

  legendCategory: {
    mine: 'Sajátok',
    notMine: 'Mások',
    premium: 'Prémium',
    free: 'Ingyenes',
  },

  c: {
    mine: 'A sajátjaim elkülönítése',
    userId: 'Szerző',
    rating: 'Értékelés',
    takenAt: 'Készítés dátuma',
    createdAt: 'Feltöltés dátuma',
    season: 'Évszak',
    premium: 'Prémium',
    license: 'Licenc',
  },

  viewer: {
    title: 'Fénykép',
    imageUnavailable: 'A kép nem érhető el',
    comments: 'Hozzászólások',
    yourRating: 'Az Ön értékelése:',
    showOnTheMap: 'Megjelenítés a térképen',
    uploadedBy: 'Feltöltötte:',
    uploadedOn: (createdAt) => <>Feltöltve: {createdAt}</>,
    capturedOn: 'Ekkor készült:',
    views: 'Megtekintések:',
    viewsSince: (date) => `Megtekintések ${date} óta`,
    deletePrompt: (title) =>
      title ? (
        <>
          Biztosan törölni szeretné a(z) <i>{title}</i> képet?
        </>
      ) : (
        <>Biztosan törölni szeretné ezt a képet?</>
      ),
    deleteTitle: 'Kép törlése',
    modify: 'Módosítás',
    premiumOnly:
      'Ezt a fényképet a szerzője csak prémium hozzáféréssel rendelkező felhasználók számára tette elérhetővé.',
    premiumPhoto: 'Ez a fénykép prémium tartalom.',
    commentsNotMailed:
      'Az itteni új hozzászólásokról nem kap e-mailt: fiókjában nincs megerősített e-mail-cím.',
    commentsNotMailedNoEmail:
      'Az itteni új hozzászólásokról nem kap e-mailt: fiókjában nincs e-mail-cím.',
    commentsNotMailedLink: 'Állítsa be a fiókjában',
    commentsNotMailedConfirmLink: 'Erősítse meg a fiókjában',
    wikimediaCommentNotNotified:
      'Ez a fénykép a Wikimedia Commonsról származik. A szerzője nem kap értesítést a hozzászólásáról – csak a Freemapra feltöltött fényképek szerzőit értesítjük.',
  },

  editForm: {
    name: 'Név',
    description: 'Leírás',
    takenAt: {
      datetime: 'Felvétel napja és ideje',
      date: 'Felvétel napja',
      time: 'Felvétel időpontja',
    },
    location: 'Hely',
    azimuth: 'Azimut',
    tags: 'Címkék',
    setLocation: 'Hely megadása',
    rotateLeft: 'Forgatás balra',
    rotateRight: 'Forgatás jobbra',
  },

  uploadModal: {
    title: 'Fényképek feltöltése',
    uploading: (n) => `Feltöltés folyamatban (${n})`,
    upload: 'Feltöltés',
    hint: {
      drop: 'Húzza ide a fényképeit vagy kattintson ide a kijelölésükhöz.',
      tap: 'Koppintson ide fényképek hozzáadásához.',
    },
    rules: `
      <ul>
        <li>Ne töltsön fel túl kicsi fényképeket (bélyegképek/thumbnails). A fénykép legnagyobb mérete nincs korlátozva. A legnagyobb fájlméret 10MB, a nagyobb fájlok elutasíttatnak.</li>
        <li>Csak tájak fényképeit vagy dokumentációs jellegű képeket töltsön fel. A portrék és a makrofényképek nem kívánatosak, és figyelmeztetés nélkül töröltetnek.</li>
        <li>Kérjük, csak a saját fényképeit töltse fel.</li>
        <li>Azok a feliratok vagy megjegyzések, amelyek nem kapcsolódnak közvetlenül a feltöltött fotók tartalmához, vagy ellentmondanak a civilizált együttélés általánosan elfogadott elveinek, eltávolításra kerülnek. A szabály megsértőit figyelmeztetjük, ismételt megsértése esetén az alkalmazásban lévő fiókjukat törölhetjük.</li>
        <li>A fényképek feltöltésével hozzájárul, hogy azokat az egyenként kiválasztott licenc alapján terjesszék (alapértelmezetten CC BY-SA 4.0).</li>
        <li>Az üzemeltető (Freemap.sk) minden kötelezettséget elhárít, és nem vállal felelősséget a fénykép galériában történő közzétételéből eredő közvetlen vagy közvetett károkért. A fényképért teljes mértékben az azt a kiszolgálóra feltöltő személy felel.</li>
        <li>Az üzemeltető fenntartja a jogot, hogy a fénykép leírását, nevét, pozíciójáőt és címkéit szerkesszt, illetve hogy a fényképet törölje, ha annak tartalma nem megfelelő (megszegi ezeket a szabályokat).</li>
        <li>Az üzemeltető fenntartja a jogot, hogy törölje azt a fiókot, amelynek felhasználója nem megfelelő tartalom közzétételével ismételten megsérti a galéria szabályzatát.</li>
      </ul>
    `,
    success: 'A képek sikeresen fel lettek töltve.',
    showPreview:
      'Előnézet automatikus megjelenítése (több processzorteljesítményt és memóriát használ)',
    premium:
      'Csak teljes hozzáféréssel rendelkező felhasználók számára elérhető',
    loadPreview: 'Előnézet betöltése',
    notAdded:
      'Nem sikerült minden fájlt hozzáadni – a mappák, a nem támogatott formátumok és az olvashatatlan fájlok kimaradnak.',
    duplicate: {
      own: (link) => <>{link('Ezt a fényképet')} már feltöltötte</>,
      others: (link, user) => (
        <>
          {link('Ezt a fényképet')} {user} már feltöltötte
        </>
      ),
      allow: 'Feltöltés mindenképpen',
      summary: (n) =>
        `A Freemapen már meglévő, fel nem töltött fényképek: ${n}`,
      removeAll: 'Összes eltávolítása',
    },
  },
  license: {
    label: 'Licenc',
    chooseForAll: 'Az összes fotóm licencének beállítása',
    changeNote:
      'A licenc módosítása csak a jövőbeli felhasználásra vonatkozik; a korábban megszerzett példányok megtartják azt a licencet, amellyel átadták őket.',
    since: 'Ekkortól:',
    names: {
      'CC0-1.0': 'CC0 1.0 (közkincs)',
      'CC-BY-4.0': 'CC BY 4.0',
      'CC-BY-SA-4.0': 'CC BY-SA 4.0',
      'CC-BY-NC-4.0': 'CC BY-NC 4.0',
      'CC-BY-NC-SA-4.0': 'CC BY-NC-SA 4.0',
    },
    descriptions: {
      'CC0-1.0':
        'Lemond minden jogról, és a fotót közkinccsé teszi — bárki bármilyen célra felhasználhatja a szerző feltüntetése nélkül.',
      'CC-BY-4.0':
        'Mások megoszthatják és átdolgozhatják a fotót, akár kereskedelmi célra is, ha feltüntetik a szerzőt.',
      'CC-BY-SA-4.0':
        'Mások megoszthatják és átdolgozhatják a fotót, akár kereskedelmi célra is, ha feltüntetik a szerzőt, és a munkájukat azonos licenc alatt terjesztik.',
      'CC-BY-NC-4.0':
        'Mások megoszthatják és átdolgozhatják a fotót nem kereskedelmi célra, ha feltüntetik a szerzőt.',
      'CC-BY-NC-SA-4.0':
        'Mások megoszthatják és átdolgozhatják a fotót nem kereskedelmi célra, ha feltüntetik a szerzőt, és a munkájukat azonos licenc alatt terjesztik.',
    },
  },

  locationPicking: {
    title: 'Fénykép helyének kijelölése',
  },

  deletingError: ({ err }) =>
    addError(getMessages()!, 'Hiba történt a fénykép törlésénél', err),

  tagsFetchingError: ({ err }) =>
    addError(getMessages()!, 'Hiba történt a címkék beolvasásánál', err),

  pictureFetchingError: ({ err }) =>
    addError(getMessages()!, 'Hiba történt a fénykép beolvasásánál', err),

  picturesFetchingError: ({ err }) =>
    addError(getMessages()!, 'Hiba történt a fényképek beolvasásánál', err),

  savingError: ({ err }) =>
    addError(getMessages()!, 'Hiba történt a fénykép mentésénél', err),

  commentAddingError: ({ err }) =>
    addError(getMessages()!, 'Hiba történt a hozzászólás hozzáadásánál', err),

  ratingError: ({ err }) =>
    addError(getMessages()!, 'Hiba történt a fénykép értékelésénél', err),

  missingPositionError: 'Hiányzik a hely.',
  invalidPositionError: 'A hely koordinátáinak formátuma érvénytelen.',
  invalidTakenAt: 'A fénykép készítésének dátuma és időpontja érvénytelen.',

  filterModal: {
    title: 'Fényképek szűrése',
    tag: 'Címke',
    createdAt: 'Feltöltés dátuma',
    takenAt: 'Készítés dátuma',
    author: 'Szerző',
    rating: 'Értékelés',
    noTags: 'nincs címke',
    tagSearch: 'Címke keresése',
    tagModeAny: 'Legalább egy',
    tagModeAll: 'Mindegyik',
    pano: 'Panoráma',
    premium: 'Prémium',
    source: 'Forrás',
    allSources: 'Mind',
    anyLicense: 'Bármelyik',
  },

  linkToCommons: 'fénykép a Wikimedia Commonson',
  allMyPhotos: {
    title: 'Hozzáférés módosítása',
    premium: 'Minden fotóm felvétele a prémium tartalomba',
    free: 'Minden fotóm elérhetővé tétele mindenki számára',
    confirmPremium:
      'Felveszi minden fotóját a prémium tartalomba? Csak a prémium hozzáféréssel rendelkező felhasználók láthatják őket.',
    confirmFree: 'Elérhetővé teszi minden fotóját mindenki számára?',
    confirmLicense: (license) =>
      `Minden fotója licencét ${license} értékre állítja? A már más licencet használó fotók mostantól újralicencelésre kerülnek.`,
  },

  recentTags: 'Legutóbbi címkék hozzárendeléshez:',
  colorizeBy: 'Színezés ez alapján',
  noColorize: 'Nincs',
  noPicturesFound: 'Ezen a helyen nem találhatók fotók.',
  linkToWww: 'fotó a www.freemap.sk oldalon',
  linkToImage: 'fotófájl',
};

export default hu;
