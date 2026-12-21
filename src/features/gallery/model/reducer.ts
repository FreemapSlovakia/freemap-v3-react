import { clearMapFeatures, setActiveModal } from '@app/store/actions.js';
import { l10nSetLanguage } from '@features/l10n/model/actions.js';
import { createReducer } from '@reduxjs/toolkit';
import {
  parseCoordinates,
  safeParseCoordinates,
} from '@shared/coordinatesParser.js';
import { toDatetimeLocal } from '@shared/dateUtils.js';
import { latLonToString } from '@shared/geoutils.js';
import { mod } from '@shared/mathUtils.js';
import type { LatLon } from '@shared/types/common.js';
import type { PictureModel } from '../components/GalleryEditForm.js';
import { DEFAULT_PHOTO_LICENSE } from '../licenses.js';
import { tagRefsOf } from '../tagRefs.js';
import {
  type GalleryItem,
  type GalleryItemError,
  type GalleryTag,
  type GalleryUser,
  type GalleryValidationError,
  galleryAddItem,
  galleryCancelShowOnTheMap,
  galleryClear,
  galleryConfirmPickedPosition,
  galleryEditPicture,
  galleryMergeItem,
  galleryRemoveDuplicates,
  galleryRemoveItem,
  galleryRequestImage,
  gallerySavePicture,
  gallerySetComment,
  gallerySetEditModel,
  gallerySetImage,
  gallerySetImageFetchFailed,
  gallerySetImageIds,
  gallerySetItemError,
  gallerySetItemForPositionPicking,
  gallerySetLayerDirty,
  gallerySetLicense,
  gallerySetPickingAzimuth,
  gallerySetPickingPosition,
  gallerySetSavedRotation,
  gallerySetTags,
  gallerySetUsers,
  galleryShowOnTheMap,
  galleryTogglePremium,
  galleryToggleShowPreview,
  galleryUpload,
  type ImageAuthorship,
  type Picture,
  type SavedRotation,
} from './actions.js';

export interface GalleryState {
  imageIds: number[] | null;
  /** The listed photos' authors and shooting times, by id. */
  imageAuthorship: Record<number, ImageAuthorship>;
  activeImageId: number | null;
  image: Picture | null;
  // The active photo's record failed to load, rather than being on its way.
  imageFetchFailed: boolean;
  items: GalleryItem[];
  pickingPositionForId: number | null;
  pickingPosition: LatLon | null;
  pickingAzimuth: number | null;
  showPreview: boolean;
  uploadingId: number | null;
  tags: GalleryTag[];
  /** The language of the `tags`' labels; null until loaded. */
  tagsLanguage: string | null;
  users: GalleryUser[];
  dirtySeq: number;
  comment: string;
  editModel: PictureModel | null;
  /** `editModel` as the edit opened, for its unsaved changes. */
  editSeed: PictureModel | null;
  /** Photos rotated this session, by id; their image URLs skip the browser's copy. */
  savedRotations: Record<number, SavedRotation>;
  showPosition: boolean;
  language: string;
  saveErrors: GalleryItemError[];
}

export const galleryInitialState: GalleryState = {
  imageIds: null,
  imageAuthorship: {},
  activeImageId: null,
  image: null,
  imageFetchFailed: false,

  items: [],
  pickingPositionForId: null,
  pickingPosition: null,
  pickingAzimuth: null,
  showPreview: false,

  uploadingId: null,

  tags: [],
  tagsLanguage: null,
  users: [],

  dirtySeq: 0,
  comment: '',

  editModel: null,
  editSeed: null,
  savedRotations: {},
  saveErrors: [],
  showPosition: false,
  language: 'en-US', // TODO this is hack so that setLanguage will change it in any case on load (eg. to 'en')
};

/** The viewer's own fields, as when no photo is open. */
const closedViewer = {
  imageIds: null,
  imageAuthorship: {},
  image: null,
  imageFetchFailed: false,
  activeImageId: null,
  editModel: null,
  // Closing asks first when one is typed (`galleryInputPendingSelector`).
  comment: '',
} satisfies Partial<GalleryState>;

const BATCH_GAP_MS = 24 * 60 * 60 * 1000;

/**
 * The index past the batch at `index`, stepping by `dir`: neighbouring photos
 * by one author, each shot at most a day from the batch's last dated one.
 */
function batchEnd(
  ids: number[],
  authorship: Record<number, ImageAuthorship>,
  index: number,
  dir: 1 | -1,
) {
  const author = authorship[ids[index]]?.author;

  let takenAt = authorship[ids[index]]?.takenAt ?? null;

  let i = index + dir;

  for (; author && ids[i] !== undefined; i += dir) {
    const a = authorship[ids[i]];

    if (
      a?.author !== author ||
      (a.takenAt !== null &&
        takenAt !== null &&
        Math.abs(a.takenAt - takenAt) > BATCH_GAP_MS)
    ) {
      break;
    }

    takenAt = a.takenAt ?? takenAt;
  }

  return i;
}

export const galleryReducer = createReducer(galleryInitialState, (builder) =>
  builder
    .addCase(clearMapFeatures, (state) => ({
      ...galleryInitialState,
      // `dirtySeq` is a render counter, not a pref; carry it across a clear.
      dirtySeq: state.dirtySeq,
      savedRotations: state.savedRotations,
    }))
    .addCase(gallerySetImageIds, (state, action) => ({
      ...state,
      imageIds: action.payload.ids,
      imageAuthorship: action.payload.authorship,
    }))
    .addCase(galleryClear, (state) => ({ ...state, ...closedViewer }))
    .addCase(gallerySetImage, (state, action) => ({
      ...state,
      image: action.payload,
      imageFetchFailed: false,
      editModel: null,
    }))
    .addCase(gallerySetImageFetchFailed, (state) => {
      state.imageFetchFailed = true;
    })
    .addCase(galleryRequestImage, (state, action) => {
      const set = (activeImageId: number) => {
        const same = activeImageId === state.activeImageId;

        Object.assign(state, {
          activeImageId,
          // Another photo's record must not stay on screen if the fetch fails.
          // A re-fetch of the same photo (after a rating, a tag) keeps it until
          // the fresh one lands, and the comment being typed.
          image: same ? state.image : null,
          imageFetchFailed: false,
          comment: same ? state.comment : '',
          editModel: null,
        });
      };

      if (typeof action.payload === 'number') {
        set(action.payload);

        return;
      }

      const { imageIds, activeImageId, imageAuthorship } = state;

      if (!imageIds || activeImageId === null) {
        return;
      }

      const index = imageIds.indexOf(activeImageId);

      const dir =
        action.payload === 'next' || action.payload === 'nextBatch' ? 1 : -1;

      const target =
        action.payload === 'next' || action.payload === 'prev'
          ? index + dir
          : batchEnd(imageIds, imageAuthorship, index, dir);

      const id = target >= 0 ? imageIds[target] : undefined;

      if (id !== undefined) {
        set(id);
      }
    })
    .addCase(galleryAddItem, (state, action) => {
      state.items.push(action.payload);
    })
    .addCase(galleryRemoveItem, (state, action) => {
      state.items = state.items.filter(({ id }) => action.payload !== id);
    })
    .addCase(galleryRemoveDuplicates, (state) => {
      state.items = state.items.filter((item) => !isRefusedDuplicate(item));
    })
    .addCase(galleryMergeItem, (state, action) => {
      state.items = state.items.map((item) =>
        item.id === action.payload.id ? { ...item, ...action.payload } : item,
      );
    })
    .addCase(gallerySetItemError, (state, action) => {
      const item = state.items.find((item) => item.id === action.payload.id);

      if (item) {
        item.errors = [action.payload.error];
      }
    })
    .addCase(gallerySetPickingPosition, (state, action) => {
      state.pickingPosition = action.payload;
    })
    .addCase(gallerySetPickingAzimuth, (state, action) => {
      state.pickingAzimuth = action.payload;
    })
    .addCase(galleryConfirmPickedPosition, (state) => {
      // Rounded to the tenth the field takes: the modulo leaves float noise.
      const azimuth =
        state.pickingAzimuth === null
          ? null
          : (Math.round(mod(state.pickingAzimuth, 360) * 10) / 10) % 360;

      if (state.pickingPositionForId === -1) {
        // the edit form can be dropped mid-picking (a newly loaded image resets
        // it) — then there is nothing to write the position into
        if (state.editModel) {
          state.editModel.dirtyPosition = state.pickingPosition
            ? latLonToString(state.pickingPosition, state.language)
            : state.editModel.dirtyPosition; // TODO language

          state.editModel.azimuth = azimuth === null ? '' : String(azimuth);
        }
      } else {
        const item = state.items.find(
          (item) => item.id === state.pickingPositionForId,
        );

        if (item) {
          item.dirtyPosition = state.pickingPosition
            ? latLonToString(state.pickingPosition, state.language)
            : '';

          item.azimuth = azimuth;
        }
      }

      state.pickingPositionForId = null;

      state.pickingPosition = null;

      state.pickingAzimuth = null;
    })
    .addCase(gallerySetItemForPositionPicking, (state, action) => {
      state.pickingPositionForId = action.payload;

      const item =
        typeof action.payload === 'number' && action.payload !== -1
          ? state.items.find(({ id }) => id === action.payload)
          : undefined;

      const azimuth =
        action.payload === -1
          ? parseFloat(state.editModel?.azimuth ?? '')
          : (item?.azimuth ?? Number.NaN);

      state.pickingAzimuth = Number.isNaN(azimuth) ? null : azimuth;

      state.pickingPosition =
        action.payload === -1
          ? state.editModel
            ? safeParseCoordinates(state.editModel.dirtyPosition)
            : null
          : typeof action.payload === 'number'
            ? item
              ? safeParseCoordinates(item.dirtyPosition)
              : null
            : null;
    })
    .addCase(galleryUpload, (state) => {
      // Validated at every step, so an item added or edited mid-batch can't go up
      // unchecked; a server error sticks until the next batch, or it'd retry forever.
      const items = state.items.map((item) => {
        if (
          state.uploadingId !== null &&
          item.errors?.some((error) => error.startsWith('~'))
        ) {
          return item;
        }

        const errors = getErrors(item);

        // unchanged items keep their identity, so their rows don't re-render
        return item.errors?.length === errors.length &&
          errors.every((error, i) => item.errors?.[i] === error)
          ? item
          : { ...item, errors };
      });

      const next = items.find(
        (item) =>
          (!item.errors || item.errors.length === 0) &&
          !isRefusedDuplicate(item),
      );

      state.items = items;

      state.uploadingId = next ? next.id : null;
    })
    .addCase(gallerySetTags, (state, action) => {
      state.tags = action.payload.tags;

      state.tagsLanguage = action.payload.language;
    })
    .addCase(gallerySetUsers, (state, action) => {
      state.users = action.payload;
    })
    .addCase(gallerySetLayerDirty, (state) => {
      state.dirtySeq = state.dirtySeq + 1;
    })
    .addCase(gallerySetComment, (state, action) => {
      state.comment = action.payload;
    })
    .addCase(setActiveModal, (state, action) => {
      if (action.payload === null) {
        state.items = [];

        state.uploadingId = null;

        state.pickingPositionForId = null;
      } else {
        // The viewer is a modal too, and `show=` names only one: what opens
        // replaces it, with the overlays the viewer had put the map in.
        Object.assign(state, closedViewer);

        state.showPosition = false;

        if (state.pickingPositionForId === -1) {
          state.pickingPositionForId = null;
        }
      }
    })
    .addCase(galleryEditPicture, (state) => {
      if (!state.editModel && !state.image) {
        return;
      }

      const position = state.image
        ? { lat: state.image.lat, lon: state.image.lon }
        : null;

      state.editModel = state.editModel
        ? null
        : {
            title: state.image?.title ?? '',
            description: state.image?.description ?? '',
            takenAt: !state.image
              ? ''
              : state.image.takenAt
                ? toDatetimeLocal(state.image.takenAt)
                : '',
            tags: state.image ? tagRefsOf(state.image) : [],
            dirtyPosition: position
              ? latLonToString(position, state.language)
              : '',
            azimuth:
              typeof state.image?.azimuth === 'number'
                ? String(state.image.azimuth)
                : '',
            premium: Boolean(state.image?.premium),
            license: state.image?.license ?? DEFAULT_PHOTO_LICENSE,
            rotation: 0,
          };

      // A copy, not the same object: the edit is changed in place.
      state.editSeed = state.editModel && {
        ...state.editModel,
        tags: state.editModel.tags.map((tag) => ({ ...tag })),
      };
    })
    .addCase(gallerySetEditModel, (state, action) => {
      state.editModel = action.payload;
    })
    .addCase(gallerySetSavedRotation, (state, action) => {
      const { id, ...saved } = action.payload;

      state.savedRotations[id] = saved;
    })
    .addCase(galleryShowOnTheMap, (state) => {
      state.showPosition = true;
    })
    .addCase(galleryCancelShowOnTheMap, (state) => {
      state.showPosition = false;
    })
    .addCase(galleryToggleShowPreview, (state) => {
      state.showPreview = !state.showPreview;
    })
    .addCase(galleryTogglePremium, (state, action) => {
      for (const item of state.items) {
        item.premium = action.payload;
      }
    })
    .addCase(gallerySetLicense, (state, action) => {
      for (const item of state.items) {
        item.license = action.payload;
      }
    })
    .addCase(l10nSetLanguage, (state, action) => {
      state.language = action.payload;
    })
    .addCase(gallerySavePicture, (state) => {
      state.saveErrors = state.editModel ? getErrors(state.editModel) : [];
    }),
);

export function isRefusedDuplicate(item: GalleryItem) {
  return Boolean(item.duplicates?.length) && !item.allowDuplicate;
}

function getErrors(item: GalleryItem | PictureModel) {
  const errors: GalleryValidationError[] = [];

  if (!item.dirtyPosition) {
    errors.push('missingPositionError');
  } else {
    try {
      parseCoordinates(item.dirtyPosition);
    } catch {
      errors.push('invalidPositionError');
    }
  }

  if (
    (item.takenAt instanceof Date && Number.isNaN(item.takenAt.getTime())) ||
    (item.takenAt &&
      typeof item.takenAt === 'string' &&
      Number.isNaN(new Date(item.takenAt).getTime()))
  ) {
    errors.push('invalidTakenAt');
  }

  return errors;
}
