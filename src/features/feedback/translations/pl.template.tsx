import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { FeedbackMessages } from './FeedbackMessages.js';

const pl: DeepPartialWithRequiredObjects<FeedbackMessages> = {
  intro:
    'Zgłoszenie problemu w aplikacji lub na mapie, złego tłumaczenia albo pomysłu na ulepszenie. Wiadomość trafi do zespołu Freemap.',
  kind: 'Kategoria opinii',
  kinds: {
    mapData: 'Problem w danych mapy',
    mapAppearance: 'Wygląd mapy',
    app: 'Problem w aplikacji',
    translation: 'Tłumaczenie',
    idea: 'Pomysł lub ulepszenie',
    other: 'Inne',
  },
  osmHint:
    'Większość danych mapy pochodzi z OpenStreetMap. Można je tam samodzielnie poprawić lub zostawić uwagę dla lokalnych maperów.',
  osmEdit: 'Edytuj mapę w OpenStreetMap',
  osmNote: 'Dodaj uwagę w OpenStreetMap',
  translationHint:
    'Część tłumaczenia powstała maszynowo. Prosimy przytoczyć błędny tekst i zaproponować lepszy.',
  description: 'Opis',
  screenshots: 'Zrzuty ekranu',
  screenshotsHint:
    'Do 3 obrazów. Można je też wkleić (Ctrl+V) lub przeciągnąć tutaj.',
  addScreenshot: 'Dodaj obraz',
  email: 'E-mail do odpowiedzi',
  noEmailHint: 'Bez adresu e-mail nie możemy odpowiedzieć.',
  attached:
    'Wiadomość zawiera też link do bieżącego widoku mapy, przeglądarkę, język i rozmiar ekranu.',
  send: 'Wyślij',
  sent: 'Dziękujemy. Wiadomość została wysłana.',
  tooMany:
    'Zbyt wiele wiadomości z tego adresu. Prosimy spróbować ponownie później.',
};

export default pl;
