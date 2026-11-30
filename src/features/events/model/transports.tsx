import {
  type TransportType,
  type TransportTypeMsgKey,
  transportTypeDefs,
} from '@shared/transportTypeDefs.js';
import type { ReactElement } from 'react';
import {
  FaBicycle,
  FaBiking,
  FaBolt,
  FaCompass,
  FaHiking,
  FaHorse,
  FaMotorcycle,
  FaRunning,
  FaSwimmer,
  FaWalking,
} from 'react-icons/fa';
import { FaPersonSkiing, FaPersonSkiingNordic } from 'react-icons/fa6';
import {
  GiCaveEntrance,
  GiKickScooter,
  GiMountainClimbing,
  GiSkier,
} from 'react-icons/gi';
import {
  MdIceSkating,
  MdKayaking,
  MdNordicWalking,
  MdParagliding,
  MdRollerSkating,
  MdSnowshoeing,
} from 'react-icons/md';
import {
  PiPersonSimpleBike,
  PiPersonSimpleSki,
  PiTreasureChest,
} from 'react-icons/pi';

/**
 * What an event says it suits. Stored as these ids (API: `[a-z0-9-]{1,20}`),
 * so an id never changes; the route planner's kinds keep their msgKey ids.
 */
export const TRANSPORT_KINDS = [
  { kind: 'foot', icon: <FaWalking /> },
  { kind: 'hiking', icon: <FaHiking /> },
  { kind: 'nordic-walking', icon: <MdNordicWalking /> },
  { kind: 'running', icon: <FaRunning /> },
  { kind: 'orienteering', icon: <FaCompass /> },
  { kind: 'bike', icon: <FaBicycle /> },
  { kind: 'gravelbike', icon: <FaBiking /> },
  { kind: 'mtb', icon: <FaBicycle /> },
  { kind: 'mtb-gravity', icon: <PiPersonSimpleBike /> },
  { kind: 'racingbike', icon: <FaBicycle /> },
  { kind: 'kick-scooter', icon: <GiKickScooter /> },
  { kind: 'ebike', icon: <FaBolt /> },
  { kind: 'motorcycle', icon: <FaMotorcycle /> },
  { kind: 'ski-downhill', icon: <FaPersonSkiing /> },
  { kind: 'ski-xc', icon: <FaPersonSkiingNordic /> },
  { kind: 'ski-touring', icon: <GiSkier /> },
  { kind: 'ski-backcountry', icon: <PiPersonSimpleSki /> },
  { kind: 'snowshoeing', icon: <MdSnowshoeing /> },
  { kind: 'inline-skating', icon: <MdRollerSkating /> },
  { kind: 'ice-skating', icon: <MdIceSkating /> },
  { kind: 'swimming', icon: <FaSwimmer /> },
  { kind: 'paddling', icon: <MdKayaking /> },
  { kind: 'climbing', icon: <GiMountainClimbing /> },
  { kind: 'horse-riding', icon: <FaHorse /> },
  { kind: 'caving', icon: <GiCaveEntrance /> },
  { kind: 'paragliding', icon: <MdParagliding /> },
  { kind: 'geocaching', icon: <PiTreasureChest /> },
] as const satisfies readonly { kind: string; icon: ReactElement }[];

export type TransportKind = (typeof TRANSPORT_KINDS)[number]['kind'];

/** Offered before More; the rest only on asking. */
export const BASIC_KINDS: ReadonlySet<string> = new Set<TransportKind>([
  'foot',
  'hiking',
  'running',
  'bike',
  'mtb',
  'ski-downhill',
  'ski-xc',
  'ski-touring',
]);

const ROUTE_KINDS: Partial<Record<TransportTypeMsgKey, TransportKind>> = {
  motorcycle: 'motorcycle',
  bike: 'bike',
  ebike: 'ebike',
  gravelbike: 'gravelbike',
  mtb: 'mtb',
  racingbike: 'racingbike',
  foot: 'foot',
  stroller: 'foot',
  hiking: 'hiking',
  easyhike: 'hiking',
};

/** The kind a route planner's transport type is. */
export const kindOf = (type: string): TransportKind | undefined => {
  const msgKey = transportTypeDefs[type as TransportType]?.msgKey;

  return msgKey && ROUTE_KINDS[msgKey];
};

export const iconOfKind = (kind: string): ReactElement | undefined =>
  TRANSPORT_KINDS.find((k) => k.kind === kind)?.icon;
