// Whether this browser can shade: the map runs on WebGL2, so unless the
// shading program fails to build in its context.
let supported = true;

const listeners = new Set<() => void>();

export function shadingSupported(): boolean {
  return supported;
}

/** The shading program can't build here; the map then asks the server. */
export function markShadingUnsupported(): void {
  if (supported !== false) {
    supported = false;

    for (const listener of listeners) {
      listener();
    }
  }
}

/** For `useSyncExternalStore`. */
export function subscribeShadingSupport(listener: () => void): () => void {
  listeners.add(listener);

  return () => listeners.delete(listener);
}
