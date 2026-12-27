import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { FeedbackMessages } from './FeedbackMessages.js';

const sl: DeepPartialWithRequiredObjects<FeedbackMessages> = {
  intro:
    'Sporočite težavo v aplikaciji ali na zemljevidu, slab prevod ali predlagajte izboljšavo. Sporočilo bo prejela ekipa Freemap.',
  kind: 'Kategorija povratne informacije',
  kinds: {
    mapData: 'Težava v podatkih zemljevida',
    mapAppearance: 'Videz zemljevida',
    app: 'Težava v aplikaciji',
    translation: 'Prevod',
    idea: 'Zamisel ali izboljšava',
    other: 'Drugo',
  },
  osmHint:
    'Večina podatkov na zemljevidu izvira iz OpenStreetMap. Tam jih lahko popravite tudi sami ali pustite opombo lokalnim kartografom.',
  osmEdit: 'Uredi zemljevid v OpenStreetMap',
  osmNote: 'Dodaj opombo v OpenStreetMap',
  translationHint:
    'Del prevoda je nastal strojno. Prosimo, navedite napačno besedilo in predlagajte boljše.',
  description: 'Opis',
  screenshots: 'Posnetki zaslona',
  screenshotsHint:
    'Največ 3 slike. Lahko jih tudi prilepite (Ctrl+V) ali povlečete sem.',
  addScreenshot: 'Dodaj sliko',
  email: 'E-pošta za odgovor',
  noEmailHint: 'Brez e-poštnega naslova vam ne moremo odgovoriti.',
  attached:
    'Sporočilo vsebuje tudi povezavo do trenutnega pogleda na zemljevid, brskalnik, jezik in velikost zaslona.',
  send: 'Pošlji',
  sent: 'Hvala. Sporočilo je bilo poslano.',
  tooMany: 'Preveč sporočil s tega naslova. Poskusite znova pozneje.',
};

export default sl;
