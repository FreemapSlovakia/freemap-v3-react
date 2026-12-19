// A `Map` as a least-recently-used cache: it keeps insertion order, so the
// most recently used entry is the last one and the oldest the first.

/** Sets `key` as the most recently used. */
export function lruSet<K, V>(map: Map<K, V>, key: K, value: V): void {
  map.delete(key);

  map.set(key, value);
}

/** Drops the oldest entries past `limit`, each handed to `onEvict`. */
export function lruTrim<K, V>(
  map: Map<K, V>,
  limit: number,
  onEvict?: (value: V, key: K) => void,
): void {
  for (const [key, value] of map) {
    if (map.size <= limit) {
      break;
    }

    map.delete(key);

    onEvict?.(value, key);
  }
}
