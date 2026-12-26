import {
  isStackedFeature,
  STACKED_FEATURE_IDS,
} from '@features/mapSettings/mapFeatureIds.js';

/** An overlay as stacking sees it. */
export type StackItem = {
  type: string;
  /** Its default place: higher draws above. */
  zIndex?: number;
};

const zOf = (item: StackItem | undefined) => item?.zIndex ?? 1;

/**
 * The overlays top first: the user's `order`, with any overlay it doesn't name
 * slotted in by its default `zIndex`; on a tie the one later in `items` (the
 * user's own after the built-ins) goes above.
 */
export function overlayStack(
  items: readonly StackItem[],
  order: readonly string[],
): string[] {
  const byType = new Map(items.map((item) => [item.type, item]));

  // Bottom first: by z-index, then by place in `items`.
  const ascending = (list: readonly StackItem[]) =>
    [...list]
      .map((item, i) => ({ item, i }))
      .sort((a, b) => zOf(a.item) - zOf(b.item) || a.i - b.i)
      .map(({ item }) => item.type);

  const listed = order.filter((type) => byType.has(type));

  const listedSet = new Set(listed);

  const stack = [...listed];

  const indexOf = new Map(items.map((item, i) => [item.type, i]));

  for (const type of ascending(
    items.filter((item) => !listedSet.has(item.type)),
  )) {
    const z = zOf(byType.get(type));

    const i = indexOf.get(type)!;

    // Above the first one it outranks. Ties go by `items` whether on or off, so
    // turning one on doesn't move it past an equal one.
    const at = stack.findIndex((other) => {
      const otherZ = zOf(byType.get(other));

      return otherZ < z || (otherZ === z && indexOf.get(other)! < i);
    });

    stack.splice(at === -1 ? stack.length : at, 0, type);
  }

  return stack;
}

/**
 * The features and the maps, all top first: the maps `order` names in their
 * places among the features, the others under every feature. The maps on the
 * map stay in `mapStack`'s order, so a named one under an unnamed one goes under
 * the features too: a link's order holds and covers no feature by itself.
 */
export function mergeFeatures(
  mapStack: readonly string[],
  onMap: ReadonlySet<string>,
  order: readonly string[],
): string[] {
  const shown = mapStack.filter((item) => onMap.has(item));

  const unnamed = shown.findIndex((item) => !order.includes(item));

  const over = unnamed === -1 ? shown : shown.slice(0, unnamed);

  const places = order.filter(
    (item) =>
      isStackedFeature(item) ||
      over.includes(item) ||
      (mapStack.includes(item) && !onMap.has(item)),
  );

  const next = over.values();

  const placed = places.map((item) =>
    over.includes(item) ? next.next().value! : item,
  );

  return [...placed, ...mapStack.filter((item) => !placed.includes(item))];
}

const defaultPlace = (item: string) =>
  (STACKED_FEATURE_IDS as readonly string[]).indexOf(item);

/**
 * The stack with `item` dragged to the place of `to`, of the rows `shown`. Any
 * features not shown between its new neighbours stay over a map, and around a
 * feature as they are by default.
 */
export function moveInStack(
  stack: readonly string[],
  shown: ReadonlySet<string>,
  item: string,
  to: string,
): string[] {
  const rest = stack.filter((other) => other !== item);

  const rows = rest.filter((other) => shown.has(other));

  const down = stack.indexOf(item) < stack.indexOf(to);

  const row = rows.indexOf(to) + (down ? 1 : 0);

  const start = row === 0 ? 0 : rest.indexOf(rows[row - 1]!) + 1;

  const end = row === rows.length ? rest.length : rest.indexOf(rows[row]!);

  const under = isStackedFeature(item)
    ? rest
        .slice(start, end)
        .findIndex((other) => defaultPlace(other) > defaultPlace(item))
    : -1;

  return rest.toSpliced(under === -1 ? end : start + under, 0, item);
}
