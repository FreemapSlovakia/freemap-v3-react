import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { FeedbackMessages } from './FeedbackMessages.js';

const it: DeepPartialWithRequiredObjects<FeedbackMessages> = {
  intro:
    "Segnali un problema nell'applicazione o sulla mappa o una traduzione sbagliata, oppure proponga un miglioramento. Il messaggio arriverà al team di Freemap.",
  kind: 'Categoria della segnalazione',
  kinds: {
    mapData: 'Problema nei dati della mappa',
    mapAppearance: 'Aspetto della mappa',
    app: "Problema nell'applicazione",
    translation: 'Traduzione',
    idea: 'Idea o miglioramento',
    other: 'Altro',
  },
  osmHint:
    'La maggior parte dei dati della mappa proviene da OpenStreetMap. Anche Lei può correggerli lì o lasciare una nota ai mappatori locali.',
  osmEdit: 'Modificare la mappa in OpenStreetMap',
  osmNote: 'Aggiungere una nota in OpenStreetMap',
  translationHint:
    'Parte della traduzione è stata fatta automaticamente. Citi il testo sbagliato e ne proponga uno migliore.',
  description: 'Descrizione',
  screenshots: 'Schermate',
  screenshotsHint:
    'Fino a 3 immagini. Si possono anche incollare (Ctrl+V) o trascinare qui.',
  addScreenshot: "Aggiungere un'immagine",
  email: 'E-mail per la risposta',
  noEmailHint: 'Senza un indirizzo e-mail non possiamo risponderLe.',
  attached:
    'Il messaggio include anche il link alla vista attuale della mappa, il browser, la lingua e le dimensioni dello schermo.',
  send: 'Invia',
  sent: 'Grazie. Il messaggio è stato inviato.',
  tooMany: 'Troppi messaggi da questo indirizzo. Riprovi più tardi.',
};

export default it;
