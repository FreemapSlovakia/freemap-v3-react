import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import type { FeedbackMessages } from './FeedbackMessages.js';

const cs: DeepPartialWithRequiredObjects<FeedbackMessages> = {
  intro:
    'Nahlaste problém v aplikaci, na mapě nebo v překladu, případně navrhněte zlepšení. Zpráva bude doručena týmu Freemap.',
  kind: 'Kategorie zpětné vazby',
  kinds: {
    mapData: 'Problém v datech mapy',
    mapAppearance: 'Vzhled mapy',
    app: 'Problém v aplikaci',
    translation: 'Překlad',
    idea: 'Nápad nebo zlepšení',
    other: 'Jiné',
  },
  osmHint:
    'Většina dat v mapě pochází z OpenStreetMap. Opravit je tam můžete i vy, nebo můžete do mapy přidat poznámku pro mapovače.',
  osmEdit: 'Upravit mapu v OpenStreetMap',
  osmNote: 'Přidat poznámku do OpenStreetMap',
  translationHint:
    'Část překladu vznikla strojově. Uveďte prosím chybný text a navrhněte lepší.',
  description: 'Popis',
  screenshots: 'Snímky obrazovky',
  screenshotsHint:
    'Nejvýše 3 obrázky. Lze je sem také vložit (Ctrl+V) nebo přetáhnout.',
  addScreenshot: 'Přidat obrázek',
  email: 'E-mail pro odpověď',
  noEmailHint: 'Bez e-mailové adresy vám nemůžeme odpovědět.',
  attached:
    'Ke zprávě se připojí také odkaz na aktuální pohled na mapu, prohlížeč, jazyk a velikost obrazovky.',
  send: 'Odeslat',
  sent: 'Děkujeme. Zpráva byla odeslána.',
  tooMany: 'Z této adresy přišlo příliš mnoho zpráv. Zkuste to prosím později.',
};

export default cs;
