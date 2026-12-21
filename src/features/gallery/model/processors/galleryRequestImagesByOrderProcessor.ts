import { httpRequest } from '@app/httpRequest.js';
import type { Processor } from '@app/store/middleware/processorMiddleware.js';
import { objectToURLSearchParams } from '@shared/stringUtils.js';
import z from 'zod';
import { createFilter } from '../../galleryUtils.js';
import { loadGalleryMessages } from '../../translations/loadGalleryMessages.js';
import {
  galleryList,
  galleryRequestImage,
  gallerySetImageIds,
} from '../actions.js';
import { activeGalleryFilterSelector } from '../selectors.js';

export const galleryRequestImagesByOrderProcessor: Processor<
  typeof galleryList
> = {
  actionCreator: galleryList,
  async handle({ getState, dispatch, action, toastError }) {
    const res = await httpRequest({
      getState,
      url:
        '/gallery/pictures?' +
        objectToURLSearchParams({
          by: 'order',
          orderBy: action.payload.substring(1),
          direction: action.payload[0] === '+' ? 'asc' : 'desc',
          ...createFilter(activeGalleryFilterSelector(getState())),
        }),
      expectedStatus: 200,
    }).catch(async (err) => {
      await toastError(
        err,
        loadGalleryMessages,
        'picturesFetchingError',
        'gallery.picturesFetchingError',
      );

      return null;
    });

    if (!res) {
      return;
    }

    const items = z
      .array(
        z.object({
          id: z.number(),
          userId: z.number().nullish(),
          authorId: z.number().nullish(),
          takenAt: z.coerce.date().nullish(),
        }),
      )
      .parse(await res.json());

    const ids = items.map((item) => item.id);

    // Batches follow one another only in time order.
    const authorship = /^.(createdAt|takenAt)$/.test(action.payload)
      ? Object.fromEntries(
          items.map(({ id, userId, authorId, takenAt }) => {
            // Wikimedia ids are negative; Commons actor ids and our user ids
            // overlap, so they are kept apart.
            const [prefix, n] = id < 0 ? ['w', authorId] : ['u', userId];

            return [
              id,
              {
                author: n == null ? null : prefix + n,
                takenAt: takenAt?.getTime() ?? null,
              },
            ];
          }),
        )
      : undefined;

    dispatch(gallerySetImageIds(ids, authorship));

    if (ids[0] !== undefined) {
      dispatch(galleryRequestImage(ids[0]));
    }
  },
};
