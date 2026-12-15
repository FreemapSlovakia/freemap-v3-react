import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useSyncExternalStore } from 'react';
import { shadingRendererSelector } from './model/Shading.js';
import {
  shadingSupported,
  subscribeShadingSupport,
} from './renderer/shadingSupport.js';

/** Whether this browser can shade, found out as late as the first tile. */
export function useShadingSupported(): boolean {
  return useSyncExternalStore(subscribeShadingSupport, shadingSupported);
}

/**
 * Whether shading maps are rendered on the server: as chosen or by default,
 * and also where the browser can't shade.
 */
export function useShadingOnServer(): boolean {
  const supported = useShadingSupported();

  return useAppSelector(shadingRendererSelector) === 'server' || !supported;
}
