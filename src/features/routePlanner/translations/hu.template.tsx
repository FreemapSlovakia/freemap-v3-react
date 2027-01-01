import { getMessages } from '@features/l10n/messagesStore.js';
import type { DeepPartialWithRequiredObjects } from '@shared/types/deepPartial.js';
import { addError } from '@/translations/messagesInterface.js';
import type { RoutePlannerMessages } from './RoutePlannerMessages.js';

const hu: DeepPartialWithRequiredObjects<RoutePlannerMessages> = {
  ghParams: {
    tripParameters: 'Út paraméterei',
    seed: 'Véletlenszám mag',
    distance: 'Közelítő távolság',
    isochroneParameters: 'Izokron paraméterek',
    buckets: 'Vödrök',
    timeLimit: 'Időkorlát',
    distanceLimit: 'Távolságkorlát',
    reverseFlow: 'Utazás a pontba',
    reverseFlowHint:
      'A gyűrűk ekkor azt mutatják, honnan érhető el ez a pont; pipa nélkül azt, hova lehet innen eljutni. A különbséget az egyirányú utcák és a kanyarodási tilalmak adják.',
  },
  milestones: 'Távolságszelvények',
  milestonesOff: 'Ki',
  recompute: 'Útvonal újraszámítása',
  maxAlternatives: 'Felkínált útvonalak max. száma',
  style: {
    menuItem: 'Útvonal stílusa',
    title: 'Útvonal stílusa',
    lineWidth: 'Vonalvastagság',
    lineOpacity: 'Vonal átlátszatlansága',
    markerOpacity: 'Jelölők átlátszatlansága',
  },
  optimize: {
    label: 'Sorrend optimalizálása',
    fixedStart: 'Kiindulás rögzítése',
    fixedStartEnd: 'Kiindulás és cél rögzítése',
    roundtrip: 'Körút (vissza a kiinduláshoz)',
    free: 'Szabad (teljes átrendezés)',
  },
  start: 'Kiindulás',
  finish: 'Úti cél',
  swap: 'Kiindulási pont és cél felcserélése',
  itinerary: {
    title: 'Útiterv',
    button: 'Útvonal részletei',
    weather: 'Időjárás',
    noDeparture: 'Állítsa be az indulási időt az útvonal menti időjáráshoz.',
  },
  turnByTurn: {
    label: 'Részletes útvonal',
    maneuvers: {
      depart: 'Induljon',
      continue: 'Haladjon tovább',
      straight: 'Haladjon egyenesen',
      left: 'Forduljon balra',
      right: 'Forduljon jobbra',
      slightLeft: 'Enyhén balra',
      slightRight: 'Enyhén jobbra',
      sharpLeft: 'Élesen balra',
      sharpRight: 'Élesen jobbra',
      uturn: 'Forduljon vissza',
      keepLeft: 'Tartson balra',
      keepRight: 'Tartson jobbra',
      merge: 'Csatlakozzon',
      rampOn: 'Hajtson fel a felhajtóra',
      rampOff: 'Hajtson le a lehajtón',
      roundabout: 'Hajtson be a körforgalomba',
      exitRoundabout: 'Hagyja el a körforgalmat',
    },
  },
  shaping: {
    label: 'Segédpont',
    hint: 'Csak az útvonalat igazítja: szám, megálló és idő nélkül.',
    turnsBack: 'Az útvonal itt visszafordul.',
    transportChanges: 'Nem ott, ahol a közlekedési mód változik.',
  },
  waypointStop: {
    label: 'Megálló',
    none: 'Nincs megálló',
    pause: 'Pihenő',
    overnight: 'Éjszakázás',
    minutes: 'perc',
    continueAt: 'Továbbindulás',
    nights: 'Éjszakák',
  },
  menu: {
    addPoint: 'Folytatás idáig',
    addPointBy: 'Folytatás idáig a választott közlekedéssel',
    straightLine: 'Egyenes vonalban ide',
    end: 'Befejezés itt',
    setStart: 'Beállítás kiindulásként',
    deletePoint: 'Pont törlése',
    insertPoint: 'Útvonalpont beszúrása ide',
  },
  point: {
    pick: 'Kijelölés a térképen',
    inactive: 'Inaktív',
    current: 'Az Ön pozíciója',
    fromStart: 'Indulási pozíció',
    fromFinish: 'Érkezési pozíció',
    point: 'Útpont',
  },
  transportType: {
    car: 'Gépkocsi',
    car4wd: 'Gépkocsi 4x4',
    carnotoll: 'Gépkocsi (útdíj nélkül)',
    bike: 'Kerékpár',
    ebike: 'Elektromos kerékpár',
    gravelbike: 'Gravel kerékpár',
    foot: 'Gyaloglás',
    stroller: 'Babakocsi / kerekesszék',
    hiking: 'Túrázás',
    easyhike: 'Könnyű túrázás',
    mtb: 'Hegyikerékpár',
    racingbike: 'Versenykerékpár',
    motorcycle: 'Motorkerékpár',
    manual: 'Egyenes vonal',
  },
  development: 'fejlesztés alatt',
  mode: {
    route: 'Megadott sorrendben',
    trip: 'Legrövidebb úton',
    roundtrip: 'Legrövidebb úton (körutazás)',
    'routndtrip-gh': 'Körút',
    isochrone: 'Izokron',
  },
  alternative: 'Alternatíva',
  isochroneRing: 'Izokron',
  distance: ({ value, diff }) => (
    <>
      Távolság:{' '}
      <b>
        {value}
        {diff ? ` (+ ${diff})` : ''}
      </b>
    </>
  ),
  elevation: ({ value }) => (
    <>
      Magasság: <b>{value}</b>
    </>
  ),
  climb: ({ value, diff }) => (
    <>
      Szintkülönbség:{' '}
      <b>
        {value}
        {diff ? ` (+ ${diff})` : ''}
      </b>
    </>
  ),
  tolled: ({ value }) => (
    <>
      Fizetős szakaszok: <b>{value}</b>
    </>
  ),
  withStops: ({ duration }) => (
    <>
      Megállókkal: <b>{duration}</b>
    </>
  ),
  arrival: ({ time }) => (
    <>
      Érkezés: <b>{time}</b>
    </>
  ),
  passing: ({ time }) => (
    <>
      Áthaladás: <b>{time}</b>
    </>
  ),
  departure: ({ time }) => (
    <>
      Indulás: <b>{time}</b>
    </>
  ),
  departureLabel: 'Indulás',
  departureOff: 'Nincs beállítva',
  departureHint: 'Kikapcsolva: időpontok és útvonalmenti időjárás nélkül.',
  departureTime: 'Indulás ideje',
  sunDeparture:
    'A nap állása az útvonal egyes helyein való áthaladás idejére jelenik meg, az indulástól számítva.',
  duration: ({ value, diff }) => (
    <>
      Időtartam:{' '}
      <b>
        {value}
        {diff ? ` (+ ${diff})` : ''}
      </b>
    </>
  ),
  gpsError: 'Hiba történt jelenlegi pozíciójának meghatározásakor.',
  routeNotFound:
    'Nem sikerült útvonalat találni. Próbálja meg módosítani a paramétereket vagy áthelyezni az út pontjait.',
  isochroneTooLarge:
    'A terület túl nagy a számításhoz. Kérjük, csökkentse az idő- vagy távolságkorlátot.',
  routeOutOfArea:
    'Egy útvonalpont kívül esik az útvonaltervezés által lefedett területen.',
  sunError: ({ err }) =>
    addError(
      getMessages()!,
      'Hiba történt az útvonal menti napállás kiszámításakor',
      err,
    ),
  fetchingError: ({ err }) =>
    addError(getMessages()!, 'Hiba történt az útvonaltervezésnél', err),
  manualTooltip: 'A következő szakasz összekötése egyenes vonallal',
  transportScope: {
    title: 'Alkalmazás erre',
    route: 'Teljes útvonal',
    lastSection: 'Utolsó rész',
    next: 'Új szakaszok',
    leg: 'Ez a szakasz',
    section: 'Teljes rész',
    sameTransport: 'Azonos közlekedési mód',
  },
  leg: 'Útvonal szakasz',
  stop: 'Megálló',
  transportTypeLabel: 'Közlekedési mód',
  modeLabel: 'Útvonaltervezési mód',
};

export default hu;
