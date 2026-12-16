import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { GalleryMessages } from './GalleryMessages.js';

const pl: DeepPartialWithRequiredObjects<GalleryMessages> = {
  sendGalleryEmails: 'Powiadamiaj o komentarzach do zdjęć emailem',
  stats: {
    leaderboard: 'Ranking',
    country: 'Kraj',
    perUserPerCountry: 'Zdjęcia na autora i kraj',
    perUser: 'Zdjęcia na autora',
    more: 'Więcej',
    less: 'Mniej',
    user: 'Autor',
    photos: 'Zdjęć',
    numberOfPhotos: 'Liczba zdjęć',
    timePeriod: 'Okres czasu',
    allTime: 'Cały czas',
    last3months: 'Ostatnie 3 miesiące',
    last30days: 'Ostatnie 30 dni',
  },

  f: {
    '-createdAt': 'od ostatnich przesłanych',
    '-takenAt': 'od najnowszych',
    '-rating': 'od najwyżej ocenianych',
    '-lastCommentedAt': 'od ostatniego komentarza',
  },

  legendCategory: {
    mine: 'Moje',
    notMine: 'Innych',
    premium: 'Premium',
    free: 'Bezpłatne',
  },

  c: {
    mine: 'Wyróżnij moje',
    userId: 'Autor',
    rating: 'Ocena',
    takenAt: 'Data wykonania',
    createdAt: 'Data przesłania',
    season: 'Sezon',
    premium: 'Premium',
    license: 'Licencja',
  },

  viewer: {
    title: 'Zdjęcie',
    imageUnavailable: 'Obraz niedostępny',
    comments: 'Komentarze',
    yourRating: 'Moja ocena:',
    showOnTheMap: 'Pokaż na mapie',
    uploadedBy: 'Przesłał',
    uploadedOn: (createdAt) => <>Przesłano dnia {createdAt}</>,
    capturedOn: 'Zrobione dnia',
    views: 'Wyświetlenia:',
    viewsSince: (date) => `Wyświetlenia od ${date}`,
    deletePrompt: (title) =>
      title ? (
        <>
          Czy na pewno usunąć zdjęcie <i>{title}</i>?
        </>
      ) : (
        <>Czy na pewno usunąć to zdjęcie?</>
      ),
    deleteTitle: 'Usunięcie zdjęcia',
    modify: 'Edytuj',
    premiumOnly:
      'To zdjęcie zostało udostępnione przez autora tylko użytkownikom z dostępem premium.',
    premiumPhoto: 'To zdjęcie to treść premium.',
    commentsNotMailed:
      'Powiadomienia o nowych komentarzach nie będą tu wysyłane: konto nie ma potwierdzonego adresu email.',
    commentsNotMailedNoEmail:
      'Powiadomienia o nowych komentarzach nie będą tu wysyłane: konto nie ma adresu email.',
    commentsNotMailedLink: 'Ustaw go w ustawieniach konta',
    commentsNotMailedConfirmLink: 'Potwierdź go w ustawieniach konta',
    wikimediaCommentNotNotified:
      'To zdjęcie pochodzi z Wikimedia Commons. Jego autor nie zostanie powiadomiony o tym komentarzu – powiadamiamy tylko autorów zdjęć przesłanych do Freemap.',
  },

  editForm: {
    takenAt: {
      datetime: 'Data i godzina wykonania',
      date: 'Data wykonania',
      time: 'Godzina wykonania',
    },
    name: 'Nazwa',
    description: 'Opis',
    location: 'Lokalizacja',
    azimuth: 'Azymut',
    tags: 'Tagi',
    setLocation: 'Ustaw lokalizację',
    rotateLeft: 'Obróć w lewo',
    rotateRight: 'Obróć w prawo',
  },

  uploadModal: {
    title: 'Prześlij zdjęcia',
    uploading: (n) => `Przesyłanie (${n})`,
    upload: 'Prześlij',
    hint: {
      drop: 'Upuść tutaj swoje zdjęcia lub kliknij, aby je wybrać.',
      tap: 'Dotknij tutaj, aby dodać zdjęcia.',
    },
    rules: `
      <ul>
        <li>Nie przesyłaj zbyt małych zdjęć (miniaturek). Maksymalne wymiary nie są ograniczone. Maksymalny rozmiar pliku to 10 MB. Większe pliki zostaną odrzucone.</li>
        <li>Przesyłaj tylko zdjęcia krajobrazów lub zdjęcia dokumentacyjne. Portrety i zdjęcia makro są niepożądane i będą usuwane bez ostrzeżenia.</li>
        <li>Przesyłaj tylko własne zdjęcia lub takie, do których posiada się zgodę na udostępnienie.</li>
        <li>Podpisy lub komentarze, które nie odnoszą się bezpośrednio do treści przesłanych zdjęć lub są sprzeczne z ogólnie przyjętymi zasadami współżycia społecznego, będą usuwane. Osoby naruszające te zasady będą ostrzegane, a w przypadku powtórzenia – ich konto może zostać usunięte.</li>
        <li>Przesłanie zdjęć oznacza zgodę na ich rozpowszechnianie na licencji wybranej dla każdego z nich (domyślnie CC BY-SA 4.0).</li>
        <li>Operator (Freemap.sk) zrzeka się wszelkiej odpowiedzialności i nie odpowiada za szkody bezpośrednie ani pośrednie wynikające z publikacji zdjęcia w galerii. Pełną odpowiedzialność ponosi osoba, która przesłała zdjęcie na serwer.</li>
        <li>Operator zastrzega sobie prawo do edycji opisu, nazwy, lokalizacji i tagów zdjęcia lub jego usunięcia, jeśli jego treść jest nieodpowiednia (narusza te zasady).</li>
        <li>Operator zastrzega sobie prawo do usunięcia konta użytkownika, który wielokrotnie narusza zasady galerii publikując nieodpowiednie treści.</li>
      </ul>
    `,
    success: 'Zdjęcia zostały pomyślnie przesłane.',
    showPreview:
      'Automatyczne wyświetlanie podglądu (zwiększone zużycie procesora i pamięci)',
    premium: 'Udostępnij tylko użytkownikom z dostępem premium',
    notAdded:
      'Nie udało się dodać wszystkich plików – foldery, nieobsługiwane formaty i nieczytelne pliki są pomijane.',
    duplicate: {
      own: (link) => (
        <>{link('To zdjęcie')} zostało już przesłane z tego konta</>
      ),
      others: (link, user) => (
        <>
          {link('To zdjęcie')} zostało już przesłane przez {user}
        </>
      ),
      allow: 'Prześlij mimo to',
      summary: (n) =>
        `Zdjęcia, które już są na Freemap i nie zostały przesłane: ${n}`,
      removeAll: 'Usuń wszystkie',
    },
    loadPreview: 'Wczytaj podgląd',
  },
  license: {
    label: 'Licencja',
    chooseForAll: 'Ustaw licencję wszystkich moich zdjęć',
    changeNote:
      'Zmiana licencji dotyczy tylko przyszłego użycia; kopie uzyskane wcześniej zachowują licencję, na jakiej zostały udostępnione.',
    since: 'Od',
    names: {
      'CC0-1.0': 'CC0 1.0 (domena publiczna)',
      'CC-BY-4.0': 'CC BY 4.0',
      'CC-BY-SA-4.0': 'CC BY-SA 4.0',
      'CC-BY-NC-4.0': 'CC BY-NC 4.0',
      'CC-BY-NC-SA-4.0': 'CC BY-NC-SA 4.0',
    },
    descriptions: {
      'CC0-1.0':
        'Autor zrzeka się wszelkich praw i przekazuje zdjęcie do domeny publicznej — każdy może z niego korzystać w dowolnym celu bez podawania autora.',
      'CC-BY-4.0':
        'Inni mogą udostępniać i modyfikować zdjęcie, również komercyjnie, o ile podadzą autora.',
      'CC-BY-SA-4.0':
        'Inni mogą udostępniać i modyfikować zdjęcie, również komercyjnie, o ile podadzą autora i udostępnią swoje dzieło na tej samej licencji.',
      'CC-BY-NC-4.0':
        'Inni mogą udostępniać i modyfikować zdjęcie do celów niekomercyjnych, o ile podadzą autora.',
      'CC-BY-NC-SA-4.0':
        'Inni mogą udostępniać i modyfikować zdjęcie do celów niekomercyjnych, o ile podadzą autora i udostępnią swoje dzieło na tej samej licencji.',
    },
  },

  locationPicking: {
    title: 'Wybierz lokalizację zdjęcia',
  },

  filterModal: {
    title: 'Filtrowanie zdjęć',
    tag: 'Tag',
    createdAt: 'Data przesłania',
    takenAt: 'Data wykonania',
    author: 'Autor',
    rating: 'Ocena',
    noTags: 'brak tagów',
    tagSearch: 'Szukaj tagu',
    tagModeAny: 'Co najmniej jeden',
    tagModeAll: 'Wszystkie',
    pano: 'Panorama',
    premium: 'Premium',
    source: 'Źródło',
    allSources: 'Wszystkie',
    anyLicense: 'Dowolna',
  },

  linkToCommons: 'zdjęcie w Wikimedia Commons',
  allMyPhotos: {
    title: 'Zmiana dostępu',
    premium: 'Uwzględnij wszystkie moje zdjęcia w treściach premium',
    free: 'Udostępnij wszystkie moje zdjęcia dla wszystkich',
    confirmPremium:
      'Uwzględnić wszystkie moje zdjęcia w treściach premium? Zobaczą je tylko użytkownicy z dostępem premium.',
    confirmFree: 'Udostępnić wszystkie moje zdjęcia dla wszystkich?',
    confirmLicense: (license) =>
      `Ustawić licencję wszystkich moich zdjęć na ${license}? Zdjęcia, które używają już innej licencji, zostaną odtąd przelicencjonowane.`,
  },

  legend: 'Legenda',
  recentTags: 'Ostatnie tagi do przypisania:',
  filter: 'Filtr',
  showPhotosFrom: 'Pokaż zdjęcia',
  excludesWikimedia: 'Nie obejmuje zdjęć z Wikimedia',
  showLayer: 'Pokaż warstwę',
  upload: 'Prześlij',
  colorizeBy: 'Pokoloruj według',
  noColorize: 'Brak',
  showDirection: 'Pokaż kierunek fotografowania',
  showThumbnails: 'Pokaż miniatury po przybliżeniu',

  deletingError: ({ err }) =>
    addError(getMessages()!, 'Błąd podczas usuwania zdjęcia', err),

  tagsFetchingError: ({ err }) =>
    addError(getMessages()!, 'Błąd podczas pobierania tagów', err),

  pictureFetchingError: ({ err }) =>
    addError(getMessages()!, 'Błąd podczas pobierania zdjęcia', err),

  picturesFetchingError: ({ err }) =>
    addError(getMessages()!, 'Błąd podczas pobierania zdjęć', err),

  savingError: ({ err }) =>
    addError(getMessages()!, 'Błąd podczas zapisywania zdjęcia', err),

  commentAddingError: ({ err }) =>
    addError(getMessages()!, 'Błąd podczas dodawania komentarza', err),

  ratingError: ({ err }) =>
    addError(getMessages()!, 'Błąd podczas oceniania zdjęcia', err),

  missingPositionError: 'Brak lokalizacji.',
  invalidPositionError: 'Nieprawidłowy format współrzędnych lokalizacji.',
  invalidTakenAt: 'Nieprawidłowa data i godzina wykonania zdjęcia.',
  noPicturesFound: 'Nie znaleziono żadnych zdjęć w tym miejscu.',
  linkToWww: 'zdjęcie na www.freemap.sk',
  linkToImage: 'plik obrazu zdjęcia',
};

export default pl;
