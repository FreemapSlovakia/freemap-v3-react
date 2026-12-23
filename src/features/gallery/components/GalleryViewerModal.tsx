import type { RootState } from '@app/store/store.js';
import { pointToFeature } from '@features/dataViewer/drawingWire.js';
import { dataViewerAddFeatures } from '@features/dataViewer/model/actions.js';
import { ManualHeaderButton } from '@features/documents/components/ManualHeaderButton.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import { MailWatchBell } from '@features/mailWatch/MailWatchBell.js';
import { mapRefocus } from '@features/map/model/actions.js';
import { OpenInExternalAppMenuButton } from '@features/openInExternalApp/components/OpenInExternalAppMenuButton.js';
import { PremiumGem } from '@features/premium/components/PremiumGem.js';
import { useBecomePremium } from '@features/premium/hooks/useBecomePremium.js';
import { isPremium } from '@features/premium/premium.js';
import { usePremiumMessages } from '@features/premium/translations/usePremiumMessages.js';
import { usePlaceName } from '@features/search/hooks/usePlaceName.js';
import {
  getMinWidthForBreakpoint,
  useBreakpointMatches,
} from '@shared/breakpoints.js';
import {
  CommentComposer,
  CommentThread,
  commentLoginToast,
} from '@shared/components/CommentThread.js';
import { HintTooltip } from '@shared/components/HintTooltip.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { useConfirm } from '@shared/components/ModalProvider.js';
import { UserChip } from '@shared/components/UserChip.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useDateTimeFormat } from '@shared/hooks/useDateTimeFormat.js';
import { useNumberFormat } from '@shared/hooks/useNumberFormat.js';
import { useOnline } from '@shared/hooks/useOnline.js';
import { lruSet, lruTrim } from '@shared/lru.js';
import { askBeforeClosing } from '@shared/modalCloseGuard.js';
import 'pannellum';
import 'pannellum/build/pannellum.css';
import { AccountEmailLink } from '@features/auth/components/AccountEmailLink.js';
import { hasRole } from '@features/auth/model/types.js';
import {
  pictureCommentReport,
  pictureReport,
} from '@features/contentReport/model/actions.js';
import { useContentReportMessages } from '@features/contentReport/translations/useContentReportMessages.js';
import { useReportContent } from '@features/contentReport/useReportContent.js';
import { Modal } from '@shared/components/Modal.js';
import {
  type ChangeEvent,
  Fragment,
  type ReactElement,
  type ReactNode,
  type SubmitEvent,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { Alert, Badge, Button, Dropdown, Form, Spinner } from 'react-bootstrap';
import {
  FaCamera,
  FaEllipsisV,
  FaEye,
  FaFlag,
  FaGem,
  FaImage,
  FaMapMarkerAlt,
  FaPencilAlt,
  FaRegDotCircle,
  FaSave,
  FaTimes,
  FaTrash,
  FaUpload,
  FaUser,
} from 'react-icons/fa';
import { RiFullscreenLine } from 'react-icons/ri';
import { SiWikimediacommons } from 'react-icons/si';
import { useDispatch, useStore } from 'react-redux';
import { Rating } from 'react-simple-star-rating';
import { getPhotoLicense, LicenseBadge } from '../licenses.js';
import {
  galleryClear,
  galleryDeleteComment,
  galleryDeletePicture,
  galleryEditComment,
  galleryEditPicture,
  galleryQuickAddTag,
  galleryQuickChangePremium,
  galleryRequestImage,
  gallerySavePicture,
  gallerySetComment,
  gallerySetEditModel,
  gallerySetItemForPositionPicking,
  galleryShowOnTheMap,
  gallerySubmitComment,
  gallerySubmitStars,
  galleryTagsNeeded,
  type Picture,
} from '../model/actions.js';
import { galleryEditChangedSelector } from '../model/selectors.js';
import { pictureIdToPath } from '../pictureIdPath.js';
import { rotateBy, rotationTransform } from '../rotation.js';
import { type TagRef, tagKey, tagRefsOf, tagRelations } from '../tagRefs.js';
import { useGalleryMessages } from '../translations/useGalleryMessages.js';
import {
  fetchWikimediaMeta,
  type WikimediaMeta,
  wikimediaImageUrl,
} from '../wikimediaMeta.js';
import { Azimuth } from './Azimuth.js';
import { GalleryEditForm, type PictureModel } from './GalleryEditForm.js';
import { RecentTags } from './RecentTags.js';
import { TagRelationLine } from './TagRelationLine.js';
import './gallery.css';
import clsx from 'clsx';
import classes from './GalleryViewerModal.module.css';

type Props = { show: boolean };

/**
 * Commons `DateTimeOriginal` is free-form — usually ISO `YYYY-MM-DD`, sometimes
 * raw EXIF `YYYY:MM:DD HH:MM:SS`, sometimes a range ("between 2024 and 2026")
 * that won't match. Parse the leading date (and optional time) by component
 * into a local Date, so date-only and datetime values are consistent (no
 * UTC-vs-local off-by-one) and independent of engine string-parsing quirks.
 * Returns null when it isn't a recognizable date so the caller can show it
 * verbatim.
 */
function parseCommonsDate(value: string | undefined): Date | null {
  const m = value?.match(
    /^(\d{4})[:-](\d{2})[:-](\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/,
  );

  if (!m) {
    return null;
  }

  const [, y, mo, d, h, mi, s] = m;

  const year = Number(y);
  const month = Number(mo);
  const day = Number(d);

  const date = new Date(
    year,
    month - 1,
    day,
    Number(h ?? 0),
    Number(mi ?? 0),
    Number(s ?? 0),
  );

  // Reject zero or out-of-range components that silently roll over into a real
  // Date — e.g. the raw-EXIF null "0000:00:00 00:00:00" or a "2012:00:00" with
  // a zero month/day would otherwise show as "30 Nov 1899". Require the built
  // date's components to round-trip.
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : null;
}

// Cap on cached Commons metadata entries — plenty for instant neighbour
// navigation while bounding memory over a long browsing session.
const COMMONS_CACHE_MAX = 300;

// Max width requested for the windowed (non-fullscreen) Commons image. Snapping
// to the 1920 bucket keeps hi-dpi modals off the heavy, cold-render-prone 3840
// one; fullscreen still rescales up to 3840.
const WINDOWED_MAX_WIDTH = 1920;

// Width asked for when the photo is shared as a file. The largest standard bucket, since a shared
// photo outlives the screen it was shared from — but still a bucket rather than the Commons
// original, which can be tens of megabytes over mobile data.
const SHARED_IMAGE_WIDTH = 3840;

// `Rating` and `Azimuth` size themselves in pixels rather than off the icon
// scale, so the two steps they use are named here: the read-only marks take the
// `.fs-5` step, and a star the user is meant to hit takes the 24px WCAG 2.2
// SC 2.5.8 asks of a target.
const READOUT_STAR_SIZE = 20;
const RATING_STAR_SIZE = 24;

const divider = <span className={clsx('vr mx-2', classes.divider)} />;

// When the API started counting picture views.
const VIEW_COUNT_SINCE = new Date(2026, 10, 15);

// When it started counting views of Wikimedia photos.
const WIKIMEDIA_VIEW_COUNT_SINCE = new Date(2026, 10, 30);

// The flex row's gap already supplies half the spacing.
const rowDivider = <span className="vr mx-1 align-self-center" />;

// A detail's icon and label; below md the label moves into the tooltip. A hint
// is a whole sentence naming the detail, so collapsed it stands in for the label.
function DetailMark({
  icon,
  label,
  hint,
}: {
  icon: ReactNode;
  label: ReactNode;
  hint?: ReactNode;
}) {
  const matches = useBreakpointMatches();

  const hintOnly = hint != null && !matches.md;

  return (
    <LongPressTooltip
      label={hintOnly ? hint : label}
      hint={hintOnly ? undefined : hint}
      breakpoint="md"
      toggleOnClick
    >
      {({ props, labelClassName }) => (
        <span {...props} className="fm-hint-target text-nowrap">
          {icon}
          <span
            className={clsx(labelClassName, 'ms-1', hint != null && 'fm-hint')}
          >
            {label}
          </span>
        </span>
      )}
    </LongPressTooltip>
  );
}

// The photo whose details are on screen, with its Commons metadata if any.
interface ShownDetails {
  image: Picture;
  meta: WikimediaMeta | null;
}

// A premium photo is hidden from all but premium users and its author.
function premiumLocked(
  image: Picture | null,
  user: RootState['auth']['user'],
): boolean {
  return (
    Boolean(image?.premium) && !isPremium(user) && user?.id !== image?.user?.id
  );
}

// The modal content's CSS width by Bootstrap breakpoint (xl / lg / smaller),
// shared by the image-fetch width, the display rescale, and the pano canvas.
function modalContentWidth(): number {
  return window.matchMedia(`(min-width: ${getMinWidthForBreakpoint('xl')}px)`)
    .matches
    ? 1110
    : window.matchMedia(`(min-width: ${getMinWidthForBreakpoint('lg')}px)`)
          .matches
      ? 770
      : 470;
}

/** Insert into the Commons metadata cache, evicting the oldest past the cap. */
function cachePut(
  cache: Map<string, WikimediaMeta | 'error'>,
  key: string,
  value: WikimediaMeta | 'error',
): void {
  lruSet(cache, key, value);

  lruTrim(cache, COMMONS_CACHE_MAX);
}

export default function GalleryViewerModal({ show }: Props): ReactElement {
  const m = useMessages();

  const online = useOnline();

  const prm = usePremiumMessages();

  const gm = useGalleryMessages();

  const dispatch = useDispatch();

  // Read as the click comes: the drawing is nothing this viewer re-renders for.
  const store = useStore<RootState>();

  const confirm = useConfirm();

  const report = useReportContent();

  const crm = useContentReportMessages();

  const imageIds = useAppSelector((state) => state.gallery.imageIds);

  const storedImage = useAppSelector((state) => state.gallery.image);

  const imageFetchFailed = useAppSelector(
    (state) => state.gallery.imageFetchFailed,
  );

  const language = useAppSelector((state) => state.l10n.language);

  // Cache of Commons metadata keyed by `language/pageId`, so navigating to a
  // prefetched neighbour is instant. `'error'` marks a failed fetch; keying by
  // language means switching language just misses the stale entries.
  const commonsCache = useRef(new Map<string, WikimediaMeta | 'error'>());

  // Bumped when a Commons fetch lands in the cache, to re-render off the ref.
  const [, forceCommons] = useReducer((x: number) => x + 1, 0);

  const reduxActiveImageId = useAppSelector(
    (state) => state.gallery.activeImageId,
  );

  const comment = useAppSelector((state) => state.gallery.comment);

  const editModel = useAppSelector((state) => state.gallery.editModel);

  // The comment and the edit are guarded by `GalleryModals`.
  const editChanged = useAppSelector(galleryEditChangedSelector);

  const saveErrors = useAppSelector((state) => state.gallery.saveErrors);

  const user = useAppSelector((state) => state.auth.user);

  const allTags = useAppSelector((state) => state.gallery.tags);

  const [loading, setLoading] = useState(true);

  const [isFullscreen, setIsFullscreen] = useState(false);

  const [imgKey, setImgKey] = useState(0);

  // Of the shown photo, for previewing a pending rotation.
  const [aspect, setAspect] = useState<number | null>(null);

  const [activeImageId, setActiveImageId] = useState<number | null>(null);

  // Gates the "the author won't be notified" hint on Wikimedia photos.
  const [commentFocused, setCommentFocused] = useState(false);

  const fullscreenElement = useRef<HTMLDivElement | null>(null);

  const becomePremium = useBecomePremium();

  const [shown, setShown] = useState<ShownDetails | null>(null);

  if (reduxActiveImageId !== activeImageId) {
    setLoading(true);

    setAspect(null);

    setActiveImageId(reduxActiveImageId);

    setCommentFocused(false);

    if (activeImageId === null) {
      setShown(null);
    }
  }

  // Wikimedia photos have a negative id (internal `-pageId`). Deriving this from
  // the id — not `image.source` — means we know it's a Commons photo before its
  // picture record loads, so we never point <img> at our own server for it (a
  // 404 that would flash a broken image instead of the spinner).
  const liveWikimedia = activeImageId !== null && activeImageId < 0;

  // Commons pageId of the current Wikimedia photo (id = -pageId), or null.
  const wmPageId = liveWikimedia ? -activeImageId : null;

  // Metadata is read from the cache during render, keyed on the id alone — so a
  // prefetched neighbour is shown instantly, without waiting for the Redux
  // picture record to load. The effect below fills the cache and re-renders for
  // ids not yet cached.
  const commonsEntry =
    wmPageId === null
      ? undefined
      : commonsCache.current.get(`${language}/${wmPageId}`);

  const liveMeta =
    commonsEntry && commonsEntry !== 'error' ? commonsEntry : null;

  // Whether the current Wikimedia photo's image/metadata failed to load — so we
  // can show an error instead of an endless spinner.
  const commonsError = commonsEntry === 'error';

  const liveImage = storedImage?.id === activeImageId ? storedImage : null;

  const savedRotations = useAppSelector(
    (state) => state.gallery.savedRotations,
  );

  const saved =
    activeImageId === null ? undefined : savedRotations[activeImageId];

  const [shownSaved, setShownSaved] = useState(saved);

  if (saved !== shownSaved) {
    // The rotated image is on the way; the old one shows turned until it loads.
    if (saved) {
      setLoading(true);
    }

    setShownSaved(saved);
  }

  const previewRotation = rotateBy(
    saved && loading ? saved.rotation : 0,
    editModel?.rotation ?? 0,
  );

  // Own photos carry the pano flag server-side; Commons 360s have no GPano/XMP,
  // so they're detected from their exact 2:1 dimensions in the fetched metadata.
  const pano = liveWikimedia
    ? Boolean(liveMeta?.pano)
    : Boolean(liveImage?.pano);

  const liveDisabledPremium = premiumLocked(liveImage, user);

  // Whether the photo area shows the current photo rather than a spinner.
  const photoShown = !loading || pano || liveDisabledPremium || commonsError;

  // Everything around the photo keeps showing the previous one's details until
  // the new photo is on screen and its record has landed, so it swaps at once.
  const fresh: ShownDetails | null =
    photoShown && liveImage ? { image: liveImage, meta: liveMeta } : null;

  if (fresh && (fresh.image !== shown?.image || fresh.meta !== shown.meta)) {
    setShown(fresh);
  }

  // After a failed fetch the old details must not linger beside this photo.
  const recordPending = !liveImage && !imageFetchFailed;

  const details = fresh ?? (recordPending || !photoShown ? shown : null);

  const image = details?.image ?? null;

  // With no record to show, the header still credits a Commons photo.
  const shownId = details ? details.image.id : activeImageId;

  const isWikimedia = shownId !== null && shownId < 0;

  const commonsMeta = details ? details.meta : liveMeta;

  // Controls act on the stored record, so they're inert while the previous
  // photo's details are on screen.
  const detailsStale = image !== null && image !== liveImage;

  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(document.fullscreenElement === fullscreenElement.current);

      setImgKey((imgKey) => imgKey + 1);
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const handleEditModelChange = useCallback(
    (editModel: PictureModel) => {
      dispatch(gallerySetEditModel(editModel));
    },
    [dispatch],
  );

  const handleIndexChange = useCallback(
    (e: ChangeEvent<HTMLSelectElement>) => {
      if (imageIds) {
        const idx = parseInt(e.currentTarget.value, 10);

        if (Number.isNaN(idx)) {
          throw new Error();
        }

        askBeforeClosing(() => dispatch(galleryRequestImage(imageIds[idx])));
      }
    },
    [dispatch, imageIds],
  );

  const {
    title = '...',
    description,
    createdAt,
    takenAt,
    tags,
    comments,
    rating,
    myStars,
    lat,
    lon,
    azimuth,
  } = image ?? {};

  // New comments here are mailed to the author and earlier commenters, and
  // only to a confirmed address; "known" so a stale user doesn't flash it.
  const missesCommentMail =
    user?.sendGalleryEmails &&
    (!user.email || user.emailVerified === false) &&
    (image?.user?.id === user.id ||
      comments?.some((c) => c.user?.id === user.id) === true);

  // Wikimedia photos carry no server-side title/description; they come from the
  // Commons API fetch instead.
  const displayTitle = isWikimedia ? commonsMeta?.title : title;

  const displayDescription = isWikimedia
    ? commonsMeta?.description
    : description;

  const tagRefs = image ? tagRefsOf(image) : [];

  const hasTags = tagRefs.length > 0;

  // For the tags' hierarchy and synonyms.
  useEffect(() => {
    if (hasTags) {
      dispatch(galleryTagsNeeded());
    }
  }, [dispatch, hasTags]);

  const relations = tagRelations(allTags, language);

  // Labeled in the UI language; the hint: a taxon's Latin name, the tag's
  // hierarchy and synonyms.
  const shownTags = (
    image?.tagList ?? tagRefs.map(({ name }) => ({ name, label: null }))
  ).map((tag) => {
    const latin = 'latin' in tag ? tag.latin : null;

    const relation = 'id' in tag ? relations.get(tag.id) : undefined;

    return {
      key: tagKey(tag),
      label: tag.label || tag.name,
      hint:
        latin || relation ? (
          <>
            {latin && (
              <div>
                <i>{latin}</i>
              </div>
            )}
            {relation && <TagRelationLine relation={relation} />}
          </>
        ) : null,
    };
  });

  const placeName = usePlaceName(
    lat !== undefined && lon !== undefined ? { lat, lon } : null,
    'place',
  );

  const photoLicense = getPhotoLicense(image?.license);

  const countingSince = isWikimedia
    ? WIKIMEDIA_VIEW_COUNT_SINCE
    : VIEW_COUNT_SINCE;

  const viewCountSince =
    createdAt && createdAt > countingSince ? createdAt : countingSince;

  // "Captured on": our photos carry a real Date; Commons gives a free-form
  // string we parse when we can, else show verbatim.
  const capturedDate = isWikimedia
    ? parseCommonsDate(commonsMeta?.dateTime)
    : (takenAt ?? null);

  const capturedRaw =
    isWikimedia && !capturedDate ? commonsMeta?.dateTime : undefined;

  // License badge: our photos always map onto our set; Commons photos only when
  // their license does (by CC components). The displayed name and link use the
  // real (possibly older-version) Commons values.
  const badgeLicense = isWikimedia
    ? commonsMeta?.freemapLicense
    : photoLicense.id;

  const licenseName = isWikimedia
    ? commonsMeta?.license
    : gm?.license.names[photoLicense.id];

  const licenseUrl = isWikimedia ? commonsMeta?.licenseUrl : photoLicense.url;

  const premium = Boolean(image?.premium);

  const disabledPremium = premiumLocked(image, user);

  // The equirectangular image pannellum renders: our own image endpoint, or a
  // width-capped Commons thumbnail (from wikimediaMeta) for a Wikimedia pano.
  const panoUrl = liveWikimedia
    ? liveMeta?.panoUrl
    : `${process.env['API_URL']}/gallery/pictures/${activeImageId}/image`;

  const p = activeImageId !== null && pano && Boolean(panoUrl);

  const panoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!p || !panoRef.current || !panoUrl) {
      return;
    }

    const v = window.pannellum.viewer(panoRef.current, {
      panorama: panoUrl,
      type: 'equirectangular',
      autoLoad: true,
      showControls: false,
      autoRotate: 15,
      autoRotateInactivityDelay: 60000,
    });

    return () => {
      v.destroy();
    };
  }, [p, panoUrl]);

  const handleFullscreen = useCallback(() => {
    if (!document.exitFullscreen || !fullscreenElement.current) {
      // unsupported
    } else if (document.fullscreenElement === fullscreenElement.current) {
      document.exitFullscreen();
    } else {
      fullscreenElement.current.requestFullscreen();
    }
  }, []);

  const canDelete = Boolean(
    image &&
      (hasRole(user, 'galleryModerator') ||
        (!isWikimedia && user?.id === image.user?.id)),
  );

  // Wikimedia photos can't be edited here, only deleted by a moderator.
  const canEdit = canDelete && !isWikimedia;

  // Deletes the stored record, so only when it is the one on screen — also
  // after the prompt, during which the arrow keys still switch photos.
  const handleDelete = useCallback(async () => {
    if (
      canDelete &&
      image &&
      image === liveImage &&
      (await confirm({
        title: gm?.viewer.deleteTitle,
        message: gm?.viewer.deletePrompt(displayTitle),
        confirmLabel: m?.general.delete,
        confirmStyle: 'danger',
      })) &&
      store.getState().gallery.image === image
    ) {
      dispatch(galleryDeletePicture());
    }
  }, [
    dispatch,
    confirm,
    m,
    gm,
    canDelete,
    displayTitle,
    image,
    liveImage,
    store,
  ]);

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if (
        (e.target instanceof HTMLElement &&
          ['input', 'select', 'textarea'].includes(
            e.target.tagName.toLowerCase(),
          )) ||
        e.shiftKey ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey
      ) {
        // nothing
      } else if (e.code === 'KeyF') {
        handleFullscreen();
      } else if (e.code === 'Delete' && online) {
        handleDelete();
      }
    }

    window.addEventListener('keydown', handler);

    return () => window.removeEventListener('keydown', handler);
  }, [handleDelete, handleFullscreen, online]);

  // fullscreen of pano fails when traversing from non-pano picture
  useEffect(() => {
    if (document.exitFullscreen && document.fullscreenElement) {
      document.exitFullscreen();
    }
  }, []);

  const loadCommons = useCallback(
    async (
      pageId: number,
      signal?: AbortSignal,
    ): Promise<WikimediaMeta | null> => {
      const key = `${language}/${pageId}`;

      const cached = commonsCache.current.get(key);

      if (cached) {
        return cached === 'error' ? null : cached;
      }

      // Fetch the base thumbnail at the windowed modal size (not the full
      // window): it's what the modal shows by default and what gets prefetched,
      // and the viewer rescales it up per render for fullscreen. Capped at 1920
      // (a common, fast bucket) so hi-dpi windows don't pull the heavy 3840 one
      // — fullscreen still rescales up to it. Commons rounds up to a bucket.
      const width = Math.min(
        WINDOWED_MAX_WIDTH,
        Math.round((window.devicePixelRatio || 1) * modalContentWidth()),
      );

      const meta = await fetchWikimediaMeta(
        pageId,
        language,
        width,
        signal,
      ).catch(() => null);

      if (!signal?.aborted) {
        cachePut(commonsCache.current, key, meta?.imageUrl ? meta : 'error');
      }

      return meta?.imageUrl ? meta : null;
    },
    [language],
  );

  // For a Wikimedia photo not yet cached, fetch its Commons image + attribution
  // straight from the Commons API into the cache and re-render. Keyed on the id
  // (not the loaded picture record), so it starts as soon as the photo is opened
  // and a prefetched neighbour is already present (rendered instantly above).
  useEffect(() => {
    if (
      wmPageId === null ||
      commonsCache.current.has(`${language}/${wmPageId}`)
    ) {
      return;
    }

    const controller = new AbortController();

    loadCommons(wmPageId, controller.signal).then(() => {
      if (!controller.signal.aborted) {
        forceCommons();
      }
    });

    return () => controller.abort();
  }, [wmPageId, language, loadCommons]);

  const handleSave = useCallback(
    (e: SubmitEvent<HTMLFormElement>) => {
      e.preventDefault();

      // Enter in a field submits the form whatever the Save button says.
      if (!online) {
        return;
      }

      dispatch(gallerySavePicture());
    },
    [dispatch, online],
  );

  const index =
    imageIds && activeImageId !== null ? imageIds.indexOf(activeImageId) : -1;

  const nextImageId = imageIds?.[index + 1];

  const prevImageId = index > 0 ? imageIds?.[index - 1] : null;

  // Prefetch neighbouring Wikimedia photos (metadata + image) so next/prev is
  // instant — mirroring the hidden-<img> prefetch used for gallery photos below.
  useEffect(() => {
    const controller = new AbortController();

    for (const nid of [nextImageId, prevImageId]) {
      if (nid != null && nid < 0) {
        loadCommons(-nid, controller.signal).then((meta) => {
          if (meta?.imageUrl && !controller.signal.aborted) {
            new Image().src = meta.imageUrl;
          }
        });
      }
    }

    return () => controller.abort();
  }, [nextImageId, prevImageId, loadCommons]);

  const dateFormat = useDateTimeFormat({
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const dayFormat = useDateTimeFormat({ dateStyle: 'medium' });

  const numberFormat = useNumberFormat();

  // Device-pixel width of the displayed image: the modal's CSS width by
  // breakpoint (or the full window in fullscreen) times the pixel ratio.
  // Recomputed per render, so toggling fullscreen (which also bumps `imgKey`)
  // re-derives a larger size.
  const displayPixelWidth = () =>
    Math.round(
      window.devicePixelRatio *
        (isFullscreen ? window.innerWidth : modalContentWidth()),
    );

  const getImageUrl = (id: number) =>
    `${process.env['API_URL']}/gallery/pictures/${pictureIdToPath(id)}/image?width=${displayPixelWidth()}` +
    // past the browser's in-memory copy of the unrotated image
    (savedRotations[id] ? `&t=${savedRotations[id].at}` : '') +
    (user ? `&authToken=${encodeURIComponent(user.authToken)}` : '');

  // The displayed image: gallery photos stream from our server; Wikimedia photos
  // come straight from Commons (once their metadata has loaded).
  const mainImageSrc =
    activeImageId === null
      ? undefined
      : liveWikimedia
        ? liveMeta
          ? wikimediaImageUrl(
              liveMeta,
              isFullscreen
                ? displayPixelWidth()
                : Math.min(displayPixelWidth(), WINDOWED_MAX_WIDTH),
            )
          : undefined
        : getImageUrl(activeImageId);

  const handlePositionPick = useCallback(() => {
    dispatch(gallerySetItemForPositionPicking(-1));
  }, [dispatch]);

  const handleStarsChange = useCallback(
    (stars: number) => {
      dispatch(gallerySubmitStars(stars));
    },
    [dispatch],
  );

  const handlePremiumChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      dispatch(galleryQuickChangePremium(e.currentTarget.checked));
    },
    [dispatch],
  );

  const close = useCallback(() => {
    dispatch(galleryClear());
  }, [dispatch]);

  // Leaving the photo drops the comment typed for it.
  const dismiss = () => askBeforeClosing(close);

  const handleTagAdd = (tag: TagRef) => {
    dispatch(galleryQuickAddTag(tag));
  };

  // Fallback Commons file-page link from the shown photo's id (-pageId), for
  // when its metadata failed to load — so the link is never empty.
  const commonsPageUrl = isWikimedia
    ? `https://commons.wikimedia.org/?curid=${-shownId}`
    : undefined;

  // "Open in external app" points at the Commons file page for Wikimedia photos,
  // and at the raw image for gallery photos.
  const publicUrl = isWikimedia
    ? (commonsMeta?.descriptionUrl ?? commonsPageUrl ?? '')
    : `${process.env['API_URL']}/gallery/pictures/${pictureIdToPath(shownId ?? 0)}/image`;

  let url = publicUrl;

  if (!isWikimedia && image?.hmac) {
    url += `?hmac=${encodeURIComponent(image.hmac)}`;
  }

  // What the node JOSM adds says about the place: the photo of it. No name — a
  // photo's title names the picture, not the feature.
  const pointTags = useMemo(
    (): Record<string, string> => (publicUrl ? { image: publicUrl } : {}),
    [publicUrl],
  );

  // What the photo says about the place, for a drawing point copied from it.
  // Read only in a click handler, and `dateFormat` is a fresh object on every
  // render, so there is nothing for a memo to hold on to.
  const photoProps = ((): Record<string, string> => {
    const props: Record<string, string> = {};

    const author = isWikimedia ? commonsMeta?.artist : image?.user?.name;

    if (displayTitle) {
      props['name'] = displayTitle;
    }

    if (displayDescription) {
      props['description'] = displayDescription;
    }

    if (publicUrl) {
      props['image'] = publicUrl;
    }

    if (author) {
      props['author'] = author;
    }

    const captured = capturedDate
      ? dateFormat.format(capturedDate)
      : capturedRaw;

    if (captured) {
      props['captured'] = captured;
    }

    return props;
  })();

  // Sharing the photo as a file rather than as a link, at full size rather than at the size it
  // happens to be displayed. A gallery photo's `url` is already the original; a Wikimedia one's is
  // its Commons file page, so the picture comes from the metadata — asked for at a bucket wide
  // enough to be worth keeping, which `wikimediaImageUrl` caps at the original's own width.
  const shareImageUrl = isWikimedia
    ? commonsMeta
      ? wikimediaImageUrl(commonsMeta, SHARED_IMAGE_WIDTH)
      : undefined
    : url;

  const statusOverlay = commonsError ? (
    <div className="text-center text-body-secondary">
      <FaImage size={48} className="opacity-50" />
      <div>
        <Text m={gm} k="viewer.imageUnavailable" />
      </div>
    </div>
  ) : (
    <Spinner animation="border" role="status" variant="primary" />
  );

  return (
    <Modal
      show={show}
      onHide={close}
      size="xl"
      keyboard={false}
      contentClassName="bg-body-tertiary"
    >
      <Modal.Header closeButton>
        <Modal.Title>
          <FaCamera /> <Text m={gm} k="viewer.title" />{' '}
          {imageIds && (
            <Form.Select
              value={index}
              onChange={handleIndexChange}
              className="w-auto d-inline-block"
              disabled={Boolean(editModel)}
            >
              {imageIds.map((_, i) => (
                <option key={i} value={i}>
                  {i + 1}
                </option>
              ))}
            </Form.Select>
          )}
          {imageIds ? ` / ${imageIds.length} ` : ''}
          {displayTitle && `· ${displayTitle}`}
        </Modal.Title>

        <ManualHeaderButton chapter="photos" />
      </Modal.Header>

      <Modal.Body>
        <div
          ref={fullscreenElement}
          className={clsx(isFullscreen && 'fullscreen')}
        >
          <div className="carousel">
            <div className="carousel-inner">
              <div className="carousel-item active">
                {activeImageId === null ? null : pano ? (
                  <div
                    ref={panoRef}
                    key={`pano-${activeImageId}`}
                    id={String(activeImageId)}
                    style={
                      isFullscreen
                        ? { width: '100dvw', height: '100dvh' }
                        : {
                            height: `${Math.max(window.innerHeight - 400, 300)}px`,
                            width: `${modalContentWidth()}px`,
                          }
                    }
                  />
                ) : liveDisabledPremium ? (
                  <Alert variant="warning" className="text-center mb-0">
                    <Text m={gm} k="viewer.premiumOnly" />

                    {becomePremium && (
                      <>
                        <br />
                        <Button onClick={becomePremium} className="mt-3">
                          <FaGem />
                          <Text m={prm} k="becomePremium" />
                        </Button>
                      </>
                    )}
                  </Alert>
                ) : mainImageSrc ? (
                  <div
                    className={clsx(
                      classes.imageContainer,
                      'position-relative',
                    )}
                    // While loading, the <img> has no intrinsic size yet, so the
                    // fit-content container would collapse to 0 and hide the
                    // centered spinner overlay (margin:auto still centers the
                    // 0-width box, so a min-height is enough to reveal it).
                    style={
                      loading ? { minHeight: 'min(60vh, 400px)' } : undefined
                    }
                  >
                    <img
                      key={imgKey}
                      className={clsx('gallery-image', loading && 'loading')}
                      src={mainImageSrc}
                      alt={displayTitle ?? undefined}
                      style={{
                        transform: aspect
                          ? rotationTransform(previewRotation, aspect)
                          : undefined,
                      }}
                      onLoad={(e) => {
                        setLoading(false);

                        setAspect(
                          e.currentTarget.naturalWidth /
                            e.currentTarget.naturalHeight,
                        );
                      }}
                      onError={() => {
                        setLoading(false);

                        if (wmPageId !== null) {
                          // Mark this Commons photo failed so we show
                          // "unavailable" instead of a perpetual spinner; the
                          // derived commonsError picks it up.
                          cachePut(
                            commonsCache.current,
                            `${language}/${wmPageId}`,
                            'error',
                          );

                          forceCommons();
                        }
                      }}
                    />

                    {(loading || commonsError) && (
                      <div className="position-absolute top-50 start-50 translate-middle">
                        {statusOverlay}
                      </div>
                    )}
                  </div>
                ) : (
                  <div
                    className="d-flex align-items-center justify-content-center"
                    style={{ minHeight: 'min(60vh, 400px)' }}
                  >
                    {statusOverlay}
                  </div>
                )}

                {/* Preload neighbours (own-gallery only — a Wikimedia neighbour's
                    URL isn't known until its Commons metadata is fetched). */}
                {nextImageId != null && nextImageId >= 0 && !loading && (
                  <img
                    key={`next-${imgKey}`}
                    className="d-none"
                    src={getImageUrl(nextImageId)}
                    alt="next"
                  />
                )}

                {prevImageId != null && prevImageId >= 0 && !loading && (
                  <img
                    key={`prev-${imgKey}`}
                    className="d-none"
                    src={getImageUrl(prevImageId)}
                    alt="prev"
                  />
                )}
              </div>
            </div>

            {imageIds && (
              <button
                type="button"
                disabled={Boolean(editModel)}
                className={clsx(
                  'carousel-control-prev',
                  (editModel || index < 1) && 'carousel-control-disabled',
                  pano && 'carousel-control-short',
                )}
                onClick={(e) => {
                  const step = e.shiftKey ? 'prevBatch' : 'prev';

                  askBeforeClosing(() => dispatch(galleryRequestImage(step)));
                }}
              >
                <span className="carousel-control-prev-icon" />
              </button>
            )}

            {imageIds && (
              <button
                type="button"
                disabled={Boolean(editModel)}
                className={clsx(
                  'carousel-control-next',
                  (editModel || index >= imageIds.length - 1) &&
                    'carousel-control-disabled',
                  pano && 'carousel-control-short',
                )}
                onClick={(e) => {
                  const step = e.shiftKey ? 'nextBatch' : 'next';

                  askBeforeClosing(() => dispatch(galleryRequestImage(step)));
                }}
              >
                <span className="carousel-control-next-icon" />
              </button>
            )}
          </div>

          {image && (
            <div className={clsx(classes.footer, 'mt-3')} inert={detailsStale}>
              {isFullscreen && imageIds && (
                <>
                  {`${index + 1} / ${imageIds.length}`}
                  {divider}
                </>
              )}

              {isFullscreen && displayTitle && (
                <>
                  {displayTitle}
                  {divider}
                </>
              )}

              {/* Whoever gets the photo itself; the rest are already reading an
                  alert that says it. */}
              {premium && !disabledPremium && (
                <>
                  <PremiumGem noOffer hint={gm?.viewer.premiumPhoto} />
                  {divider}
                </>
              )}

              {isWikimedia ? (
                <>
                  {commonsMeta?.artist && (
                    <>
                      <FaUser />{' '}
                      {commonsMeta.artistUrl ? (
                        <a
                          href={commonsMeta.artistUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {commonsMeta.artist}
                        </a>
                      ) : (
                        commonsMeta.artist
                      )}
                      {divider}
                    </>
                  )}
                  <SiWikimediacommons />{' '}
                  <a
                    href={commonsMeta?.descriptionUrl ?? commonsPageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Wikimedia Commons
                  </a>
                </>
              ) : image.user ? (
                // Each section is unbreakable, so the line wraps only at dividers.
                <span className="text-nowrap">
                  {/* The upload date hides in a tooltip; the capture date matters more. */}
                  <DetailMark
                    icon={<FaUpload />}
                    label={gm?.viewer.uploadedBy}
                    hint={
                      createdAt &&
                      gm?.viewer.uploadedOn(
                        <b>{dateFormat.format(createdAt)}</b>,
                      )
                    }
                  />{' '}
                  <UserChip user={image.user} />
                </span>
              ) : null}

              {isWikimedia && createdAt && (
                <>
                  {divider}
                  <DetailMark
                    icon={<FaUpload />}
                    label={gm?.viewer.uploadedOn(dateFormat.format(createdAt))}
                  />
                </>
              )}

              {(capturedDate || capturedRaw) && (
                <>
                  {divider}
                  {capturedDate ? (
                    <span className="text-nowrap">
                      <DetailMark
                        icon={<FaCamera />}
                        label={gm?.viewer.capturedOn}
                      />{' '}
                      <b>{dateFormat.format(capturedDate)}</b>
                    </span>
                  ) : (
                    // Commons gives an already-worded, localized phrase for
                    // dates we can't parse ("Taken on 17 May 2012", "Fotené:
                    // 17. mája 2012", "between 2024 and 2026"); show it verbatim
                    // rather than doubling our "Captured on" label onto it.
                    <>
                      <FaCamera />
                      {' '}
                      <b>{capturedRaw}</b>
                    </>
                  )}
                </>
              )}

              {azimuth != null && (
                <>
                  {divider}
                  <Azimuth value={azimuth} size={READOUT_STAR_SIZE} />
                </>
              )}

              {divider}

              <Rating
                className={classes.stars}
                size={READOUT_STAR_SIZE}
                initialValue={rating}
                // Without it a fractional rating fills up to the next whole star.
                allowFraction
                readonly
              />

              {image.viewCount !== undefined && (
                <>
                  {divider}
                  <span className="text-nowrap">
                    <DetailMark
                      icon={<FaEye />}
                      label={gm?.viewer.views}
                      hint={gm?.viewer.viewsSince(
                        dayFormat.format(viewCountSince),
                      )}
                    />{' '}
                    {numberFormat.format(image.viewCount)}
                  </span>
                </>
              )}

              {tags && tags.length > 0 && divider}

              {shownTags.map(({ key, label, hint }) => (
                <Fragment key={key}>
                  {' '}
                  <Badge bg="secondary">
                    <HintTooltip hint={hint}>{label}</HintTooltip>
                  </Badge>
                </Fragment>
              ))}

              {badgeLicense ? (
                <>
                  {divider}
                  <LongPressTooltip
                    label={
                      <>
                        {/* Not a `k` path: the license ids contain dots. */}
                        <Text m={gm}>
                          {(m) => m.license.descriptions[badgeLicense]}
                        </Text>
                        {!isWikimedia &&
                          image.licenseSince &&
                          gm?.license.since && (
                            <>
                              <br />
                              {gm.license.since}{' '}
                              {dateFormat.format(image.licenseSince)}
                            </>
                          )}
                      </>
                    }
                  >
                    {({ props }) => (
                      // A mark's target; no margin to give back, since vertical
                      // padding on an inline box moves nothing.
                      <span {...props} className="fm-hint-target text-nowrap">
                        <LicenseBadge licenseId={badgeLicense} />{' '}
                        <a
                          href={licenseUrl}
                          target="license"
                          rel="noopener noreferrer"
                        >
                          {licenseName}
                        </a>
                      </span>
                    )}
                  </LongPressTooltip>
                </>
              ) : (
                isWikimedia &&
                commonsMeta?.license && (
                  <>
                    {divider}
                    {commonsMeta.licenseUrl ? (
                      <a
                        href={commonsMeta.licenseUrl}
                        target="license"
                        rel="noopener noreferrer"
                      >
                        {commonsMeta.license}
                      </a>
                    ) : (
                      commonsMeta.license
                    )}
                  </>
                )
              )}

              {placeName && (
                <span className={classes.placeName}>
                  {divider}
                  <span className="text-nowrap">
                    <FaMapMarkerAlt /> {placeName}
                  </span>
                </span>
              )}

              {displayDescription && (
                <>
                  {divider}
                  {displayDescription}
                </>
              )}

              {!isFullscreen && editModel && (
                <Form id="gallery-edit-form" onSubmit={handleSave}>
                  <hr />

                  <h5>
                    <Text m={gm} k="viewer.modify" />
                  </h5>

                  <fieldset disabled={!online}>
                    <GalleryEditForm
                      rotatable={!pano}
                      model={editModel}
                      allTags={allTags}
                      errors={saveErrors}
                      onPositionPick={handlePositionPick}
                      onModelChange={handleEditModelChange}
                      showPlaceName
                    />
                  </fieldset>
                </Form>
              )}

              {!isFullscreen && !editModel && !window.fmEmbedded && (
                <>
                  <hr />

                  <div className="d-flex flex-wrap align-items-center column-gap-3 row-gap-1 mb-2">
                    <h5 className="d-flex align-items-center gap-2 mb-0">
                      <Text m={gm} k="viewer.comments" />

                      {shownId !== null && (
                        <MailWatchBell
                          target={isWikimedia ? 'wikimedia' : 'picture'}
                          targetId={Math.abs(shownId)}
                        />
                      )}
                    </h5>

                    {user && (
                      <div className="d-flex gap-1 align-items-center ms-auto">
                        <span className="flex-shrink-0">
                          <Text m={gm} k="viewer.yourRating" />
                        </span>

                        {disabledPremium ? null : (
                          <Rating
                            className={clsx(classes.stars, 'flex-shrink-0')}
                            size={RATING_STAR_SIZE}
                            allowFraction={false}
                            initialValue={myStars ?? 0}
                            // Offline it only shows what the user gave the photo:
                            // a new rating has nowhere to go.
                            readonly={!online}
                            onClick={handleStarsChange}
                          />
                        )}
                      </div>
                    )}
                  </div>

                  <CommentThread
                    // An open edit belongs to its photo.
                    key={activeImageId}
                    comments={comments}
                    ownerKind="picture"
                    ownerId={image?.user?.id ?? null}
                    moderator={hasRole(user, 'galleryModerator')}
                    disabled={disabledPremium || !online}
                    onEdit={(id, comment) =>
                      dispatch(galleryEditComment({ id, comment }))
                    }
                    onDelete={(id) => dispatch(galleryDeleteComment(id))}
                    onReport={(id) =>
                      activeImageId !== null &&
                      report(pictureCommentReport(activeImageId, id))
                    }
                  />

                  {
                    <CommentComposer
                      className={canEdit ? 'mb-3' : 'mb-0'}
                      value={comment}
                      onChange={(text) => dispatch(gallerySetComment(text))}
                      onSubmit={() => dispatch(gallerySubmitComment())}
                      onFocus={() => {
                        setCommentFocused(true);
                      }}
                      onRequireLogin={
                        user ? undefined : () => dispatch(commentLoginToast())
                      }
                      disabled={disabledPremium || !online}
                    >
                      {isWikimedia && commentFocused && (
                        <Alert variant="warning" className="mt-2 mb-0">
                          <SiWikimediacommons />{' '}
                          <Text m={gm} k="viewer.wikimediaCommentNotNotified" />
                        </Alert>
                      )}

                      {missesCommentMail && (
                        <Alert variant="warning" className="mt-2 mb-0">
                          <Text
                            m={gm}
                            k={
                              user?.email
                                ? 'viewer.commentsNotMailed'
                                : 'viewer.commentsNotMailedNoEmail'
                            }
                          />{' '}
                          <AccountEmailLink>
                            <Text
                              m={gm}
                              k={
                                user?.email
                                  ? 'viewer.commentsNotMailedConfirmLink'
                                  : 'viewer.commentsNotMailedLink'
                              }
                            />
                          </AccountEmailLink>
                        </Alert>
                      )}
                    </CommentComposer>
                  }

                  {canEdit && (
                    <div className="d-flex flex-wrap gap-1 align-items-center">
                      <Form.Check
                        id="chk-fast-premium"
                        label={gm?.uploadModal.premium}
                        checked={premium}
                        disabled={!online}
                        onChange={handlePremiumChange}
                      />

                      {tags && online && (
                        <RecentTags
                          existingTags={tagRefs}
                          onAdd={handleTagAdd}
                          prefix={rowDivider}
                        />
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </Modal.Body>

      <Modal.Footer>
        {canEdit &&
          (editModel ? (
            <Button
              variant="primary"
              type="submit"
              form="gallery-edit-form"
              disabled={!online}
            >
              <FaSave />
              <Text k="general.save" />
            </Button>
          ) : (
            <LongPressTooltip breakpoint="sm" label={m?.general.modify} kbd="m">
              {({ label, labelClassName, props }) => (
                <Button
                  variant="secondary"
                  disabled={!online}
                  inert={detailsStale}
                  onClick={() => {
                    dispatch(galleryEditPicture());
                  }}
                  {...props}
                >
                  <FaPencilAlt />

                  <span className={labelClassName}> {label}</span>
                </Button>
              )}
            </LongPressTooltip>
          ))}

        {canDelete && (
          <LongPressTooltip breakpoint="sm" label={m?.general.delete}>
            {({ label, labelClassName, props }) => (
              <Button
                onClick={handleDelete}
                variant="danger"
                disabled={!online}
                inert={detailsStale}
                {...props}
              >
                <FaTrash />
                <span className={labelClassName}> {label}</span> <kbd>Del</kbd>
              </Button>
            )}
          </LongPressTooltip>
        )}

        {!editModel && (
          <>
            <LongPressTooltip
              breakpoint="md"
              label={gm?.viewer.showOnTheMap}
              kbd="s"
            >
              {({ label, labelClassName, props }) => (
                <Button
                  variant="secondary"
                  onClick={() => {
                    dispatch(galleryShowOnTheMap());
                  }}
                  {...props}
                >
                  <FaRegDotCircle />

                  <span className={labelClassName}> {label}</span>
                </Button>
              )}
            </LongPressTooltip>

            {'exitFullscreen' in document && (
              <LongPressTooltip
                breakpoint="md"
                label={m?.general.fullscreen}
                kbd="f"
              >
                {({ label, labelClassName, props }) => (
                  <Button
                    variant="secondary"
                    onClick={handleFullscreen}
                    {...props}
                  >
                    <RiFullscreenLine />

                    <span className={labelClassName}> {label}</span>
                  </Button>
                )}
              </LongPressTooltip>
            )}

            {lat !== undefined && lon !== undefined && (
              <LongPressTooltip breakpoint="md" label={m?.general.actions}>
                {({ label, labelClassName, props }) => (
                  <OpenInExternalAppMenuButton
                    lat={lat}
                    lon={lon}
                    placement="top"
                    includePoint
                    pointTitle={displayTitle ?? undefined}
                    pointTags={pointTags}
                    pointDescription={displayDescription ?? undefined}
                    url={url}
                    imageUrl={shareImageUrl}
                    toggleProps={props}
                    // The viewer gets out of the way of the map that answers.
                    onAct={close}
                    menuItems={
                      !window.fmEmbedded && (
                        <>
                          <Dropdown.Item
                            as="button"
                            onClick={() => {
                              const { color, markerType } =
                                store.getState().drawingSettings.style;

                              dispatch(
                                dataViewerAddFeatures({
                                  features: [
                                    pointToFeature({
                                      coords: { lat, lon },
                                      color,
                                      markerType,
                                      icon: 'fa:camera',
                                      // The title, where there is one; a photo
                                      // without one leaves the point unlabelled
                                      // rather than showing the placeholder.
                                      label: '{p:name}',
                                      props: photoProps,
                                    }),
                                  ],
                                }),
                              );

                              dispatch(mapRefocus({ lat, lon }));

                              close();
                            }}
                          >
                            <FaPencilAlt />
                            <MenuLabel>
                              <Text k="general.copyToDrawing" />
                            </MenuLabel>
                          </Dropdown.Item>

                          {activeImageId !== null &&
                            (isWikimedia || image?.user?.id !== user?.id) && (
                              <Dropdown.Item
                                as="button"
                                disabled={!online}
                                onClick={() =>
                                  report(pictureReport(activeImageId))
                                }
                              >
                                <FaFlag />
                                <MenuLabel>{crm?.report}</MenuLabel>
                              </Dropdown.Item>
                            )}
                        </>
                      )
                    }
                  >
                    <FaEllipsisV />
                    <span className={labelClassName}> {label}</span>
                  </OpenInExternalAppMenuButton>
                )}
              </LongPressTooltip>
            )}
          </>
        )}

        {editModel ? (
          <Button
            variant="dark"
            onClick={() => {
              // Leaving the edit keeps the comment, so only the edit asks.
              if (editChanged) {
                askBeforeClosing(() => dispatch(galleryEditPicture()));
              } else {
                dispatch(galleryEditPicture());
              }
            }}
          >
            <FaTimes />
            <Text k="general.cancel" />
            <kbd>Esc</kbd>
          </Button>
        ) : (
          <LongPressTooltip label={m?.general.close} breakpoint="md" kbd="Esc">
            {({ label, labelClassName, props }) => (
              <Button variant="dark" onClick={dismiss} {...props}>
                <FaTimes />
                <span className={labelClassName}> {label}</span>
              </Button>
            )}
          </LongPressTooltip>
        )}
      </Modal.Footer>
    </Modal>
  );
}
