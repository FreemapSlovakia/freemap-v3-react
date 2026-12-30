import { convertToDrawing } from '@app/store/actions.js';
import {
  conversionSeed,
  featuresOf,
  useConvertPrompt,
} from '@shared/convertDialog.js';
import { convertibleLines } from '@shared/simplifyTolerance.js';
import { OsmFeatureIdSchema } from '@shared/types/featureId.js';
import { useDispatch } from 'react-redux';
import type { SearchResult } from '../model/actions.js';

/** Turns a result into a drawing, having asked what to take along. */
export function useResultToDrawing(): (result: SearchResult) => void {
  const dispatch = useDispatch();

  const askConversion = useConvertPrompt();

  return ({ id, geojson }) => {
    void askConversion({
      lines: geojson ? convertibleLines(geojson) : [],
      osm: OsmFeatureIdSchema.safeParse(id).success,
      ...conversionSeed(featuresOf(geojson)),
    }).then((choices) => {
      if (choices) {
        dispatch(
          convertToDrawing({
            type: 'search-result',
            id,
            tolerance: choices.tolerance,
            carry: choices.carry,
          }),
        );
      }
    });
  };
}
