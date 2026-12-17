import { useDocumentTitle } from '@app/hooks/useDocumentTitle.js';
import {
  locationSetHeadingSource,
  locationSetShowBearingLine,
  saveSettings,
  setActiveModal,
} from '@app/store/actions.js';
import { MIN_MAX_ZOOM } from '@features/auth/model/types.js';
import { ManualHeaderButton } from '@features/documents/components/ManualHeaderButton.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import { isCompassSupported } from '@features/location/compass.js';
import { ensureCompassPermission } from '@features/location/ensureCompassPermission.js';
import { locationSettingsInitialState } from '@features/location/model/settingsReducer.js';
import { mapSetLocalPrefs } from '@features/map/model/actions.js';
import { mapInitialState } from '@features/map/model/reducer.js';
import { rasterFeatureScale } from '@features/map/tileScale.js';
import {
  FitButtonGroup,
  FitToggleButtonGroup,
} from '@shared/components/FitButtonGroup.js';
import {
  FmDismissButton,
  FmFooterButton,
  FmModalFooter,
} from '@shared/components/FmModalFooter.js';
import { HintMark } from '@shared/components/HintMark.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import { Modal } from '@shared/components/Modal.js';
import { OfflineBadge } from '@shared/components/OfflineBadge.js';
import { ResetToDefaultsButton } from '@shared/components/ResetToDefaultsButton.js';
import { RgbaColorPicker } from '@shared/components/RgbaColorPicker.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useCanSaveSettings } from '@shared/hooks/useCanSaveSettings.js';
import { useDirtyForm } from '@shared/hooks/useDirtyForm.js';
import { useNumberFormat } from '@shared/hooks/useNumberFormat.js';
import { LABEL_LANGUAGES } from '@shared/labelLanguages.js';
import { isInvalidInt } from '@shared/numberValidator.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import {
  type ChangeEvent,
  type ReactElement,
  type SubmitEvent,
  useCallback,
  useMemo,
  useState,
} from 'react';
import { Form, ToggleButton } from 'react-bootstrap';
import { FaCheck, FaSlidersH } from 'react-icons/fa';
import { useDispatch } from 'react-redux';

// The zoom grid a gesture can settle on. Finer than a
// quarter is not offered: the zoom is shared to two decimals, and the labels
// stop being readable as fractions.
const ZOOM_SNAPS = [
  { value: '1', label: '1' },
  { value: '0.5', label: '½' },
  { value: '0.25', label: '¼' },
  // No grid at all, so it is worded rather than numbered.
  { value: '0', label: undefined },
] as const;

/** The label language's `<select>` value for the places' own names. */
const LOCAL = 'local';

const labelLanguageValue = (languages: string[] | null) =>
  languages ? (languages[0] ?? LOCAL) : '';

type Props = { show: boolean };

export default function MapPreferencesModal({ show }: Props): ReactElement {
  const m = useMessages();

  const canSaveSettings = useCanSaveSettings();

  const dispatch = useDispatch();

  const initialMaxZoom = useAppSelector((state) => String(state.map.maxZoom));

  const initialResolutionScale = useAppSelector((state) =>
    state.map.resolutionScale === null ? '' : String(state.map.resolutionScale),
  );

  const initialFeatureScale = useAppSelector((state) =>
    String(state.map.featureScale),
  );

  const [maxZoom, setMaxZoom] = useState(initialMaxZoom);

  const [resolutionScale, setResolutionScale] = useState(
    initialResolutionScale,
  );

  const [featureScale, setFeatureScale] = useState(initialFeatureScale);

  const nf = useNumberFormat({ maximumFractionDigits: 1 });

  const initialZoomSnap = useAppSelector((state) => String(state.map.zoomSnap));

  const [zoomSnap, setZoomSnap] = useState(initialZoomSnap);

  const initialDragRotation = useAppSelector((state) => state.map.dragRotation);

  const [dragRotation, setDragRotation] = useState(initialDragRotation);

  const initialPixelExact = useAppSelector((state) => state.map.pixelExact);

  const [pixelExact, setPixelExact] = useState(initialPixelExact);

  // The globe zooms freely; set in the 3D button's menu.
  const globe = useAppSelector((state) => state.map.globe);

  const initialBackground = useAppSelector(
    (state) => state.map.backgroundColor,
  );

  const [background, setBackground] = useState(initialBackground);

  const initialCheckerboard = useAppSelector(
    (state) => state.map.backgroundCheckerboard,
  );

  const [checkerboard, setCheckerboard] = useState(initialCheckerboard);

  const initialLabelLanguage = useAppSelector((state) =>
    labelLanguageValue(state.map.labelLanguages),
  );

  const [labelLanguage, setLabelLanguage] = useState(initialLabelLanguage);

  const initialLabelLatin = useAppSelector((state) => state.map.labelLatin);

  const [labelLatin, setLabelLatin] = useState(initialLabelLatin);

  const initialLabelLocal = useAppSelector((state) => state.map.labelLocal);

  const [labelLocal, setLabelLocal] = useState(initialLabelLocal);

  const language = useAppSelector((state) => state.l10n.language);

  const labelLanguages = useMemo(() => {
    const names = new Intl.DisplayNames(language, { type: 'language' });

    return LABEL_LANGUAGES.map((code) => ({
      code,
      name: names.of(code) ?? code,
    })).sort((a, b) => a.name.localeCompare(b.name, language));
  }, [language]);

  const initialHeadingSource = useAppSelector(
    (state) => state.locationSettings.headingSource,
  );

  const [headingSource, setHeadingSource] = useState(initialHeadingSource);

  const initialShowBearingLine = useAppSelector(
    (state) => state.locationSettings.showBearingLine,
  );

  const [showBearingLine, setShowBearingLine] = useState(
    initialShowBearingLine,
  );

  const invalidMaxZoom = isInvalidInt(maxZoom, false, MIN_MAX_ZOOM, 99);

  useDocumentTitle(show ? m?.mapLayers.preferences : undefined);

  const close = useCallback(() => {
    dispatch(setActiveModal(null));
  }, [dispatch]);

  // Fills the form fields with defaults; the user then applies them with Save
  // (or closes without saving).
  const handleResetDefaults = useCallback(() => {
    // Leave out the one field the form can't write: resetting it would only
    // put back a value Save then fails on.
    if (canSaveSettings) {
      setMaxZoom(String(mapInitialState.maxZoom));
    }

    setResolutionScale(
      mapInitialState.resolutionScale === null
        ? ''
        : String(mapInitialState.resolutionScale),
    );

    setFeatureScale(String(mapInitialState.featureScale));

    setZoomSnap(String(mapInitialState.zoomSnap));

    setDragRotation(mapInitialState.dragRotation);

    setPixelExact(mapInitialState.pixelExact);

    setBackground(mapInitialState.backgroundColor);

    setCheckerboard(mapInitialState.backgroundCheckerboard);

    setLabelLanguage(labelLanguageValue(mapInitialState.labelLanguages));

    setLabelLatin(mapInitialState.labelLatin);

    setLabelLocal(mapInitialState.labelLocal);

    setHeadingSource(locationSettingsInitialState.headingSource);

    setShowBearingLine(locationSettingsInitialState.showBearingLine);
  }, [canSaveSettings]);

  const handleSubmit = (e: SubmitEvent) => {
    e.preventDefault();

    const settings: Parameters<typeof saveSettings>[0]['settings'] = {};

    if (canSaveSettings && maxZoom !== initialMaxZoom) {
      const maxZoomValue = parseInt(maxZoom, 10);

      settings.maxZoom = Number.isNaN(maxZoomValue) ? 20 : maxZoomValue;
    }

    if (
      resolutionScale !== initialResolutionScale ||
      featureScale !== initialFeatureScale ||
      zoomSnap !== initialZoomSnap ||
      dragRotation !== initialDragRotation ||
      pixelExact !== initialPixelExact ||
      background !== initialBackground ||
      checkerboard !== initialCheckerboard ||
      labelLanguage !== initialLabelLanguage ||
      labelLatin !== initialLabelLatin ||
      labelLocal !== initialLabelLocal
    ) {
      dispatch(
        mapSetLocalPrefs({
          resolutionScale:
            resolutionScale === '' ? null : Number(resolutionScale),
          featureScale: Number(featureScale),
          zoomSnap: Number(zoomSnap),
          dragRotation,
          pixelExact,
          backgroundColor: background,
          backgroundCheckerboard: checkerboard,
          labelLanguages:
            labelLanguage === ''
              ? null
              : labelLanguage === LOCAL
                ? []
                : [labelLanguage],
          labelLatin,
          labelLocal,
        }),
      );
    }

    if (dragRotation !== initialDragRotation) {
      trackMatomo(['trackEvent', 'MapSettings', 'dragRotation', dragRotation]);
    }

    if (pixelExact && !initialPixelExact) {
      trackMatomo(['trackEvent', 'MapSettings', 'pixelExact']);
    }

    if (labelLanguage !== initialLabelLanguage) {
      trackMatomo([
        'trackEvent',
        'MapSettings',
        'labelLanguage',
        labelLanguage || 'app',
      ]);
    }

    if (labelLocal && !initialLabelLocal) {
      trackMatomo(['trackEvent', 'MapSettings', 'labelLocal']);
    }

    if (headingSource !== initialHeadingSource) {
      dispatch(locationSetHeadingSource(headingSource));

      // Prompt while the reason for it is still on screen. Reviving an
      // unchanged stored choice cannot happen here — Save is disabled when the
      // form is clean — so the locate button carries that case instead.
      if (headingSource === 'compass') {
        ensureCompassPermission(dispatch);
      }
    }

    if (showBearingLine !== initialShowBearingLine) {
      dispatch(locationSetShowBearingLine(showBearingLine));
    }

    if (Object.keys(settings).length > 0) {
      // saveSettingsProcessor closes the modal on success.
      dispatch(saveSettings({ settings }));
    } else {
      close();
    }
  };

  const handleMaxZoomChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      setMaxZoom(e.currentTarget.value);
    },
    [],
  );

  const handleShowBearingLineChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      setShowBearingLine(e.currentTarget.checked);
    },
    [],
  );

  const dirty =
    maxZoom !== initialMaxZoom ||
    resolutionScale !== initialResolutionScale ||
    featureScale !== initialFeatureScale ||
    zoomSnap !== initialZoomSnap ||
    dragRotation !== initialDragRotation ||
    pixelExact !== initialPixelExact ||
    background !== initialBackground ||
    checkerboard !== initialCheckerboard ||
    labelLanguage !== initialLabelLanguage ||
    labelLatin !== initialLabelLatin ||
    labelLocal !== initialLabelLocal ||
    headingSource !== initialHeadingSource ||
    showBearingLine !== initialShowBearingLine;

  useDirtyForm(dirty);

  // `maxZoom` counts only while it can be written; left out, a signed-in offline
  // user's non-default value would keep the reset button alive forever.
  const atDefault =
    (!canSaveSettings || maxZoom === String(mapInitialState.maxZoom)) &&
    resolutionScale ===
      (mapInitialState.resolutionScale === null
        ? ''
        : String(mapInitialState.resolutionScale)) &&
    featureScale === String(mapInitialState.featureScale) &&
    zoomSnap === String(mapInitialState.zoomSnap) &&
    dragRotation === mapInitialState.dragRotation &&
    pixelExact === mapInitialState.pixelExact &&
    background === mapInitialState.backgroundColor &&
    checkerboard === mapInitialState.backgroundCheckerboard &&
    labelLanguage === labelLanguageValue(mapInitialState.labelLanguages) &&
    labelLatin === mapInitialState.labelLatin &&
    labelLocal === mapInitialState.labelLocal &&
    headingSource === locationSettingsInitialState.headingSource &&
    showBearingLine === locationSettingsInitialState.showBearingLine;

  return (
    <Modal
      show={show}
      onHide={close}
      contentClassName="bg-body-tertiary"
      scrollable
    >
      <form onSubmit={handleSubmit} className="d-contents">
        <Modal.Header closeButton>
          <Modal.Title>
            <FaSlidersH /> <Text k="mapLayers.preferences" />
          </Modal.Title>
          <ManualHeaderButton chapter="maps" />
        </Modal.Header>

        <Modal.Body className="bg-body">
          <fieldset className="mb-3 bg-body-tertiary border rounded p-3">
            <legend>
              <Text k="mapLayers.prefSections.controls" />
            </legend>

            {/* The one preference here kept in the account's settings; the rest
                are this browser's own and save with no connection. */}
            <Form.Group controlId="maxZoom">
              <Form.Label>
                <Text k="mapLayers.maxZoom" />
                <OfflineBadge offline={!canSaveSettings} />
              </Form.Label>

              <Form.Control
                type="number"
                min={MIN_MAX_ZOOM}
                max={99}
                value={maxZoom}
                disabled={!canSaveSettings}
                isInvalid={invalidMaxZoom}
                onChange={handleMaxZoomChange}
              />
            </Form.Group>

            <Form.Group className="mt-3">
              <Form.Label className="d-block">
                <Text k="mapLayers.zoomSnap" />
                <HintMark
                  hint={
                    m &&
                    `${m.mapLayers.zoomSnapHelp} ${m.mapLayers.zoomSnapWhen}`
                  }
                />
              </Form.Label>

              <FitToggleButtonGroup
                type="radio"
                name="zoomSnap"
                value={zoomSnap}
                onChange={setZoomSnap}
              >
                {ZOOM_SNAPS.map(({ value, label }) => (
                  <ToggleButton
                    key={value}
                    id={`zs-${value}`}
                    value={value}
                    variant="outline-primary"
                    // The globe zooms freely.
                    disabled={globe}
                  >
                    {label ?? m?.mapLayers.zoomSnapFree}
                  </ToggleButton>
                ))}
              </FitToggleButtonGroup>
            </Form.Group>

            <Form.Group className="mt-3">
              <Form.Label className="d-block">
                <Text k="mapLayers.dragRotation" />
              </Form.Label>

              <FitButtonGroup>
                {(['linear', 'circular', 'pointer'] as const).map((value) => (
                  <LongPressTooltip
                    key={value}
                    label={m?.mapLayers.dragRotationHints[value]}
                  >
                    {({ props }) => (
                      <ToggleButton
                        id={`dr-${value}`}
                        type="radio"
                        name="dragRotation"
                        variant="outline-primary"
                        value={value}
                        checked={dragRotation === value}
                        onChange={() => setDragRotation(value)}
                        {...props}
                      >
                        <Text k={`mapLayers.dragRotations.${value}`} />
                      </ToggleButton>
                    )}
                  </LongPressTooltip>
                ))}
              </FitButtonGroup>
            </Form.Group>
          </fieldset>

          <fieldset className="mb-3 bg-body-tertiary border rounded p-3">
            <legend>
              <Text k="mapLayers.prefSections.display" />
            </legend>

            <Form.Group>
              <Form.Label className="d-block">
                <Text k="mapLayers.resolutionScale" />
                <HintMark hint={m?.mapLayers.resolutionScaleHelp} />
              </Form.Label>

              <FitToggleButtonGroup
                type="radio"
                name="resolutionScale"
                value={resolutionScale}
                onChange={setResolutionScale}
              >
                <ToggleButton
                  id="rs-auto"
                  value=""
                  variant="outline-primary"
                  disabled={pixelExact}
                >
                  <Text k="mapLayers.resolutionScaleAuto" />
                </ToggleButton>

                {['1', '2', '3', '4'].map((scale) => (
                  <ToggleButton
                    key={scale}
                    id={`rs-${scale}`}
                    value={scale}
                    variant="outline-primary"
                    disabled={pixelExact}
                  >
                    {scale}×
                  </ToggleButton>
                ))}
              </FitToggleButtonGroup>

              <div className="mt-2 d-flex">
                <Form.Check
                  id="chk-pixel-exact"
                  label={m?.mapLayers.pixelExact}
                  checked={pixelExact}
                  onChange={(e) => setPixelExact(e.currentTarget.checked)}
                />

                <HintMark hint={m?.mapLayers.pixelExactHelp} />
              </div>
            </Form.Group>

            <Form.Group className="mt-3">
              <Form.Label className="d-block" htmlFor="feature-scale">
                <Text k="mapLayers.featureScale" />
                <HintMark hint={m?.mapLayers.featureScaleHelp} />
              </Form.Label>

              <Form.Range
                id="feature-scale"
                min={0.5}
                max={4}
                step={0.1}
                value={featureScale}
                onChange={(e) => setFeatureScale(e.currentTarget.value)}
              />

              <div className="d-flex flex-wrap column-gap-3">
                <span>
                  <Text k="mapLayers.featureScaleVector" />{' '}
                  <strong>{nf.format(Number(featureScale))}×</strong>
                </span>

                <span>
                  <Text k="mapLayers.featureScaleRaster" />{' '}
                  <strong>
                    {nf.format(rasterFeatureScale(Number(featureScale)))}×
                  </strong>
                </span>
              </div>
            </Form.Group>

            <Form.Group className="mt-3">
              <Form.Label className="d-block">
                <Text k="mapLayers.background" />
                <HintMark hint={m?.mapLayers.backgroundHelp} />
              </Form.Label>

              <RgbaColorPicker
                alpha={false}
                value={background}
                onChange={setBackground}
              />

              <Form.Check
                className="mt-2"
                id="chk-background-checkerboard"
                label={m?.mapLayers.backgroundCheckerboard}
                checked={checkerboard}
                onChange={(e) => setCheckerboard(e.currentTarget.checked)}
              />
            </Form.Group>
          </fieldset>

          <fieldset className="mb-3 bg-body-tertiary border rounded p-3">
            <legend>
              <Text k="mapLayers.prefSections.labels" />
            </legend>

            <Form.Group>
              <Form.Label htmlFor="label-language">
                <Text k="mapLayers.labels.language" />
                <HintMark hint={m?.mapLayers.labels.languageHelp} />
              </Form.Label>

              <Form.Select
                id="label-language"
                value={labelLanguage}
                onChange={(e) => setLabelLanguage(e.currentTarget.value)}
              >
                <option value="">{m?.mapLayers.labels.app}</option>

                <option value={LOCAL}>{m?.mapLayers.labels.local}</option>

                <hr />

                {labelLanguages.map(({ code, name }) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </Form.Select>

              <div className="mt-2 d-flex">
                <Form.Check
                  id="chk-label-latin"
                  label={m?.mapLayers.labels.latin}
                  checked={labelLatin}
                  disabled={labelLanguage === LOCAL}
                  onChange={(e) => setLabelLatin(e.currentTarget.checked)}
                />

                <HintMark hint={m?.mapLayers.labels.latinHelp} />
              </div>

              <div className="mt-2 d-flex">
                <Form.Check
                  id="chk-label-local"
                  label={m?.mapLayers.labels.both}
                  checked={labelLocal}
                  disabled={labelLanguage === LOCAL}
                  onChange={(e) => setLabelLocal(e.currentTarget.checked)}
                />

                <HintMark hint={m?.mapLayers.labels.bothHelp} />
              </div>
            </Form.Group>
          </fieldset>

          <fieldset className="mb-0 bg-body-tertiary border rounded p-3">
            <legend>
              <Text k="mapLayers.prefSections.location" />
            </legend>

            <Form.Group>
              <Form.Label className="d-block">
                <Text k="main.headingSource" />
                <HintMark hint={m?.main.headingSourceHelp} />
              </Form.Label>

              <FitToggleButtonGroup
                type="radio"
                name="headingSource"
                value={headingSource}
                onChange={setHeadingSource}
              >
                {(['none', 'gps', 'compass'] as const)
                  // No point offering the magnetometer where there is none —
                  // unless it is the stored choice, since dropping the selected
                  // value would leave the group with nothing selected. Keyed on
                  // the stored value, not the live one, or picking another source
                  // would make the option vanish with no way back to it.
                  .filter(
                    (source) =>
                      source !== 'compass' ||
                      isCompassSupported() ||
                      initialHeadingSource === 'compass',
                  )
                  .map((source) => (
                    <ToggleButton
                      key={source}
                      id={`hs-${source}`}
                      value={source}
                      variant="outline-primary"
                    >
                      <Text k={`main.headingSources.${source}`} />
                    </ToggleButton>
                  ))}
              </FitToggleButtonGroup>
            </Form.Group>

            <Form.Group className="mt-3 d-flex">
              <Form.Check
                id="chk-bearing-line"
                label={m?.main.bearingLine}
                checked={showBearingLine}
                onChange={handleShowBearingLineChange}
              />

              <HintMark hint={m?.main.bearingLineHelp} />
            </Form.Group>
          </fieldset>
        </Modal.Body>

        <FmModalFooter>
          <FmFooterButton
            variant="primary"
            type="submit"
            disabled={!dirty || invalidMaxZoom}
            icon={<FaCheck />}
            label={m?.general.save}
          />

          <ResetToDefaultsButton
            onClick={handleResetDefaults}
            disabled={atDefault}
          />

          <FmDismissButton label={m?.general.cancel} onClick={close} />
        </FmModalFooter>
      </form>
    </Modal>
  );
}
