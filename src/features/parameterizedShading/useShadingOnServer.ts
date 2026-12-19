import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { shadingRendererSelector } from './model/Shading.js';
import { useShadingSupported } from './renderer/shadingSupport.js';

/**
 * Whether shading maps are rendered on the server: as chosen or by default,
 * and also where the browser can't shade.
 */
export function useShadingOnServer(): boolean {
  const supported = useShadingSupported();

  return useAppSelector(shadingRendererSelector) === 'server' || !supported;
}
