import { HttpError, httpRequest } from '@app/httpRequest.js';
import { setActiveModal } from '@app/store/actions.js';
import type { ProcessorHandler } from '@app/store/middleware/processorMiddleware.js';
import { toastsAdd } from '@features/toasts/model/actions.js';
import { parseCoordinates } from '@shared/coordinatesParser.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import z from 'zod';
import { tagsToWire } from '../../tagRefs.js';
import { loadGalleryMessages } from '../../translations/loadGalleryMessages.js';
import {
  GalleryDuplicateSchema,
  galleryMergeItem,
  galleryRemoveItem,
  gallerySetItemError,
  gallerySetLayerDirty,
  galleryUpload,
} from '../actions.js';

const DuplicatesSchema = z.object({
  duplicates: z.array(GalleryDuplicateSchema).nonempty(),
});

const handle: ProcessorHandler = async ({ getState, dispatch }) => {
  const { items, uploadingId } = getState().gallery;

  if (uploadingId === null) {
    dispatch(gallerySetLayerDirty());

    if (getState().gallery.items.length === 0) {
      trackMatomo(['trackEvent', 'Gallery', 'upload']);

      dispatch(
        toastsAdd({
          id: 'gallery.upload',
          messageKey: 'uploadModal.success',
          messageLoader: loadGalleryMessages,
          timeout: 5000,
          style: 'info',
        }),
      );

      dispatch(setActiveModal(null));
    }

    return;
  }

  const item = items.find(({ id }) => id === uploadingId);

  if (!item) {
    return; // TODO error
  }

  const formData = new FormData();

  formData.append('image', item.file);

  formData.append(
    'meta',
    JSON.stringify({
      title: item.title,
      description: item.description,
      position: parseCoordinates(item.dirtyPosition),
      azimuth: item.azimuth,
      takenAt: item.takenAt?.toISOString(),
      ...tagsToWire(item.tags, getState().gallery.tags),
      premium: item.premium,
      license: item.license,
      rotation: item.rotation || undefined,
      onDuplicate: item.allowDuplicate ? 'allow' : undefined,
    }),
  );

  // Closing the dialog ends the batch; what went up has yet to show on the map.
  const endedByClosing = () => {
    if (getState().gallery.uploadingId === item.id) {
      return false;
    }

    dispatch(gallerySetLayerDirty());

    return true;
  };

  try {
    await httpRequest({
      getState,
      method: 'POST',
      url: '/gallery/pictures',
      body: formData,
      expectedStatus: 201,
      cancelActions: [setActiveModal], // if upload modal is closed
    });

    if (endedByClosing()) {
      return;
    }

    dispatch(galleryRemoveItem(item.id));

    dispatch(galleryUpload());
  } catch (err) {
    if (endedByClosing()) {
      return;
    }

    const duplicates = getDuplicates(err);

    dispatch(
      duplicates
        ? galleryMergeItem({ id: item.id, duplicates })
        : gallerySetItemError({
            id: item.id,
            error: `~${err instanceof Error ? err.message : String(err)}`,
          }),
    );

    dispatch(galleryUpload());
  }
};

function getDuplicates(err: unknown) {
  if (!(err instanceof HttpError) || err.status !== 409) {
    return undefined;
  }

  try {
    return DuplicatesSchema.parse(JSON.parse(err.body)).duplicates;
  } catch {
    return undefined;
  }
}

export default handle;
