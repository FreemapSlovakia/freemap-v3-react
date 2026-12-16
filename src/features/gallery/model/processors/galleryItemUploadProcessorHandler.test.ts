import { httpRequest } from '@app/httpRequest.js';
import { setActiveModal } from '@app/store/actions.js';
import type { RootState } from '@app/store/store.js';
import type { UnknownAction } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  type GalleryItem,
  galleryAddItem,
  gallerySetLayerDirty,
  galleryUpload,
} from '../actions.js';
import { galleryInitialState, galleryReducer } from '../reducer.js';
import handle from './galleryItemUploadProcessorHandler.js';

vi.mock('@app/httpRequest.js', () => ({
  httpRequest: vi.fn(),
  HttpError: class extends Error {},
}));

/** Runs the handler for each `galleryUpload`, as the middleware does. */
function prepare(count: number) {
  let gallery = galleryInitialState;

  const dispatched: UnknownAction[] = [];

  const dispatch = (action: UnknownAction) => {
    dispatched.push(action);

    gallery = galleryReducer(gallery, action);

    if (galleryUpload.match(action)) {
      void handle({
        getState: () => ({ gallery }) as RootState,
        dispatch,
      } as unknown as Parameters<typeof handle>[0]);
    }

    return action;
  };

  for (let id = 1; id <= count; id++) {
    dispatch(
      galleryAddItem({
        id,
        file: new File([], 'a.jpg'),
        dirtyPosition: '48.5 17.5',
        tags: [],
        errors: [],
      } as unknown as GalleryItem),
    );
  }

  const close = () => dispatch(setActiveModal(null));

  return {
    dispatched,
    close,
    start: async () => {
      dispatch(galleryUpload());

      await vi.waitFor(() =>
        expect(dispatched.some(gallerySetLayerDirty.match)).toBe(true),
      );
    },
  };
}

const toasts = (actions: UnknownAction[]) =>
  actions.filter(({ type }) => type === 'TOASTS_ADD');

describe('galleryItemUploadProcessorHandler', () => {
  beforeEach(() => {
    vi.mocked(httpRequest).mockReset();
  });

  it('tells of success once all are uploaded', async () => {
    vi.mocked(httpRequest).mockResolvedValue(new Response());

    const { start, dispatched } = prepare(2);

    await start();

    expect(httpRequest).toHaveBeenCalledTimes(2);
    expect(toasts(dispatched)).toHaveLength(1);
  });

  it('ends quietly when the dialog is closed, refreshing the map', async () => {
    const { start, close, dispatched } = prepare(3);

    vi.mocked(httpRequest)
      .mockResolvedValueOnce(new Response())
      .mockImplementationOnce(async () => {
        close();

        throw new DOMException('aborted', 'AbortError');
      });

    await start();

    expect(httpRequest).toHaveBeenCalledTimes(2);
    expect(toasts(dispatched)).toHaveLength(0);
    expect(dispatched.at(-1)?.type).toBe(gallerySetLayerDirty.type);
  });
});
