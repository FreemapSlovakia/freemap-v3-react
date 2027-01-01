import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { RoutePlannerMessages } from './RoutePlannerMessages.js';

const sl: DeepPartialWithRequiredObjects<RoutePlannerMessages> = {
  transportScope: {
    title: 'Uporabi za',
    route: 'Celotno pot',
    lastSection: 'Zadnji del',
    next: 'Nove odseke',
    leg: 'Ta odsek',
    section: 'Celoten del',
    sameTransport: 'Isti način prevoza',
  },
  leg: 'Odsek poti',
  manualTooltip: 'Poveži naslednji segment z ravno črto',
  ghParams: {
    tripParameters: 'Parametri poti',
    seed: 'Naključno seme',
    distance: 'Približna razdalja',
    isochroneParameters: 'Parametri izokron',
    buckets: 'Število razdelkov',
    timeLimit: 'Časovna omejitev',
    distanceLimit: 'Omejitev razdalje',
    reverseFlow: 'Pot do točke',
    reverseFlowHint:
      'Območja tedaj kažejo, od kod je mogoče priti do te točke; brez kljukice pa, kam je mogoče priti z nje. Razliko delajo enosmerne ceste in prepovedi zavijanja.',
  },
  milestones: 'Kilometrski kažipoti',
  milestonesOff: 'Izklopljeno',
  recompute: 'Preračunaj pot',
  maxAlternatives: 'Največje število ponujenih poti',
  style: {
    menuItem: 'Slog poti',
    title: 'Slog poti',
    lineWidth: 'Debelina črte',
    lineOpacity: 'Prekrivnost črte',
    markerOpacity: 'Prekrivnost oznak',
  },
  optimize: {
    label: 'Optimiziraj vrstni red',
    fixedStart: 'Ohrani začetek',
    fixedStartEnd: 'Ohrani začetek in cilj',
    roundtrip: 'Krožna pot (vrnitev na začetek)',
    free: 'Prosto (preuredi vse)',
  },
  start: 'Začetek',
  finish: 'Cilj',
  stop: 'Postanek',
  swap: 'Zamenjaj začetek in cilj',
  itinerary: {
    title: 'Načrt poti',
    button: 'Podrobnosti poti',
    weather: 'Vreme',
    noDeparture: 'Nastavite čas odhoda, da vidite vreme ob poti.',
  },
  turnByTurn: {
    label: 'Navodila za pot',
    maneuvers: {
      depart: 'Krenite',
      continue: 'Nadaljujte',
      straight: 'Nadaljujte naravnost',
      left: 'Zavijte levo',
      right: 'Zavijte desno',
      slightLeft: 'Rahlo levo',
      slightRight: 'Rahlo desno',
      sharpLeft: 'Ostro levo',
      sharpRight: 'Ostro desno',
      uturn: 'Obrnite',
      keepLeft: 'Držite se levo',
      keepRight: 'Držite se desno',
      merge: 'Vključite se',
      rampOn: 'Zapeljite na priključek',
      rampOff: 'Zapeljite z izvozom',
      roundabout: 'Zapeljite v krožišče',
      exitRoundabout: 'Zapustite krožišče',
    },
  },
  shaping: {
    label: 'Pomožna točka',
    hint: 'Le usmerja pot: brez številke, postanka in časa.',
    turnsBack: 'Pot se tu obrne nazaj.',
    transportChanges: 'Ne tam, kjer se spremeni način prevoza.',
  },
  waypointStop: {
    label: 'Postanek',
    none: 'Brez postanka',
    pause: 'Premor',
    overnight: 'Prenočitev',
    minutes: 'min',
    continueAt: 'Nadaljevanje ob',
    nights: 'Noči',
  },
  menu: {
    addPoint: 'Nadaljuj do sem',
    addPointBy: 'Nadaljuj do sem z izbranim prevozom',
    straightLine: 'Z ravno črto do sem',
    end: 'Končaj tukaj',
    setStart: 'Nastavi kot začetek',
    deletePoint: 'Izbriši točko',
    insertPoint: 'Vstavi točko poti sem',
  },
  point: {
    point: 'Točka poti',
    pick: 'Izberi na zemljevidu',
    inactive: 'Neaktivno',
    current: 'Vaš položaj',
    fromStart: 'Začetni položaj',
    fromFinish: 'Ciljni položaj',
  },
  transportType: {
    car: 'Avto',
    car4wd: 'Avto (4WD)',
    carnotoll: 'Avto (brez cestnin)',
    bike: 'Kolo',
    ebike: 'Električno kolo',
    gravelbike: 'Gravel kolo',
    foot: 'Peš',
    stroller: 'Voziček / invalidski voziček',
    hiking: 'Pohodništvo',
    easyhike: 'Lahko pohodništvo',
    mtb: 'Gorsko kolo',
    racingbike: 'Cestno kolo',
    motorcycle: 'Motocikel',
    manual: 'Ravna črta',
  },
  transportTypeLabel: 'Način prevoza',
  development: 'v razvoju',
  mode: {
    route: 'V določenem vrstnem redu',
    trip: 'Obisk krajev',
    roundtrip: 'Obisk krajev (krožna pot)',
    'routndtrip-gh': 'Krožna pot',
    isochrone: 'Izokrone',
  },
  modeLabel: 'Način načrtovanja poti',
  alternative: 'Alternativa',
  isochroneRing: 'Izokrona',
  distance: ({ value, diff }) => (
    <>
      Razdalja:{' '}
      <b>
        {value}
        {diff ? ` (+ ${diff})` : ''}
      </b>
    </>
  ),
  elevation: ({ value }) => (
    <>
      Nadm. višina: <b>{value}</b>
    </>
  ),
  climb: ({ value, diff }) => (
    <>
      Višinska razlika:{' '}
      <b>
        {value}
        {diff ? ` (+ ${diff})` : ''}
      </b>
    </>
  ),
  tolled: ({ value }) => (
    <>
      Cestninski odseki: <b>{value}</b>
    </>
  ),
  withStops: ({ duration }) => (
    <>
      S postanki: <b>{duration}</b>
    </>
  ),
  arrival: ({ time }) => (
    <>
      Prihod: <b>{time}</b>
    </>
  ),
  passing: ({ time }) => (
    <>
      Čas prehoda: <b>{time}</b>
    </>
  ),
  departure: ({ time }) => (
    <>
      Odhod: <b>{time}</b>
    </>
  ),
  departureLabel: 'Odhod',
  departureOff: 'Ni nastavljen',
  departureHint: 'Izklopljen: brez ur in brez vremena ob poti.',
  departureTime: 'Čas odhoda',
  sunDeparture:
    'Sonce je prikazano za čas prehoda posameznih mest na poti, štet od odhoda.',
  duration: ({ value, diff }) => (
    <>
      Trajanje:{' '}
      <b>
        {value}
        {diff ? ` (+ ${diff})` : ''}
      </b>
    </>
  ),
  gpsError: 'Napaka pri pridobivanju trenutnega položaja.',
  routeNotFound:
    'Poti ni bilo mogoče najti. Poskusite spremeniti parametre ali premakniti točke poti.',
  isochroneTooLarge:
    'Območje je preveliko za izračun. Zmanjšajte časovno omejitev ali omejitev razdalje.',
  routeOutOfArea:
    'Točka poti leži zunaj območja, ki ga pokriva načrtovanje poti.',
  sunError: ({ err }) =>
    addError(getMessages()!, 'Napaka pri izračunu sonca ob poti', err),
  fetchingError: ({ err }) =>
    addError(getMessages()!, 'Napaka pri iskanju poti', err),
};

export default sl;
