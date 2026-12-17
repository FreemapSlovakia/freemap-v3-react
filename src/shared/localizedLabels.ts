import type { ExpressionSpecification } from 'maplibre-gl';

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

const isOptions = (value: unknown) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * The feature's name in the language, else its local name, else, where that is
 * not in the Latin script every UI language uses, a Latin one, else what the
 * style itself reads. `name:xx` is OpenMapTiles, `name_xx` Shortbread.
 */
function localizedName(
  language: string,
  original: unknown[],
): ExpressionSpecification {
  const initial: ExpressionSpecification = [
    'slice',
    ['to-string', ['get', 'name']],
    0,
    1,
  ];

  return [
    'coalesce',
    ['get', `name:${language}`],
    ['get', `name_${language}`],
    [
      'case',
      // Past Latin, and neither Latin Extended Additional nor punctuation.
      [
        'any',
        ['all', ['>=', initial, 'Ͱ'], ['<', initial, 'Ḁ']],
        ['all', ['>=', initial, 'ἀ'], ['<', initial, ' ']],
        ['>=', initial, 'Ⰰ'],
      ],
      [
        'coalesce',
        ['get', 'name:latin'],
        ['get', 'name:en'],
        ['get', 'name_en'],
        ['get', 'name'],
      ],
      ['get', 'name'],
    ],
    original as ExpressionSpecification,
  ];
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
 * A vector style's `text-field` with every name in it read in the given
 * language, the rest of the label as it was; `undefined` when it reads no name.
 */
export function localizedTextField(
  textField: unknown,
  language: string,
): ExpressionSpecification | undefined {
  let found = false;

  function walk(value: unknown): unknown {
    if (!Array.isArray(value)) {
      return value;
    }

    if (isNameOnly(value)) {
      found = true;

      return localizedName(language, value);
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
