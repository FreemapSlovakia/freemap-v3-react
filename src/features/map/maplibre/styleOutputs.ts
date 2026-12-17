/**
 * A style value with `walk` applied where it is given: in a legacy function's
 * stops or an expression's outputs, so a `step` or `interpolate` of the zoom
 * stays outermost, or MapLibre refuses the style. `undefined` for an expression
 * whose output is known only as it is drawn.
 */
export function mapOutputs(
  value: object,
  walk: (output: unknown) => unknown,
): unknown {
  if (!Array.isArray(value)) {
    return mapFunction(value, walk);
  }

  const last = value.length - 1;

  const mapWhere = (isOutput: (i: number) => boolean) =>
    value.map((item, i) => (isOutput(i) ? walk(item) : item));

  switch (value[0]) {
    case 'literal':
      return mapWhere((i) => i === 1);
    case 'let':
      return mapWhere((i) => i === last);
    case 'step':
      return mapWhere((i) => i > 1 && i % 2 === 0);
    case 'interpolate':
      return mapWhere((i) => i > 3 && i % 2 === 0);
    case 'case':
      return mapWhere((i) => i === last || (i > 1 && i % 2 === 0));
    case 'match':
      return mapWhere((i) => i === last || (i > 2 && i % 2 === 1));
    case 'coalesce':
      // Else whole, as a missing value must stay missing to be passed over.
      return JSON.stringify(value).includes('["zoom"]')
        ? mapWhere((i) => i > 0)
        : undefined;
  }

  return undefined;
}

/**
 * A legacy function: `{ stops: [[at, output], …], default }` or
 * `{ type: 'identity', property, default }`.
 */
function mapFunction(
  value: object,
  walk: (output: unknown) => unknown,
): unknown {
  if ('type' in value && value.type === 'identity' && 'property' in value) {
    const get = ['get', value.property];

    return walk('default' in value ? ['coalesce', get, value.default] : get);
  }

  return {
    ...value,
    ...('default' in value && { default: walk(value.default) }),
    ...('stops' in value &&
      Array.isArray(value.stops) && {
        stops: value.stops.map(([at, output]: [unknown, unknown]) => [
          at,
          walk(output),
        ]),
      }),
  };
}
