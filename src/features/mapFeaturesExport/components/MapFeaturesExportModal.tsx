import { useDocumentTitle } from '@app/hooks/useDocumentTitle.js';
import { setActiveModal } from '@app/store/actions.js';
import { authWithGarmin } from '@features/auth/model/actions.js';
import { ManualHeaderButton } from '@features/documents/components/ManualHeaderButton.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import { ExperimentalFunction } from '@shared/components/ExperimentalFunction.js';
import { FitButtonGroup } from '@shared/components/FitButtonGroup.js';
import {
  FmDismissButton,
  FmFooterButton,
  FmModalFooter,
} from '@shared/components/FmModalFooter.js';
import { Modal } from '@shared/components/Modal.js';
import { useConfirm } from '@shared/components/ModalProvider.js';
import { OfflineBadge } from '@shared/components/OfflineBadge.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useOnline } from '@shared/hooks/useOnline.js';
import { usePersistentState } from '@shared/hooks/usePersistentState.js';
import type { Position } from 'geojson';
import {
  type ReactElement,
  type SubmitEvent,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Alert, Form, Spinner, ToggleButton } from 'react-bootstrap';
import {
  FaDownload,
  FaDropbox,
  FaFileExport,
  FaGoogle,
  FaShareAlt,
} from 'react-icons/fa';
import { SiGarmin } from 'react-icons/si';
import { useDispatch } from 'react-redux';
import {
  EXPORT_FORMAT_LABELS,
  EXPORT_PROGRESS_ID,
  type Exportable,
  type ExportElevation,
  ExportElevationSchema,
  type ExportTarget,
  ExportTargetSchema,
  type ExportType,
  ExportTypeSchema,
  exportMapFeatures,
} from '../model/actions.js';
import { type ExportFileType, exportShareMode } from '../model/fileTypes.js';
import { useMapFeaturesExportMessages } from '../translations/useMapFeaturesExportMessages.js';
import {
  ExportablesSelector,
  elevationCapabilities,
  exportableDefinitions,
  useAvailableExportables,
  useSelectedExportable,
} from './ExportablesSelector.js';

const garminActivityTypes = [
  ['RUNNING', 'running'],
  ['HIKING', 'hiking'],
  ['OTHER', 'other'],
  ['MOUNTAIN_BIKING', 'mountain_biking'],
  ['TRAIL_RUNNING', 'trailRunning'],
  ['ROAD_CYCLING', 'roadCycling'],
  ['GRAVEL_CYCLING', 'gravelCycling'],
] as const;

type Props = { show: boolean };

// Module scope: an `import()` in the component body stops the React Compiler
// lowering it.
const loadGarminExport = () =>
  import(
    /* webpackChunkName: "garmin-export" */
    '../garminExport.js'
  );

const toExportType = (value: string | null) =>
  ExportTypeSchema.safeParse(value).data ?? 'gpx';

const toExportTarget = (value: string | null) =>
  ExportTargetSchema.safeParse(value).data ?? 'download';

const toExportElevation = (value: string | null) =>
  ExportElevationSchema.safeParse(value).data ?? 'none';

export default function MapFeaturesExportModal({ show }: Props): ReactElement {
  const m = useMessages();

  const online = useOnline();

  const em = useMapFeaturesExportMessages();

  useDocumentTitle(show ? m?.mainMenu.mapFeaturesExport : undefined);

  const dispatch = useDispatch();

  const confirm = useConfirm();

  // Seeded from what the map holds, never from the connection: folding that in
  // would re-seed the checkboxes — losing the user's picks — the moment it
  // changed while the dialog is open.
  const initExportables = useAvailableExportables();

  const selectedExportable = useSelectedExportable();

  const selection = useAppSelector((state) => state.main.selection);

  // The export runs in a processor, so its progress id is what tells the form it
  // is busy — but that id is global and says nothing about who started it, so it
  // only counts once this modal has. Close stays available and abandons the
  // export: one that is filling elevation is aborted outright (`setActiveModal`
  // cancels the request), while one that isn't carries on and lands its file
  // with the modal already gone — and reopening then gives a usable form rather
  // than one inert until that export settles.
  const [exportStarted, setExportStarted] = useState(false);

  const exportInProgress = useAppSelector((state) =>
    state.progress.includes(EXPORT_PROGRESS_ID),
  );

  const exporting = exportStarted && exportInProgress;

  const userHasGarmin = useAppSelector((state) =>
    state.auth.user?.authProviders.includes('garmin'),
  );

  const [exportables, setExportables] = useState<string>('|');

  const [onlySelected, setOnlySelected] = useState(false);

  const [type, , setType] = usePersistentState<ExportType>(
    'fm.exportFeatures.format',
    String,
    toExportType,
  );

  const [target, setTargetValue, setTarget] = usePersistentState<ExportTarget>(
    'fm.exportFeatures.target',
    String,
    toExportTarget,
  );

  const [elevation, , setElevation] = usePersistentState<ExportElevation>(
    'fm.exportFeatures.elevation',
    String,
    toExportElevation,
  );

  const [name, setName] = useState('');

  const [description, setDescription] = useState('');

  const [activity, setActivity] = useState('');

  // Sharing goes through the OS share sheet, which some browsers open for no
  // file at all — so the target is offered per format, and a persisted choice
  // falls back to the download once the current format can't be shared. A KML
  // export packs into a KMZ when it carries marker images, so both have to hold
  // for the answer shown here to match what the export ends up handing over.
  const shareMode = useMemo(() => {
    const outputs: ExportFileType[] = type === 'kml' ? ['kml', 'kmz'] : [type];

    const modes = outputs.map((output) => exportShareMode(output));

    return modes.includes(null)
      ? null
      : modes.includes('text')
        ? 'text'
        : 'native';
  }, [type]);

  const shareable = shareMode !== null;

  useEffect(() => {
    if (target === 'share' && !shareable) {
      setTargetValue('download');
    }
  }, [target, shareable, setTargetValue]);

  // The same for a cloud target the connection has taken away: the file can
  // still be handed to the device, so offer that instead of a dead form.
  useEffect(() => {
    if (!online && target !== 'download' && target !== 'share') {
      setTargetValue('download');
    }
  }, [online, target, setTargetValue]);

  // Elevation-fill capability of the current selection drives the control's
  // state: `canElevate` is false when nothing selected can carry elevation
  // (empty or polygon-only), `hasRecorded` is true when a source may arrive
  // with a real elevation (so "Override all" differs from "Fill missing").
  const selectedExportables = exportables
    .split('|')
    .filter(Boolean) as Exportable[];

  const canElevate = selectedExportables.some(
    (e) => elevationCapabilities[e] !== 'none',
  );

  const hasRecorded = selectedExportables.some(
    (e) => elevationCapabilities[e] === 'recorded',
  );

  // The effective mode, coerced to what the selection supports without
  // clobbering the persisted preference: no elevation at all when nothing can
  // carry it, and "Override all" collapses to "Fill missing" with nothing
  // recorded to override.
  // Filling elevation asks the elevation API for it, so offline the export can
  // only carry what the features already have.
  const effectiveElevation: ExportElevation =
    !canElevate || !online
      ? 'none'
      : !hasRecorded && elevation === 'all'
        ? 'missing'
        : elevation;

  // A download or a share hands the file to the device, so both work offline;
  // the cloud targets upload it.
  const targetOk = (exportTarget: ExportTarget) =>
    online || exportTarget === 'download' || exportTarget === 'share';

  const chosenTargetOk = targetOk(target);

  // The photos of the area are fetched from the gallery as the file is built,
  // so offline that source has nothing to contribute and is left out.
  const pickedExportables = exportables
    .split('|')
    .filter((a) => a && (online || a !== 'pictures')) as Exportable[];

  const runExport = async (e: SubmitEvent) => {
    e.preventDefault();

    // Enter in a field submits the form whatever the button says.
    if (!pickedExportables.length || !chosenTargetOk) {
      return;
    }

    setExportStarted(true);

    const exportAction = exportMapFeatures({
      type,
      exportables: pickedExportables,
      target,
      name: name || undefined,
      description: description || undefined,
      activity: activity || undefined,
      // Garmin course export has its own elevation handling.
      elevation: target === 'garmin' ? undefined : effectiveElevation,
      // Mirrors `effectiveOnlySelected` (declared after this callback);
      // Garmin is gated by target here since it has its own selection.
      only:
        onlySelected && target !== 'garmin' && selectedExportable && selection
          ? selection
          : undefined,
    });

    if (target === 'garmin' && !userHasGarmin) {
      if (
        await confirm({
          message:
            userHasGarmin === false
              ? em?.garmin.connectPrompt
              : em?.garmin.authPrompt,
        })
      ) {
        dispatch(
          authWithGarmin({ connect: true, successAction: exportAction }),
        );
      }
    } else {
      dispatch(exportAction);
    }
  };

  // A share the browser will only take as plain text says so; one it takes as the file it is says
  // nothing.
  const shareNote =
    target === 'share' && shareMode === 'text' ? em?.shareAsText : undefined;

  const isGarmin = target === 'garmin';

  function close() {
    dispatch(setActiveModal(null));
  }

  const handleCheckboxChange = (type: Exportable) => {
    const base = isGarmin ? '|' : exportables;

    setExportables(
      exportables.includes(`|${type}|`)
        ? base.replace(`${type}|`, '')
        : `${base}${type}|`,
    );
  };

  const [garminExportables, setGarminExportables] = useState<
    Partial<Record<Exportable, Position[] | string | null>> | undefined
  >();

  const state = useAppSelector((state) => state); // TODO optimize - return only necessary

  useEffect(() => {
    if (!isGarmin) {
      return;
    }

    loadGarminExport().then((x) =>
      setGarminExportables(
        Object.fromEntries(
          Object.entries(x.getExportables()).map(([exportable, tryExport]) => [
            exportable,
            tryExport(state),
          ]),
        ),
      ),
    );
  }, [state, isGarmin]);

  const garminEnabled = isGarmin
    ? Object.entries(garminExportables ?? [])
        .filter(([, v]) => v && typeof v !== 'string')
        .map(([k]) => k)
    : undefined;

  const garminSingleEnabled =
    garminEnabled?.length === 1
      ? garminEnabled[0]
      : garminEnabled
        ? ''
        : undefined;

  // a selected Garmin option whose preconditions aren't met (e.g. multiple
  // lines) blocks export until resolved
  const garminSelectedError =
    isGarmin &&
    exportableDefinitions.some(
      ([type]) =>
        exportables.includes(`|${type}|`) &&
        typeof garminExportables?.[type] === 'string',
    );

  // Seed the "only selected item" toggle when the selected feature changes: a
  // selectable feature defaults it on, so selecting something then exporting
  // exports just it. Keyed on the selection alone (not the target), so
  // switching targets doesn't clobber the user's manual toggle.
  useEffect(() => {
    setOnlySelected(selectedExportable !== null);
  }, [selectedExportable]);

  // Garmin drives its own single-item selection, so the toggle has no effect
  // there — gate it out of the effective value rather than mutating the toggle.
  const effectiveOnlySelected =
    onlySelected && !isGarmin && selectedExportable !== null;

  useEffect(() => {
    const e =
      garminSingleEnabled !== undefined
        ? garminSingleEnabled
          ? `|${garminSingleEnabled}|`
          : '|'
        : effectiveOnlySelected && selectedExportable
          ? `|${selectedExportable}|`
          : initExportables
            ? initExportables
            : '|';

    setExportables(e);
  }, [
    initExportables,
    garminSingleEnabled,
    effectiveOnlySelected,
    selectedExportable,
  ]);

  return (
    <Modal show={show} onHide={close} size="lg" scrollable>
      <form onSubmit={runExport} className="d-contents">
        <Modal.Header closeButton>
          <Modal.Title>
            <FaFileExport /> <Text k="mainMenu.mapFeaturesExport" />
          </Modal.Title>
          <ManualHeaderButton chapter="tracks" />
        </Modal.Header>

        <Modal.Body>
          <fieldset disabled={exporting}>
            <Alert variant="warning">
              <Text m={em} k="licenseAlert" />
            </Alert>

            <Form.Group controlId="target" className="mb-3">
              <Form.Label>
                <Text m={em} k="target" />
              </Form.Label>

              <div>
                <FitButtonGroup>
                  {ExportTargetSchema.options
                    .filter(
                      (exportTarget) => exportTarget !== 'share' || shareable,
                    )
                    .map((exportTarget) => (
                      <ToggleButton
                        id={exportTarget}
                        key={exportTarget}
                        type="radio"
                        variant="outline-primary"
                        checked={target === exportTarget}
                        value={exportTarget}
                        onChange={setTarget}
                        disabled={!initExportables || !targetOk(exportTarget)}
                      >
                        {
                          {
                            download: (
                              <>
                                <FaDownload />
                                <Text m={em} k="download" />
                              </>
                            ),
                            share: (
                              <>
                                <FaShareAlt />
                                <Text m={em} k="share" />
                              </>
                            ),
                            gdrive: (
                              <>
                                <FaGoogle />
                                Google Drive
                                <OfflineBadge />
                              </>
                            ),
                            dropbox: (
                              <>
                                <FaDropbox />
                                Dropbox
                                <OfflineBadge />
                              </>
                            ),
                            garmin: (
                              <>
                                <SiGarmin
                                  title="Garmin"
                                  className="fm-icon-wordmark"
                                />
                                <ExperimentalFunction />
                                <OfflineBadge />
                              </>
                            ),
                          }[exportTarget]
                        }
                      </ToggleButton>
                    ))}
                </FitButtonGroup>
              </div>

              {shareNote && (
                <Form.Text muted className="d-block mt-1">
                  {shareNote}
                </Form.Text>
              )}
            </Form.Group>

            {isGarmin ? (
              <>
                <Form.Group controlId="courseName" className="mb-3">
                  <Form.Label className="required">
                    <Text m={em} k="garmin.courseName" />
                  </Form.Label>

                  <Form.Control
                    value={name}
                    required
                    onChange={(e) => setName(e.currentTarget.value)}
                  />
                </Form.Group>

                <Form.Group controlId="description" className="mb-3">
                  <Form.Label>
                    <Text m={em} k="garmin.description" />
                  </Form.Label>

                  <Form.Control
                    as="textarea"
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.currentTarget.value)}
                  />
                </Form.Group>

                {/* Too many options with too long labels for a joined group. */}
                <Form.Group controlId="activityType" className="mb-3">
                  <Form.Label className="required">
                    <Text m={em} k="garmin.activityType" />
                  </Form.Label>

                  <Form.Select
                    value={activity}
                    required
                    onChange={(e) => setActivity(e.currentTarget.value)}
                  >
                    <option value="" />

                    {garminActivityTypes.map(([value, labelKey]) => (
                      <option key={value} value={value}>
                        {em?.garmin.at[labelKey]}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </>
            ) : (
              <Form.Group controlId="format" className="mb-3">
                <Form.Label>
                  <Text m={em} k="format" />
                </Form.Label>

                <div>
                  <FitButtonGroup>
                    {ExportTypeSchema.options.map((exportType) => (
                      <ToggleButton
                        id={exportType}
                        key={exportType}
                        type="radio"
                        variant="outline-primary"
                        value={exportType}
                        checked={type === exportType}
                        onChange={setType}
                        disabled={!exportables.length}
                      >
                        {EXPORT_FORMAT_LABELS[exportType]}
                      </ToggleButton>
                    ))}
                  </FitButtonGroup>
                </div>
              </Form.Group>
            )}

            <Form.Group controlId="download" className="mb-3">
              <Form.Label>
                <Text m={em} k="whatTitle" />
              </Form.Label>

              {target === 'garmin' ? (
                <>
                  <div className="d-flex flex-wrap gap-2">
                    {exportableDefinitions
                      .filter(([, , garmin]) => garmin)
                      .map(([type, Icon]) => {
                        const value = garminExportables?.[type];

                        const error =
                          typeof value === 'string' ? value : undefined;

                        const selected = exportables.includes(`|${type}|`);

                        return (
                          <ToggleButton
                            key={type}
                            id={`chk-${type}`}
                            name="exportable"
                            type="radio"
                            variant={
                              selected && error
                                ? 'outline-danger'
                                : 'outline-primary'
                            }
                            value={type}
                            checked={selected}
                            // only truly empty options are unavailable; options
                            // with a problem stay selectable so the reason can be
                            // shown on demand
                            disabled={!value}
                            onChange={() => handleCheckboxChange(type)}
                          >
                            <Icon />
                            <Text m={em} k={`what.${type}`} />
                          </ToggleButton>
                        );
                      })}
                  </div>

                  {exportableDefinitions
                    .filter(
                      ([type, , garmin]) =>
                        garmin &&
                        exportables.includes(`|${type}|`) &&
                        typeof garminExportables?.[type] === 'string',
                    )
                    .map(([type, Icon]) => (
                      <Form.Text
                        key={type}
                        className="d-block text-danger mt-2"
                      >
                        <Icon /> <Text m={em} k={`what.${type}`} />{' '}
                        {garminExportables?.[type] as string}
                      </Form.Text>
                    ))}
                </>
              ) : (
                <>
                  {selectedExportable && (
                    <Form.Check
                      id="onlySelected"
                      className="mb-2"
                      label={em?.onlySelected}
                      checked={onlySelected}
                      onChange={(e) => setOnlySelected(e.currentTarget.checked)}
                    />
                  )}

                  {!effectiveOnlySelected && (
                    <ExportablesSelector
                      value={exportables}
                      available={
                        online
                          ? initExportables
                          : initExportables.replace('pictures|', '')
                      }
                      onChange={setExportables}
                    />
                  )}
                </>
              )}

              {!effectiveOnlySelected && (
                <Form.Text muted className="d-block mt-1">
                  <Text m={em} k="disabledAlert" />
                </Form.Text>
              )}
            </Form.Group>

            {!isGarmin && (
              <Form.Group controlId="elevation" className="mb-3">
                <Form.Label>
                  <Text m={em} k="elevation.label" />
                </Form.Label>

                <div>
                  <FitButtonGroup>
                    {ExportElevationSchema.options.map((option) => (
                      <ToggleButton
                        id={`ele-${option}`}
                        key={option}
                        type="radio"
                        variant="outline-primary"
                        value={option}
                        checked={effectiveElevation === option}
                        onChange={setElevation}
                        // The whole control is off when nothing selected can carry
                        // elevation; "Override all" is off when nothing recorded
                        // can be overridden (it would equal "Fill missing").
                        disabled={
                          !canElevate ||
                          (option !== 'none' && !online) ||
                          (option === 'all' && !hasRecorded)
                        }
                      >
                        <Text m={em} k={`elevation.${option}`} />
                      </ToggleButton>
                    ))}
                  </FitButtonGroup>
                </div>
              </Form.Group>
            )}
          </fieldset>
        </Modal.Body>

        <FmModalFooter>
          <FmFooterButton
            type="submit"
            variant="primary"
            disabled={
              exporting ||
              !chosenTargetOk ||
              !pickedExportables.length ||
              garminSelectedError ||
              (target === 'garmin' && (!name.trim() || !activity))
            }
            icon={
              exporting ? (
                <Spinner as="span" size="sm" role="status" />
              ) : (
                <FaFileExport />
              )
            }
            label={m?.general.export}
          />

          <FmDismissButton label={m?.general.close} onClick={close} />
        </FmModalFooter>
      </form>
    </Modal>
  );
}
