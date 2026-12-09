import { useConfirmDelete } from '@shared/components/ModalProvider.js';
import { useDispatch } from 'react-redux';
import type { CachedTileMapDef } from '../cachedTileMaps.js';
import { cachedMapDeleted } from '../model/actions.js';
import { useCachedMapsMessages } from '../translations/useCachedMapsMessages.js';

/** Asks, then deletes the map with its tiles; resolves whether it did. */
export function useDeleteCachedMap(): (
  cm: CachedTileMapDef,
) => Promise<boolean> {
  const cmm = useCachedMapsMessages();

  const dispatch = useDispatch();

  const confirmDelete = useConfirmDelete();

  return async (cm) => {
    if (
      !(await confirmDelete(
        cmm?.deleteTitle,
        cmm?.deleteConfirm({ name: cm.name || `{${cm.type}}` }),
      ))
    ) {
      return false;
    }

    // The reducers drop the map at once, so there is no outcome to wait for.
    dispatch(cachedMapDeleted({ id: cm.type }));

    return true;
  };
}
