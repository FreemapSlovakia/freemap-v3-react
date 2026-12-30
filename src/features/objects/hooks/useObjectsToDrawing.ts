import { convertToDrawing } from '@app/store/actions.js';
import type { RootState } from '@app/store/store.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { fetchOsmFullGeojson } from '@features/osm/model/fetchOsmFullGeojson.js';
import { geometryKind, useConvertPrompt } from '@shared/convertDialog.js';
import { convertibleLines } from '@shared/simplifyTolerance.js';
import type { Feature } from 'geojson';
import { useDispatch, useStore } from 'react-redux';
import type { ObjectsResult } from '../model/actions.js';

/**
 * Copies the object to the drawing, or converts every visible one without it,
 * having asked what to take along.
 */
export function useObjectsToDrawing(object?: ObjectsResult): () => void {
  const m = useMessages();

  const dispatch = useDispatch();

  const store = useStore<RootState>();

  const askConversion = useConvertPrompt();

  const id = object?.id;

  // A node is the geometry it is drawn at, so there is nothing to choose.
  const geometry = id !== undefined && id.elementType !== 'node';

  return () => {
    const targets = object ? [object] : store.getState().objects.objects;

    // Kept from the probe so the conversion doesn't fetch the element a second
    // time — and so the tolerance answers for the geometry it will thin.
    let fetched: Feature | undefined;

    void askConversion({
      title: object ? m?.general.copyToDrawing : m?.general.convertAllToDrawing,
      props: targets.map((target) => target.tags ?? {}),
      geometry,
      osm: true,
      probeGeometry:
        geometry && id
          ? async () => {
              fetched = await fetchOsmFullGeojson(id, store.getState);

              return {
                lines: convertibleLines(fetched),
                kind: geometryKind(fetched),
              };
            }
          : undefined,
    }).then((choices) => {
      if (!choices) {
        return;
      }

      dispatch(
        choices.geometry === 'full' && id
          ? convertToDrawing({
              type: 'objects-geometry',
              id,
              carry: choices.carry,
              geojson: fetched,
              tolerance: choices.tolerance,
            })
          : convertToDrawing({ type: 'objects', id, carry: choices.carry }),
      );
    });
  };
}
