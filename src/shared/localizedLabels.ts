import type { ExpressionSpecification } from 'maplibre-gl';
import { labelLanguageCodes, scriptRanges } from './labelLanguages.js';

/** Which names the labels read. */
export type LabelNames = {
  /** In the order they are tried; none for the local names. */
  languages: string[];
  /** A Latin name over a local one in a script none of `languages` uses. */
  latin: boolean;
  /** The local name too, where it differs. */
  local: boolean;
};

// A name key: `name`, `name:latin`, `name_en`, …
const NAME_KEY = /^name([:_].*)?$/;

const isNameGet = (value: unknown) =>
  Array.isArray(value) &&
  value[0] === 'get' &&
  value.length === 2 &&
  typeof value[1] === 'string' &&
  NAME_KEY.test(value[1]);

/** Whether it reads a name and nothing else: a name, or a `coalesce` of them. */
const isNameOnly = (value: unknown): value is unknown[] =>
  isNameGet(value) ||
  (Array.isArray(value) &&
    value[0] === 'coalesce' &&
    value.some(isNameGet) &&
    value.slice(1).every((arg) => arg === '' || isNameGet(arg)));

/**
 * Whether it compares with given texts, which are in the style's own language.
 * Other tests (a name's presence, its length, two names differing) are about
 * the name shown.
 */
const comparesWithText = ([operator, ...args]: unknown[]) =>
  operator === '==' || operator === '!='
    ? args.some((arg) => typeof arg === 'string' && arg !== '')
    : operator === 'in' && Array.isArray(args[1]) && args[1][0] === 'literal';

const isOptions = (value: unknown) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * The feature's name in the first of the languages that has one, else its local
 * name or, over one in an unfamiliar script, a Latin one; else what the style
 * itself reads. `name:xx` is OpenMapTiles, `name_xx` Shortbread.
 */
function localizedName(
  { languages, latin, local }: LabelNames,
  separator: string,
  original: unknown[],
): ExpressionSpecification {
  const localName: ExpressionSpecification = ['get', 'name'];

  if (!languages.length) {
    return ['coalesce', localName, original as ExpressionSpecification];
  }

  const initial: ExpressionSpecification = [
    'slice',
    ['to-string', localName],
    0,
    1,
  ];

  const within = ([from, to]: [string, string]): ExpressionSpecification => [
    'all',
    ['>=', initial, from],
    ['<', initial, to],
  ];

  const fallback: ExpressionSpecification = latin
    ? [
        'case',
        // Past Latin, and neither Latin Extended Additional nor punctuation.
        [
          'all',
          [
            'any',
            within(['\u0370', '\u1e00']),
            within(['\u1f00', '\u2000']),
            ['>=', initial, '\u2c00'],
          ],
          ['!', ['any', ...languages.flatMap(scriptRanges).map(within)]],
        ],
        [
          'coalesce',
          ['get', 'name:latin'],
          ['get', 'name:en'],
          ['get', 'name_en'],
          localName,
        ],
        localName,
      ]
    : localName;

  const name: ExpressionSpecification = [
    'coalesce',
    ...languages
      .flatMap(labelLanguageCodes)
      .flatMap((code): ExpressionSpecification[] => [
        ['get', `name:${code}`],
        ['get', `name_${code}`],
      ]),
    fallback,
    original as ExpressionSpecification,
  ];

  return local
    ? [
        'let',
        'shown',
        name,
        [
          'case',
          [
            'any',
            ['!', ['has', 'name']],
            ['==', ['to-string', ['var', 'shown']], ['to-string', localName]],
          ],
          ['var', 'shown'],
          ['concat', ['var', 'shown'], separator, localName],
        ],
      ]
    : name;
}

/** A token string (`{name} {ele}m`) as an expression. */
function tokensToExpression(text: string): unknown {
  const parts = text
    .split(/(\{[^{}]+\})/)
    .filter(Boolean)
    .map((part) =>
      /^\{[^{}]+\}$/.test(part) ? ['get', part.slice(1, -1)] : part,
    );

  return parts.length > 1 ? ['concat', ...parts] : (parts[0] ?? '');
}

/** A legacy zoom function of token strings as a `step` expression. */
function stopsToExpression(stops: [number, string][]): unknown {
  const [[, first], ...rest] = stops;

  return rest.length
    ? [
        'step',
        ['zoom'],
        tokensToExpression(first),
        ...rest.flatMap(([zoom, text]) => [zoom, tokensToExpression(text)]),
      ]
    : tokensToExpression(first);
}

function isZoomFunction(
  value: unknown,
): value is { stops: [number, string][] } {
  return (
    typeof value === 'object' &&
    value !== null &&
    !('property' in value) &&
    'stops' in value &&
    Array.isArray(value.stops) &&
    value.stops.length > 0 &&
    value.stops.every(
      (stop) =>
        Array.isArray(stop) &&
        typeof stop[0] === 'number' &&
        typeof stop[1] === 'string',
    )
  );
}

/**
 * A vector style's `text-field` with every name in it read as `names` says,
 * the rest of the label as it was; `undefined` when it reads no name. The
 * separator goes before a local name shown too.
 */
export function localizedTextField(
  textField: unknown,
  names: LabelNames,
  separator = '\n',
): ExpressionSpecification | undefined {
  let found = false;

  function walk(value: unknown): unknown {
    if (!Array.isArray(value)) {
      return value;
    }

    if (isNameOnly(value)) {
      found = true;

      return localizedName(names, separator, value);
    }

    if (comparesWithText(value)) {
      return value;
    }

    if (value[0] === 'match') {
      const [operator, input, ...rest] = value;

      return [operator, input, ...rest.map(walk)];
    }

    if (value[0] === 'concat' || value[0] === 'format') {
      return walkJoined(value);
    }

    return value.map(walk);
  }

  // Names joined (`name:latin` + `name:nonlatin`) would read the same one
  // twice, so only the first is kept, without the separator before the others
  // and the bracket closed after them. A `format` part may have options.
  function walkJoined([operator, ...parts]: unknown[]): unknown {
    const out: unknown[] = [];

    let named = false;

    let dropped = false;

    let bracketed = false;

    for (const part of parts) {
      if (isOptions(part)) {
        if (!dropped) {
          out.push(part);
        }

        continue;
      }

      dropped = named && isNameOnly(part);

      if (dropped) {
        const at = out.findLastIndex((value) => !isOptions(value));

        const separator = out[at];

        if (typeof separator === 'string') {
          out.splice(at);

          bracketed = /[([]\s*$/.test(separator);
        }

        continue;
      }

      named ||= isNameOnly(part);

      const walked =
        bracketed && typeof part === 'string'
          ? part.replace(/^\s*[)\]]/, '')
          : walk(part);

      bracketed = false;

      // Its options, if any, go with it.
      dropped = walked === '';

      if (!dropped) {
        out.push(walked);
      }
    }

    return operator === 'concat' && out.length === 1
      ? out[0]
      : [operator, ...out];
  }

  const out = walk(
    typeof textField === 'string'
      ? tokensToExpression(textField)
      : isZoomFunction(textField)
        ? stopsToExpression(textField.stops)
        : textField,
  );

  return found ? (out as ExpressionSpecification) : undefined;
}
