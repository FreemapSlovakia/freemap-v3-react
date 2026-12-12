import type { ExpressionSpecification } from 'maplibre-gl';
import {
  AGE_YEAR_S,
  ageColor,
  ratingColor,
  SEASON_START_S,
  seasonColor,
} from './colorScales.js';
import { EXTRA_LICENSE_COLORS, LICENSE_COLORS } from './licenseColors.js';
import { GALLERY_COLOR, MUTED_COLOR, NO_DATA_COLOR } from './marbleColors.js';
import type { GalleryColorizeBy } from './model/actions.js';

const SEASON_YEAR_S = 31_557_600;

const SEASON_WHEEL_S = 366 * 24 * 60 * 60;

// Each scale sampled into a MapLibre interpolation of the same value: exact
// where the scale is linear, within a step's change where it isn't.
function sampled(
  input: ExpressionSpecification,
  from: number,
  to: number,
  steps: number,
  color: (v: number) => string,
): ExpressionSpecification {
  const stops = Array.from({ length: steps + 1 }, (_, i) => {
    const v = from + ((to - from) * i) / steps;

    return [v, color(v)];
  }).flat();

  return [
    'interpolate',
    ['linear'],
    input,
    ...stops,
  ] as unknown as ExpressionSpecification;
}

const has = (key: string): ExpressionSpecification => ['has', key];

const num = (key: string): ExpressionSpecification => [
  'to-number',
  ['get', key],
];

const isOwn: ExpressionSpecification = ['==', ['get', 'source'], 0];

/** The marble's fill for a colorize mode, as `renderGalleryTile` paints it. */
export function marbleColor(
  colorizeBy: GalleryColorizeBy | null,
  { now, myUserId }: { now: number; myUserId: number | null },
): ExpressionSpecification | string {
  switch (colorizeBy) {
    case 'rating':
      return sampled(['coalesce', num('rating'), 0], 0, 5, 20, ratingColor);

    case 'createdAt':
    case 'takenAt': {
      const years: ExpressionSpecification = [
        '/',
        ['-', now, num(colorizeBy)],
        AGE_YEAR_S,
      ];

      // `ageT`, in the expression's terms.
      const t: ExpressionSpecification = [
        '/',
        ['*', 0.333, years],
        ['+', 1, ['*', 0.333, years]],
      ];

      return [
        'case',
        has(colorizeBy),
        sampled(t, 0, 1, 10, ageColor),
        NO_DATA_COLOR,
      ];
    }

    case 'season': {
      // `seasonT`, in the expression's terms.
      const t: ExpressionSpecification = [
        '/',
        [
          '%',
          [
            '+',
            ['%', ['-', num('takenAt'), SEASON_START_S], SEASON_YEAR_S],
            SEASON_YEAR_S,
          ],
          SEASON_YEAR_S,
        ],
        SEASON_WHEEL_S,
      ];

      return [
        'case',
        has('takenAt'),
        sampled(t, 0, 1, 48, seasonColor),
        NO_DATA_COLOR,
      ];
    }

    case 'userId': {
      // A hue per author, as Leaflet's own; lch isn't an expression, hsl is.
      const author: ExpressionSpecification = [
        'coalesce',
        ['get', 'userId'],
        ['get', 'authorId'],
        0,
      ];

      return [
        'case',
        ['==', author, 0],
        NO_DATA_COLOR,
        [
          'to-color',
          [
            'concat',
            'hsl(',
            ['%', ['*', ['to-number', author], 11313], 360],
            ', 90%, 78%)',
          ],
        ],
      ];
    }

    case 'mine':
      return [
        'case',
        ['all', isOwn, ['==', ['get', 'userId'], myUserId ?? -1]],
        GALLERY_COLOR,
        MUTED_COLOR,
      ];

    case 'premium':
      return [
        'case',
        ['==', ['get', 'premium'], true],
        GALLERY_COLOR,
        MUTED_COLOR,
      ];

    case 'license':
      return [
        'match',
        ['coalesce', ['get', 'license'], ''],
        ...Object.entries({
          ...EXTRA_LICENSE_COLORS,
          ...LICENSE_COLORS,
        }).flat(),
        NO_DATA_COLOR,
      ] as unknown as ExpressionSpecification;

    default:
      return GALLERY_COLOR;
  }
}

/** Which marbles go on top, as `renderGalleryTile` orders them. */
export function marbleSortKey(
  colorizeBy: GalleryColorizeBy | null,
  myUserId: number | null,
): ExpressionSpecification {
  switch (colorizeBy) {
    case 'rating':
    case 'createdAt':
    case 'takenAt':
      return ['coalesce', num(colorizeBy), 0];

    case 'mine':
      return [
        'case',
        ['all', isOwn, ['==', ['get', 'userId'], myUserId ?? -1]],
        1,
        0,
      ];

    case 'premium':
      return ['case', ['==', ['get', 'premium'], true], 1, 0];

    default:
      // Own photos over Wikimedia ones.
      return ['case', isOwn, 1, 0];
  }
}

/**
 * The API's name for `marbleSortKey`'s order, by which it keeps the topmost
 * photo of every few pixels (`thin=`).
 */
export function thinOrder(colorizeBy: GalleryColorizeBy | null) {
  switch (colorizeBy) {
    case 'rating':
    case 'createdAt':
    case 'takenAt':
    case 'mine':
    case 'premium':
      return colorizeBy;
    default:
      return 'own';
  }
}

/** The fields a mode needs in the tile, as `GalleryLayer` asks for them. */
export function colorizeField(colorizeBy: GalleryColorizeBy | null) {
  return colorizeBy === 'mine'
    ? 'userId'
    : colorizeBy === 'season'
      ? 'takenAt'
      : colorizeBy;
}
