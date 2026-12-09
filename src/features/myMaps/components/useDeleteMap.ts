import { whenProcessed } from '@app/store/middleware/processorMiddleware.js';
import { useConfirmDelete } from '@shared/components/ModalProvider.js';
import { useDispatch } from 'react-redux';
import { type MapListItem, mapsDelete } from '../model/actions.js';
import { useMyMapsMessages } from '../translations/useMyMapsMessages.js';

/** Asks, then deletes; resolves whether it did. */
export function useDeleteMap(): (map: MapListItem) => Promise<boolean> {
  const mm = useMyMapsMessages();

  const dispatch = useDispatch();

  const confirmDelete = useConfirmDelete();

  return async (map) => {
    if (!(await confirmDelete(mm?.deleteTitle, mm?.deleteConfirm(map.name)))) {
      return false;
    }

    const action = mapsDelete(map.id);

    dispatch(action);

    return whenProcessed(action);
  };
}
