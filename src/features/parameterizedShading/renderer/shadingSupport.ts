// Whether this browser can shade: a WebGL2 context on an OffscreenCanvas, and
// a shading program that builds in it. Small, so the map can ask without
// loading the renderer.
let supported: boolean | undefined;

const listeners = new Set<() => void>();

export function shadingSupported(): boolean {
  if (supported === undefined) {
    try {
      const gl =
        typeof OffscreenCanvas === 'undefined'
          ? null
          : new OffscreenCanvas(1, 1).getContext('webgl2');

      supported = gl !== null;

      // Released at once: Chrome keeps only so many contexts alive.
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      supported = false;
    }
  }

  return supported;
}

/** The renderer found it can't build its program here; the map then asks the server. */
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
