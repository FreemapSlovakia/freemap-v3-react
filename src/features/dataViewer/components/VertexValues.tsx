import { ElevationIcon } from '@shared/components/ElevationIcon.js';
import { toEpochMs } from '@shared/dateUtils.js';
import type { Feature } from 'geojson';
import { Fragment, type ReactElement, type ReactNode } from 'react';
import type { IconType } from 'react-icons';
import {
  FaBatteryHalf,
  FaBolt,
  FaBullseye,
  FaCalendarAlt,
  FaClock,
  FaCompass,
  FaHeartbeat,
  FaLocationArrow,
  FaLongArrowAltDown,
  FaSignal,
  FaSyncAlt,
  FaTachometerAlt,
  FaThermometerHalf,
  FaWater,
} from 'react-icons/fa';
import { channelLabel } from '../channelLabel.js';
import { useDataViewerMessages } from '../translations/useDataViewerMessages.js';
import { type VertexField, vertexFields } from '../vertexValues.js';

// As the live tracking tooltip, where the two share a value.
const ICONS: Record<string, IconType> = {
  ele: ElevationIcon,
  times: FaClock,
  speeds: FaTachometerAlt,
  heart: FaHeartbeat,
  cads: FaSyncAlt,
  atemps: FaThermometerHalf,
  wtemps: FaWater,
  depths: FaLongArrowAltDown,
  powers: FaBolt,
  bearings: FaCompass,
  accuracies: FaBullseye,
  battery: FaBatteryHalf,
  gsmSignal: FaSignal,
};

// Values sharing a line, which keeps the tooltip short; the rest get one each.
const ROWS = [
  ['date', 'times'],
  ['speeds', 'courses', 'bearings'],
  ['heart', 'cads', 'powers'],
  ['atemps', 'wtemps'],
  ['battery', 'gsmSignal'],
];

/** A vertex's values a tooltip shows: all but its position, and only those it has. */
export function shownVertexValues(
  feature: Feature | undefined,
  part: number,
  vertex: number,
): VertexField[] {
  return feature
    ? vertexFields(feature, part, vertex).fields.filter(
        (field) =>
          field.key !== 'lat' &&
          field.key !== 'lon' &&
          field.original !== null &&
          field.original !== undefined &&
          field.original !== '',
      )
    : [];
}

function formatNumber(field: VertexField, language: string): string {
  const n = new Intl.NumberFormat(language, {
    maximumFractionDigits: 1,
  }).format((field.original as number) * (field.scale ?? 1));

  const value = !field.unit
    ? n
    : field.unit === '°'
      ? `${n}°`
      : `${n} ${field.unit}`;

  return field.key === 'accuracies' ? `±${value}` : value;
}

type Item = { key: string; sign: ReactNode; text: string };

function itemsOf(
  field: VertexField,
  language: string,
  label: string,
  bearing: number,
): Item[] {
  const Icon = ICONS[field.key];

  if (field.kind === 'time') {
    const ms = toEpochMs(field.original);

    if (ms !== undefined) {
      const date = new Date(ms);

      return [
        {
          key: 'date',
          sign: <FaCalendarAlt />,
          text: date.toLocaleDateString(language, { dateStyle: 'short' }),
        },
        {
          key: field.key,
          sign: <FaClock />,
          text: date.toLocaleTimeString(language, { timeStyle: 'medium' }),
        },
      ];
    }
  }

  const text =
    field.kind === 'number'
      ? formatNumber(field, language)
      : String(field.original);

  if (field.key === 'courses' && typeof field.original === 'number') {
    return [
      {
        key: field.key,
        // The arrow points north-east unturned; the map may be turned.
        sign: (
          <FaLocationArrow
            style={{
              transform: `rotate(${field.original - bearing - 45}deg)`,
            }}
          />
        ),
        text,
      },
    ];
  }

  return [{ key: field.key, sign: Icon ? <Icon /> : `${label}:`, text }];
}

/** The values by their icons, related ones on a line; by name where there is no icon. */
export function VertexValues({
  fields,
  language,
  bearing,
}: {
  fields: VertexField[];
  language: string;
  /** The map's, which the heading arrow is turned against. */
  bearing: number;
}): ReactElement {
  const vm = useDataViewerMessages();

  const items = fields.flatMap((field) =>
    itemsOf(field, language, channelLabel(field.key, vm), bearing),
  );

  const lines: Item[][] = [];

  const lineOf = new Map<string, Item[]>();

  for (const item of items) {
    const row = ROWS.find((keys) => keys.includes(item.key));

    const shared = row && lineOf.get(row[0]!);

    if (shared) {
      shared.push(item);
    } else {
      const line = [item];

      lines.push(line);

      if (row) {
        lineOf.set(row[0]!, line);
      }
    }
  }

  return (
    <>
      {lines.map((line) => (
        <div key={line[0]!.key}>
          {line.map((item, i) => (
            <Fragment key={item.key}>
              {i > 0 && ' · '}
              {item.sign} {item.text}
            </Fragment>
          ))}
        </div>
      ))}
    </>
  );
}
