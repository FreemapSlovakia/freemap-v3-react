import { whenProcessed } from '@app/store/middleware/processorMiddleware.js';
import { useConfirmDelete } from '@shared/components/ModalProvider.js';
import { useDispatch } from 'react-redux';
import { type EventItem, eventsDelete } from '../model/actions.js';
import { useEventsMessages } from '../translations/useEventsMessages.js';

/** Asks, then deletes; resolves whether it did. */
export function useDeleteEvent(): (event: EventItem) => Promise<boolean> {
  const em = useEventsMessages();

  const dispatch = useDispatch();

  const confirmDelete = useConfirmDelete();

  return async (event) => {
    if (
      !(await confirmDelete(
        em?.selection.deleteTitle,
        em?.selection.deleteMessage({ title: event.title }),
      ))
    ) {
      return false;
    }

    const action = eventsDelete(event.id);

    dispatch(action);

    return whenProcessed(action);
  };
}
