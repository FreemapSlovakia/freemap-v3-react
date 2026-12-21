import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import storage from 'local-storage-fallback';
import { useCallback, useState } from 'react';
import z from 'zod';
import {
  CustomLayerOrderSchema,
  DEFAULT_EXTRA_LAYERS,
  ExtraLayerSchema,
  FormatSchema,
  GROUND_COVER_BACKGROUND,
} from './types.js';

const STORAGE_KEY = 'fm.exportMap.settings';

// Numeric fields are kept as strings so a half-typed/invalid value survives in
// the input (validation happens at export time).
export const ExportSettingsSchema = z.object({
  scale: z.string().catch('100'),
  format: FormatSchema.catch('jpeg'),
  customLayerOrder: CustomLayerOrderSchema.catch('natural'),
  scaleBar: z.boolean().catch(true),
  northArrow: z.boolean().catch(true),
  attribution: z.boolean().catch(true),
  logo: z.boolean().catch(true),
  legend: z.boolean().catch(false),
  glow: z.boolean().catch(true),
  glowColor: z.string().catch('#ffffff80'),
  glowWidth: z.string().catch('2'),
  labelColor: z.string().catch('#8000ff'),
  labelWeight: z.string().catch('700'),
  labelSize: z.string().catch('15'),
  webpLossy: z.boolean().catch(false),
  webpQuality: z.string().catch('80'),
  jpegQuality: z.string().catch('90'),
  /** The base map but its ground cover and buildings. */
  baseMap: z.boolean().catch(true),
  buildings: z.boolean().catch(true),
  /**
   * The map `type` of the raster beneath the export, `GROUND_COVER_BACKGROUND`
   * or `null`.
   */
  background: z.string().nullable().catch(GROUND_COVER_BACKGROUND),
  layers: z.array(ExtraLayerSchema).catch(() => [...DEFAULT_EXTRA_LAYERS]),
});

// `omit` listed the base layers left out of the whole base map.
export const ExportSettingsCompatSchema = z.preprocess((s) => {
  if (!s || typeof s !== 'object' || !('omit' in s)) {
    return s;
  }

  const { omit, ...rest } = s as { omit: unknown; baseMap?: unknown };

  const omitted = Array.isArray(omit) ? omit : [];

  const base = rest.baseMap !== false;

  return {
    ...rest,
    buildings: base && !omitted.includes('buildings'),
    background:
      base && !omitted.includes('groundCover') ? GROUND_COVER_BACKGROUND : null,
  };
}, ExportSettingsSchema);

export type ExportSettings = z.infer<typeof ExportSettingsSchema>;

function load(): ExportSettings {
  const raw = storage.getItem(STORAGE_KEY);

  try {
    return ExportSettingsCompatSchema.parse(raw ? JSON.parse(raw) : {});
  } catch {
    return ExportSettingsSchema.parse({});
  }
}

/**
 * Single source of truth for the persisted map-to-document export options.
 * Replaces a dozen individual `usePersistentState` calls with one settings
 * object plus an `update(patch)` setter; persistence is gated on cookie
 * consent, exactly like `usePersistentState`.
 */
export function useExportSettings() {
  const [settings, setSettings] = useState(load);

  const cookiesEnabled = useAppSelector(
    (state) => state.cookieConsent.cookieConsentResult !== null,
  );

  const update = useCallback(
    (patch: Partial<ExportSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };

        if (cookiesEnabled) {
          storage.setItem(STORAGE_KEY, JSON.stringify(next));
        }

        return next;
      });
    },
    [cookiesEnabled],
  );

  return [settings, update] as const;
}
