import {
  DEFAULT_SHADING,
  type ElevationModel,
  elevationModelPrefix,
} from '@features/map/model/layerSetup.js';
import { drawnSetupsSelector } from '@features/map/model/selectors.js';
import {
  integratedLayerDefsSelector,
  resolvedCustomLayersSelector,
} from '@features/mapLibrary/model/selectors.js';
import {
  isOpaqueShading,
  serializeShading,
} from '@features/parameterizedShading/model/Shading.js';
import type { MapLayerItemDef } from '@shared/components/MapLayerItem.js';
import { useExportPrices } from '@shared/exportPrices.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import {
  type AttributionDef,
  SHADING_SOURCE,
  serverShadingUrl,
} from '@shared/mapDefinitions.js';
import { exportedLayer } from '@shared/mapLibrary/exportedLayer.js';
import { useMemo } from 'react';

export type ExportableMap = MapLayerItemDef & {
  /** The API's map `type`. */
  exportType: string;
  url: string;
  minZoom?: number;
  maxNativeZoom?: number;
  /** The tile zoom its server gates for premium. */
  premiumFromZoom?: number;
  extraScales?: number[];
  creditsPerMTile: number;
  attribution?: AttributionDef[];
  countries?: string[];
  shading?: { spec: string; opaque: boolean; model?: ElevationModel };
};

/**
 * The maps whose tiles are ours to hand out, as the API prices them: the tile
 * layers, and every shading — the library's and the user's own — rendered by
 * the terrain service with the settings it is drawn with, or was last set to.
 */
export function useExportableMaps(): ExportableMap[] {
  const integratedLayerDefs = useAppSelector(integratedLayerDefsSelector);

  const customLayers = useAppSelector(resolvedCustomLayersSelector);

  const layerSetups = useAppSelector((state) => state.map.layerSetups);

  const drawnSetups = useAppSelector(drawnSetupsSelector);

  const prices = useExportPrices();

  return useMemo((): ExportableMap[] => {
    const tileMaps = integratedLayerDefs.flatMap((layer) => {
      // A layer exported as something else takes that one's tiles, price and
      // countries, whose flags then say what the export covers.
      const exported = exportedLayer(layer, prices);

      return exported
        ? [
            {
              ...exported,
              overlay: layer.layer === 'overlay', // TODO make server understand `layer` property
              url: exported.url.startsWith('//')
                ? `http:${exported.url}`
                : exported.url,
            },
          ]
        : [];
    });

    const shadingPrice = prices?.[SHADING_SOURCE];

    const shadingMaps = [...integratedLayerDefs, ...customLayers].flatMap(
      (def) => {
        if (
          def.technology !== 'parametricShading' ||
          shadingPrice === undefined
        ) {
          return [];
        }

        // as drawn, a preset's copy included
        const shading =
          drawnSetups[def.type]?.shading ??
          layerSetups[def.type]?.shading ??
          DEFAULT_SHADING;

        const model = (drawnSetups[def.type] ?? layerSetups[def.type])
          ?.elevationModel;

        const opaque = isOpaqueShading(shading);

        return [
          {
            ...def,
            creditsPerMTile: shadingPrice,
            exportType: SHADING_SOURCE,
            url: serverShadingUrl(
              shading,
              opaque ? 'jpeg' : 'png',
              elevationModelPrefix(model),
            ),
            shading: {
              spec: serializeShading(shading),
              opaque,
              ...(model && { model }),
            },
          },
        ];
      },
    );

    return [...tileMaps, ...shadingMaps];
  }, [integratedLayerDefs, customLayers, layerSetups, drawnSetups, prices]);
}
