import type { ExpressionSpecification } from 'maplibre-gl';

// A name key: `name`, `name:latin`, `name_en`, …
const NAME_KEY = /^name([:_].*)?$/;

/**
 * A vector style's `text-field` with every name in it read in the given
 * language, falling back to the plain name, the rest of the label as it was;
 * `undefined` when it reads no name. A token string other than a lone `{name…}`
 * is left alone.
 */
export function localizedTextField(
  textField: unknown,
  language: string,
): ExpressionSpecification | undefined {
  // `name:xx` in OpenMapTiles, `name_xx` in Shortbread.
  const localized: ExpressionSpecification = [
    'case',
    ['has', `name:${language}`],
    ['get', `name:${language}`],
    ['has', `name_${language}`],
    ['get', `name_${language}`],
    ['get', 'name'],
  ];

  let found = false;

  const isNameGet = (value: unknown) =>
    Array.isArray(value) &&
    value[0] === 'get' &&
    value.length === 2 &&
    typeof value[1] === 'string' &&
    NAME_KEY.test(value[1]);

  function walk(value: unknown): unknown {
    if (!Array.isArray(value)) {
      return value;
    }

    // Two names joined (`name:latin` + `name:nonlatin`) would read the same name twice.
    if (
      isNameGet(value) ||
      (value[0] === 'concat' && value.filter(isNameGet).length > 1)
    ) {
      found = true;

      return localized;
    }

    return value.map(walk);
  }

  if (typeof textField === 'string') {
    const token = /^\{([^}]+)\}$/.exec(textField.trim());

    return token && NAME_KEY.test(token[1]) ? localized : undefined;
  }

  const out = walk(textField);

  return found ? (out as ExpressionSpecification) : undefined;
}
