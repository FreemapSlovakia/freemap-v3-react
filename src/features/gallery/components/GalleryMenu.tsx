import { saveSettings, setActiveModal } from '@app/store/actions.js';
import { isGalleryFilterEmpty } from '@app/url/mapContentParts.js';
import { useManualAction } from '@features/documents/hooks/useManualAction.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import { mapToggleLayer } from '@features/map/model/actions.js';
import { LEGEND_ITEM } from '@shared/colorizers/components/legendToggleOption.js';
import { Checkbox } from '@shared/components/Checkbox.js';
import { Chord } from '@shared/components/Chord.js';
import { FmDropdownMenu } from '@shared/components/FmDropdownMenu.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import { MenuGutter } from '@shared/components/MenuGutter.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { useConfirm } from '@shared/components/ModalProvider.js';
import { OfflineBadge } from '@shared/components/OfflineBadge.js';
import { OnlineOnlyItem } from '@shared/components/OnlineOnlyItem.js';
import {
  Action,
  ResponsiveActions,
} from '@shared/components/ResponsiveActions.js';
import { SubmenuHeader } from '@shared/components/SubmenuHeader.js';
import { Toolbar } from '@shared/components/Toolbar.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useLayerToolbar } from '@shared/hooks/useLayerToolbar.js';
import { useOnline } from '@shared/hooks/useOnline.js';
import { useScrollClasses } from '@shared/hooks/useScrollClasses.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { useEffect, useState } from 'react';
import { Button, ButtonGroup, ButtonToolbar, Dropdown } from 'react-bootstrap';
import type { IconType } from 'react-icons';
import {
  FaAngleLeft,
  FaAngleRight,
  FaAsterisk,
  FaBan,
  FaCamera,
  FaCog,
  FaCreativeCommons,
  FaDove,
  FaEnvelope,
  FaFilter,
  FaGem,
  FaLeaf,
  FaLocationArrow,
  FaPalette,
  FaRegCheckSquare,
  FaRegComment,
  FaRegImage,
  FaRegImages,
  FaRegSquare,
  FaStar,
  FaTimes,
  FaTrophy,
  FaUpload,
  FaUser,
  FaUserCheck,
} from 'react-icons/fa';
import { FaChevronRight } from 'react-icons/fa6';
import { useDispatch } from 'react-redux';
import {
  type GalleryLicense,
  LicenseBadge,
  PHOTO_LICENSES,
} from '../licenses.js';
import {
  type GalleryColorizeBy,
  GalleryColorizeBySchema,
  type GalleryListOrder,
  galleryAllOfLicense,
  galleryAllPremiumOrFree,
  galleryColorizeBy,
  galleryList,
  galleryToggleDirection,
  galleryToggleLegend,
  galleryToggleThumbnails,
} from '../model/actions.js';
import { useGalleryMessages } from '../translations/useGalleryMessages.js';
import { PictureLegend, pictureLegendApplies } from './PictureLegend.js';

const COLORIZE_ICONS: Record<GalleryColorizeBy, IconType> = {
  mine: FaUserCheck,
  userId: FaUser,
  rating: FaStar,
  takenAt: FaCamera,
  createdAt: FaUpload,
  season: FaLeaf,
  premium: FaGem,
  license: FaCreativeCommons,
};

const LIST_ORDER_ICONS: Record<GalleryListOrder, IconType> = {
  '-createdAt': FaUpload,
  '-takenAt': FaAsterisk,
  '-rating': FaStar,
  '-lastCommentedAt': FaRegComment,
};

export default function GalleryMenu() {
  const sc = useScrollClasses('horizontal');

  const m = useMessages();

  const online = useOnline();

  const gm = useGalleryMessages();

  const dispatch = useDispatch();

  const manualAction = useManualAction();

  const confirm = useConfirm();

  const colorizeBy = useAppSelector(
    (state) => state.gallerySettings.colorizeBy,
  );

  const showDirection = useAppSelector(
    (state) => state.gallerySettings.showDirection,
  );

  const showThumbnails = useAppSelector(
    (state) => state.gallerySettings.showThumbnails,
  );

  const showLegend = useAppSelector(
    (state) => state.gallerySettings.showLegend,
  );

  const sendGalleryEmails = useAppSelector(
    (state) => state.auth.user?.sendGalleryEmails,
  );

  const filterIsActive = useAppSelector(
    (state) => !isGalleryFilterEmpty(state.gallerySettings.filter),
  );

  // Controlled "more" (cog) dropdown, so the license chooser can swap the menu
  // content in place with a back header — the same pattern as the main menu.
  // One tri-state models the whole view; `licenseSubmenu` is only meaningful
  // while the menu is open, so a single value avoids re-coupling two booleans.
  const [moreView, setMoreView] = useState<'closed' | 'root' | 'license'>(
    'closed',
  );

  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (e.code === 'Escape' && moreView !== 'closed') {
        setMoreView(moreView === 'license' ? 'root' : 'closed');

        e.preventDefault();
      }
    }

    window.addEventListener('keydown', handle);

    return () => window.removeEventListener('keydown', handle);
  }, [moreView]);

  const handleMoreSelect = async (eventKey: string | null) => {
    if (!eventKey) {
      return;
    }

    if (eventKey === 'submenu-license') {
      setMoreView('license');

      return;
    }

    if (eventKey === 'submenu-') {
      setMoreView('root');

      return;
    }

    // Every remaining branch is a terminal action that closes the menu.
    setMoreView('closed');

    if (eventKey.startsWith('all-')) {
      if (
        await confirm({
          title: gm?.allMyPhotos.title,
          message:
            eventKey === 'all-premium'
              ? gm?.allMyPhotos.confirmPremium
              : gm?.allMyPhotos.confirmFree,
          icon: eventKey === 'all-premium' ? <FaGem /> : <FaDove />,
          confirmLabel: m?.general.yes,
          cancelLabel: m?.general.no,
        })
      ) {
        dispatch(
          galleryAllPremiumOrFree(eventKey.slice(4) as 'premium' | 'free'),
        );
      }
    } else if (eventKey.startsWith('lic:')) {
      const license = eventKey.slice('lic:'.length) as GalleryLicense;

      if (
        await confirm({
          title: gm?.license.chooseForAll,
          message: gm?.allMyPhotos.confirmLicense(
            gm?.license.names[license] ?? license,
          ),
          icon: <FaCreativeCommons />,
          confirmLabel: m?.general.yes,
          cancelLabel: m?.general.no,
        })
      ) {
        dispatch(galleryAllOfLicense(license));
      }
    } else if (eventKey === 'emails') {
      dispatch(
        saveSettings({
          user: {
            sendGalleryEmails: !sendGalleryEmails,
          },
          // Not from a modal, so none to close.
          keepOpen: true,
        }),
      );
    } else if (eventKey === 'direction') {
      dispatch(galleryToggleDirection());
    } else if (eventKey === 'thumbnails') {
      trackMatomo([
        'trackEvent',
        'Gallery',
        showThumbnails ? 'hideThumbnails' : 'showThumbnails',
      ]);

      dispatch(galleryToggleThumbnails());
    }
  };

  const { shown, hidden, setHidden, collapsible, closable } = useLayerToolbar(
    'fm.galleryMenu.collapsed',
  );

  return (
    <>
      {shown && (
        <div className="fm-ib-scroller fm-ib-scroller-top" ref={sc}>
          <div />

          <Toolbar className="mt-2">
            <ButtonToolbar>
              <LongPressTooltip
                label={m?.tools.photos}
                breakpoint="sm"
                priority={5}
              >
                {({ props, label, labelClassName }) => (
                  <span
                    className="align-self-center d-inline-flex align-items-center gap-2 px-1 py-2 my-n2"
                    {...props}
                  >
                    <FaCamera />
                    <span className={labelClassName}>{label}</span>
                  </span>
                )}
              </LongPressTooltip>

              <OfflineBadge />

              {!hidden && (
                <>
                  {/* An embed has no signed-in visitor to upload as. */}
                  {!window.fmEmbedded && (
                    <LongPressTooltip label={gm?.upload} kbd="p u" priority={4}>
                      {({ props, label, labelClassName }) => (
                        <Button
                          variant="secondary"
                          disabled={!online}
                          onClick={() =>
                            dispatch(setActiveModal({ type: 'gallery-upload' }))
                          }
                          {...props}
                        >
                          <FaUpload />
                          <span className={labelClassName}>{label}</span>
                        </Button>
                      )}
                    </LongPressTooltip>
                  )}

                  <LongPressTooltip label={gm?.filter} kbd="p f" priority={3}>
                    {({ props, label, labelClassName }) => (
                      <Button
                        variant="secondary"
                        onClick={() =>
                          dispatch(setActiveModal({ type: 'gallery-filter' }))
                        }
                        active={filterIsActive}
                        {...props}
                      >
                        <FaFilter />
                        <span className={labelClassName}>{label}</span>
                      </Button>
                    )}
                  </LongPressTooltip>

                  <Dropdown
                    onSelect={(colorizeBy) => {
                      if (colorizeBy === LEGEND_ITEM) {
                        dispatch(galleryToggleLegend());

                        return;
                      }

                      trackMatomo([
                        'trackEvent',
                        'Gallery',
                        'colorize',
                        colorizeBy ?? 'none',
                      ]);

                      dispatch(
                        galleryColorizeBy(
                          colorizeBy === 'none'
                            ? null
                            : (colorizeBy as GalleryColorizeBy),
                        ),
                      );
                    }}
                  >
                    <LongPressTooltip
                      label={colorizeBy ? gm?.c[colorizeBy] : gm?.noColorize}
                      name={gm?.colorizeBy}
                      priority={5}
                    >
                      {({ props, label, labelClassName }) => (
                        <Dropdown.Toggle variant="secondary" {...props}>
                          <FaPalette />
                          <span className={labelClassName}>{label}</span>
                        </Dropdown.Toggle>
                      )}
                    </LongPressTooltip>

                    <FmDropdownMenu>
                      {pictureLegendApplies(colorizeBy) && (
                        <>
                          <Dropdown.Item
                            as="button"
                            eventKey={LEGEND_ITEM}
                            active={showLegend}
                          >
                            {showLegend ? (
                              <FaRegCheckSquare />
                            ) : (
                              <FaRegSquare />
                            )}
                            <MenuLabel>
                              <Text m={gm} k="legend" />
                            </MenuLabel>
                          </Dropdown.Item>

                          <Dropdown.Divider />
                        </>
                      )}

                      <Dropdown.Item
                        as="button"
                        eventKey="none"
                        active={!colorizeBy}
                      >
                        <FaBan />
                        <MenuLabel>
                          <Text m={gm} k="noColorize" />
                        </MenuLabel>
                      </Dropdown.Item>

                      {GalleryColorizeBySchema.options.map((by) => {
                        const Icon = COLORIZE_ICONS[by];

                        return (
                          <Dropdown.Item
                            as="button"
                            eventKey={by}
                            key={by}
                            title={gm?.c[by]}
                            active={colorizeBy === by}
                          >
                            <Icon />
                            <MenuLabel>
                              <Text m={gm} k={`c.${by}`} />
                            </MenuLabel>
                          </Dropdown.Item>
                        );
                      })}
                    </FmDropdownMenu>
                  </Dropdown>

                  <Dropdown
                    onSelect={(listBy) =>
                      dispatch(galleryList(listBy as GalleryListOrder))
                    }
                  >
                    <LongPressTooltip label={gm?.showPhotosFrom} priority={4}>
                      {({ props, label, labelClassName }) => (
                        <Dropdown.Toggle
                          variant="secondary"
                          disabled={!online}
                          {...props}
                        >
                          <FaRegImages />
                          <span className={labelClassName}>{label}</span>
                        </Dropdown.Toggle>
                      )}
                    </LongPressTooltip>

                    <FmDropdownMenu>
                      {(Object.keys(gm?.f ?? {}) as GalleryListOrder[]).map(
                        (key) => {
                          const Icon = LIST_ORDER_ICONS[key];

                          return (
                            <Dropdown.Item key={key} as="button" eventKey={key}>
                              <Icon />
                              <MenuLabel>{gm?.f[key]}</MenuLabel>
                              {key === '-createdAt' && (
                                <MenuGutter>
                                  <Chord command="gallery-list" />
                                </MenuGutter>
                              )}
                            </Dropdown.Item>
                          );
                        },
                      )}
                    </FmDropdownMenu>
                  </Dropdown>

                  <LongPressTooltip
                    label={gm?.stats.leaderboard}
                    kbd="p b"
                    priority={3}
                  >
                    {({ props, label, labelClassName }) => (
                      <Button
                        variant="secondary"
                        disabled={!online}
                        onClick={() =>
                          dispatch(
                            setActiveModal({ type: 'gallery-leaderboard' }),
                          )
                        }
                        {...props}
                      >
                        <FaTrophy />
                        <span className={labelClassName}>{label}</span>
                      </Button>
                    )}
                  </LongPressTooltip>

                  <Dropdown
                    id="more"
                    onSelect={handleMoreSelect}
                    autoClose="outside"
                    show={moreView !== 'closed'}
                    onToggle={(next) => setMoreView(next ? 'root' : 'closed')}
                  >
                    <Dropdown.Toggle variant="secondary">
                      <FaCog />
                    </Dropdown.Toggle>

                    {/* Closing is not a level of its own — it reopens at the root. */}
                    <FmDropdownMenu
                      level={moreView === 'closed' ? 'root' : moreView}
                    >
                      {moreView === 'license' ? (
                        <>
                          <SubmenuHeader
                            icon={<FaCreativeCommons />}
                            title={gm?.license.chooseForAll}
                          />

                          {PHOTO_LICENSES.map(({ id }) => (
                            <OnlineOnlyItem
                              as="button"
                              eventKey={`lic:${id}`}
                              key={id}
                            >
                              <LicenseBadge licenseId={id} />
                              <MenuLabel>
                                {gm?.license.names[id] ?? id}
                              </MenuLabel>
                            </OnlineOnlyItem>
                          ))}
                        </>
                      ) : (
                        <>
                          <Dropdown.Item as="button" eventKey="thumbnails">
                            <Checkbox value={showThumbnails} />
                            <FaRegImage />
                            <MenuLabel>
                              <Text m={gm} k="showThumbnails" />
                            </MenuLabel>
                          </Dropdown.Item>

                          <Dropdown.Item as="button" eventKey="direction">
                            <Checkbox value={showDirection} />
                            <FaLocationArrow />
                            <MenuLabel>
                              <Text m={gm} k="showDirection" />
                            </MenuLabel>
                          </Dropdown.Item>

                          {sendGalleryEmails !== undefined && (
                            <>
                              <OnlineOnlyItem as="button" eventKey="emails">
                                <Checkbox value={sendGalleryEmails} />
                                <FaEnvelope />
                                <MenuLabel>
                                  <Text m={gm} k="sendGalleryEmails" />
                                </MenuLabel>
                              </OnlineOnlyItem>

                              <Dropdown.Divider />

                              <OnlineOnlyItem
                                as="button"
                                eventKey="all-premium"
                              >
                                <FaGem />
                                <MenuLabel>
                                  <Text m={gm} k="allMyPhotos.premium" />
                                </MenuLabel>
                              </OnlineOnlyItem>

                              <OnlineOnlyItem as="button" eventKey="all-free">
                                <FaDove />
                                <MenuLabel>
                                  <Text m={gm} k="allMyPhotos.free" />
                                </MenuLabel>
                              </OnlineOnlyItem>

                              <OnlineOnlyItem
                                as="button"
                                eventKey="submenu-license"
                              >
                                <FaCreativeCommons />
                                <MenuLabel>
                                  <Text m={gm} k="license.chooseForAll" />
                                </MenuLabel>
                                <MenuGutter>
                                  <FaChevronRight />
                                </MenuGutter>
                              </OnlineOnlyItem>
                            </>
                          )}
                        </>
                      )}
                    </FmDropdownMenu>
                  </Dropdown>

                  <ResponsiveActions toggleLabel={m?.general.actions}>
                    {!window.fmEmbedded && (
                      <Action {...manualAction('photos')} />
                    )}
                  </ResponsiveActions>
                </>
              )}

              <ButtonGroup>
                {collapsible && (
                  <LongPressTooltip
                    label={hidden ? m?.general.expand : m?.general.collapse}
                  >
                    {({ props }) => (
                      <Button
                        variant="dark"
                        onClick={() => setHidden((hidden) => !hidden)}
                        {...props}
                      >
                        {hidden ? <FaAngleRight /> : <FaAngleLeft />}
                      </Button>
                    )}
                  </LongPressTooltip>
                )}

                {!hidden && closable && (
                  <LongPressTooltip label={m?.general.close}>
                    {({ props }) => (
                      <Button
                        variant="dark"
                        onClick={() =>
                          dispatch(mapToggleLayer({ type: 'I', enable: false }))
                        }
                        {...props}
                      >
                        <FaTimes />
                      </Button>
                    )}
                  </LongPressTooltip>
                )}
              </ButtonGroup>
            </ButtonToolbar>
          </Toolbar>
        </div>
      )}

      {showLegend && <PictureLegend />}
    </>
  );
}
