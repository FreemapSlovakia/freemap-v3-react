import { clearMapFeatures, setActiveModal } from '@app/store/actions.js';
import { describe, expect, it } from 'vitest';
import {
  type GalleryItem,
  galleryAddItem,
  galleryMergeItem,
  galleryRemoveDuplicates,
  galleryRemoveItem,
  galleryRequestImage,
  gallerySetItemError,
  galleryTogglePremium,
  galleryUpload,
} from './actions.js';
import { galleryInitialState, galleryReducer } from './reducer.js';

/**
 * Pure reducer tests for the gallery slice — focused on the branchy logic:
 * image navigation, item merge, premium propagation to items, and upload error
 * gating.
 */

// GalleryItem requires a `File`; tests only touch id/premium/errors/position,
// so a minimal cast keeps them readable.
const item = (props: Partial<GalleryItem> & { id: number }): GalleryItem =>
  ({
    title: '',
    description: '',
    tags: [],
    takenAt: null,
    azimuth: null,
    dirtyPosition: '48.5 17.5', // a parseable position → no error by default
    premium: false,
    errors: [],
    ...props,
  }) as GalleryItem;

describe('galleryReducer — galleryRequestImage navigation', () => {
  const base = {
    ...galleryInitialState,
    imageIds: [10, 20, 30],
    activeImageId: 20,
  };

  it('next advances to the following id', () => {
    const next = galleryReducer(base, galleryRequestImage('next'));

    expect(next.activeImageId).toBe(30);
  });

  it('prev moves to the preceding id', () => {
    const next = galleryReducer(base, galleryRequestImage('prev'));

    expect(next.activeImageId).toBe(10);
  });

  it('next at the end is a no-op', () => {
    const state = { ...base, activeImageId: 30 };

    expect(
      galleryReducer(state, galleryRequestImage('next')).activeImageId,
    ).toBe(30);
  });

  it('prev at the start is a no-op', () => {
    const state = { ...base, activeImageId: 10 };

    expect(
      galleryReducer(state, galleryRequestImage('prev')).activeImageId,
    ).toBe(10);
  });

  describe('batch skipping', () => {
    const DAY = 24 * 60 * 60 * 1000;

    const batches = {
      ...galleryInitialState,
      imageIds: [1, 2, 3, 4, 5, 6],
      imageAuthorship: {
        1: { author: 'u1', takenAt: 0 },
        2: { author: 'u7', takenAt: 10 * DAY },
        3: { author: 'u7', takenAt: 10.5 * DAY },
        4: { author: 'u7', takenAt: null },
        5: { author: 'u7', takenAt: 20 * DAY },
        6: { author: null, takenAt: null },
      },
    };

    const step = (activeImageId: number, dir: 'nextBatch' | 'prevBatch') =>
      galleryReducer({ ...batches, activeImageId }, galleryRequestImage(dir))
        .activeImageId;

    it("nextBatch skips the author's photos shot within a day", () => {
      expect(step(2, 'nextBatch')).toBe(5);
    });

    it("prevBatch lands on the previous batch's last photo", () => {
      expect(step(4, 'prevBatch')).toBe(1);
    });

    it('an unknown author is a batch of one', () => {
      expect(step(5, 'nextBatch')).toBe(6);
      expect(step(6, 'nextBatch')).toBe(6);
    });
  });

  it('a numeric payload selects that id directly and clears comment/editModel', () => {
    const state = { ...base, comment: 'hi' };

    const next = galleryReducer(state, galleryRequestImage(99));

    expect(next.activeImageId).toBe(99);
    expect(next.comment).toBe('');
    expect(next.editModel).toBeNull();
  });
});

describe('galleryReducer — items CRUD', () => {
  it('addItem pushes onto the items array', () => {
    const next = galleryReducer(
      galleryInitialState,
      galleryAddItem(item({ id: 1 })),
    );

    expect(next.items.map((i) => i.id)).toEqual([1]);
  });

  it('removeItem drops the matching item', () => {
    const state = {
      ...galleryInitialState,
      items: [item({ id: 1 }), item({ id: 2 })],
    };

    const next = galleryReducer(state, galleryRemoveItem(1));

    expect(next.items.map((i) => i.id)).toEqual([2]);
  });

  it('setItemError attaches the error to the matching item', () => {
    const state = { ...galleryInitialState, items: [item({ id: 1 })] };

    const next = galleryReducer(
      state,
      gallerySetItemError({ id: 1, error: '~boom' }),
    );

    expect(next.items[0].errors).toEqual(['~boom']);
  });
});

describe('galleryReducer — mergeItem', () => {
  it('merges the payload into the matching item', () => {
    const state = {
      ...galleryInitialState,
      items: [item({ id: 1, title: 'a' })],
    };

    const next = galleryReducer(state, galleryMergeItem({ id: 1, title: 'b' }));

    expect(next.items[0].title).toBe('b');
  });
});

describe('galleryReducer — upload error gating', () => {
  it('computes errors then targets the first error-free item', () => {
    const state = {
      ...galleryInitialState,
      uploadingId: null,
      items: [
        item({ id: 1, dirtyPosition: '' }), // missing position → error
        item({ id: 2, dirtyPosition: '48.5 17.5' }), // valid
      ],
    };

    const next = galleryReducer(state, galleryUpload());

    expect(next.items[0].errors).toEqual(['missingPositionError']);
    expect(next.uploadingId).toBe(2); // first item without errors
  });

  it('sets uploadingId null when every item has an error', () => {
    const state = {
      ...galleryInitialState,
      uploadingId: null,
      items: [item({ id: 1, dirtyPosition: '' })],
    };

    const next = galleryReducer(state, galleryUpload());

    expect(next.uploadingId).toBeNull();
  });

  it('validates an item added mid-batch before uploading it', () => {
    const state = {
      ...galleryInitialState,
      uploadingId: 1,
      items: [item({ id: 2, dirtyPosition: '', errors: undefined })],
    };

    const next = galleryReducer(state, galleryUpload());

    expect(next.items[0].errors).toEqual(['missingPositionError']);
    expect(next.uploadingId).toBeNull();
  });

  it('uploads an item whose position was fixed mid-batch', () => {
    const state = {
      ...galleryInitialState,
      uploadingId: 1,
      items: [item({ id: 2, errors: ['missingPositionError'] })],
    };

    const next = galleryReducer(state, galleryUpload());

    expect(next.items[0].errors).toEqual([]);
    expect(next.uploadingId).toBe(2);
  });

  it('keeps a server error mid-batch instead of retrying the item', () => {
    const state = {
      ...galleryInitialState,
      uploadingId: 1,
      items: [item({ id: 2, errors: ['~HTTP 500'] })],
    };

    const next = galleryReducer(state, galleryUpload());

    expect(next.items[0].errors).toEqual(['~HTTP 500']);
    expect(next.uploadingId).toBeNull();
  });
});

describe('galleryReducer — closing the dialog', () => {
  it('drops the items and ends the batch', () => {
    const state = {
      ...galleryInitialState,
      uploadingId: 1,
      items: [item({ id: 1 }), item({ id: 2 })],
    };

    const next = galleryReducer(state, setActiveModal(null));

    expect(next.items).toEqual([]);
    expect(next.uploadingId).toBeNull();
  });
});

describe('galleryReducer — refused duplicates', () => {
  const duplicates = [
    {
      id: 9,
      takenAt: null,
      user: { id: 1, name: 'Somebody', hasPicture: false, premium: false },
    },
  ];

  it('skips them, also in the next batch, unless allowed', () => {
    const state = {
      ...galleryInitialState,
      uploadingId: null,
      items: [
        item({ id: 1, duplicates }),
        item({ id: 2, duplicates, allowDuplicate: true }),
      ],
    };

    const next = galleryReducer(state, galleryUpload());

    expect(next.uploadingId).toBe(2);

    expect(
      galleryReducer(
        galleryReducer(next, galleryRemoveItem(2)),
        galleryUpload(),
      ).uploadingId,
    ).toBeNull();
  });

  it('removes all but the allowed and the other items', () => {
    const state = {
      ...galleryInitialState,
      items: [
        item({ id: 1, duplicates }),
        item({ id: 2, duplicates, allowDuplicate: true }),
        item({ id: 3 }),
      ],
    };

    const next = galleryReducer(state, galleryRemoveDuplicates());

    expect(next.items.map(({ id }) => id)).toEqual([2, 3]);
  });
});

describe('galleryReducer — togglePremium propagates to items', () => {
  it('applies the target premium value to every item', () => {
    const state = {
      ...galleryInitialState,
      items: [item({ id: 1, premium: false }), item({ id: 2, premium: false })],
    };

    const next = galleryReducer(state, galleryTogglePremium(true));

    expect(next.items.every((i) => i.premium)).toBe(true);
  });
});

describe('galleryReducer — resets', () => {
  it('clearMapFeatures resets items but preserves dirtySeq', () => {
    const state = {
      ...galleryInitialState,
      items: [item({ id: 1 })],
      dirtySeq: 7,
    };

    const next = galleryReducer(state, clearMapFeatures());

    expect(next.items).toEqual([]);
    expect(next.dirtySeq).toBe(7);
  });

  it('setActiveModal(null) clears items and the picking target', () => {
    const state = {
      ...galleryInitialState,
      items: [item({ id: 1 })],
      pickingPositionForId: 5,
    };

    const next = galleryReducer(state, setActiveModal(null));

    expect(next.items).toEqual([]);
    expect(next.pickingPositionForId).toBeNull();
  });

  it('a modal opening closes the viewer but keeps the upload items', () => {
    const state = {
      ...galleryInitialState,
      items: [item({ id: 1 })],
      imageIds: [3, 4],
      activeImageId: 3,
    };

    const next = galleryReducer(
      state,
      setActiveModal({ type: 'manual', chapter: 'photos' }),
    );

    expect(next.activeImageId).toBeNull();
    expect(next.imageIds).toBeNull();
    expect(next.items).toHaveLength(1);
  });
});
