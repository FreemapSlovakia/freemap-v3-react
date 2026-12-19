type Listener = (ok: boolean) => void;

const listeners = new Map<string, Set<Listener>>();

/** Told whether each tile fetched under `tag` (`protocolTiles`) arrived. */
export function onTileOutcome(tag: string, listener: Listener): () => void {
  const set = listeners.get(tag) ?? new Set();

  set.add(listener);

  listeners.set(tag, set);

  return () => {
    set.delete(listener);

    if (set.size === 0) {
      listeners.delete(tag);
    }
  };
}

export function noteTileOutcome(tag: string, ok: boolean): void {
  for (const listener of listeners.get(tag) ?? []) {
    listener(ok);
  }
}
