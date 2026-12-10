import type { ExpressionSpecification } from 'maplibre-gl';

/**
 * A vector style's `text-field` in the given language, falling back to the
 * plain name; `undefined` to keep a label that doesn't read a name, or reads a
 * ref or a house number with it.
 */
export function localizedTextField(
  textField: unknown,
  language: string,
): ExpressionSpecification | undefined {
  // A token (`{name}`) or an expression (`["get", "name"]`), as text.
  const source = JSON.stringify(textField).toLowerCase();

  if (!source.includes('name') || /ref|housenumber/.test(source)) {
    return undefined;
  }

  return [
    'case',
    ['has', `name:${language}`],
    ['get', `name:${language}`],
    ['get', 'name'],
  ];
}
