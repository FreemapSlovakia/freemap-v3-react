import { useDocumentTitle } from '@app/hooks/useDocumentTitle.js';
import { setActiveModal } from '@app/store/actions.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import {
  FmDismissButton,
  FmFooterButton,
  FmModalFooter,
} from '@shared/components/FmModalFooter.js';
import { Modal } from '@shared/components/Modal.js';
import { RgbaColorPicker } from '@shared/components/RgbaColorPicker.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useDirtyForm, useDirtySince } from '@shared/hooks/useDirtyForm.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { Feature } from 'geojson';
import { type FormEvent, type ReactElement, useMemo, useState } from 'react';
import { Form, Table } from 'react-bootstrap';
import { FaCheck, FaPalette, FaUndo } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { sameValue } from '../drawingWire.js';
import { dataViewerColorizeByProperty } from '../model/actions.js';
import {
  categoryColors,
  categoryKeys,
  defaultCategoryKey,
  frozenColorize,
  type PropertyColorize,
  paletteColor,
} from '../propertyColorize.js';
import { useDataViewerMessages } from '../translations/useDataViewerMessages.js';

type Props = { show: boolean };

const NO_FEATURES: Feature[] = [];

/**
 * The property the features are colored by, and each value's color: edited
 * here, put on the map by Save.
 */
export default function DataViewerColorizeModal({ show }: Props): ReactElement {
  const m = useMessages();

  const tvm = useDataViewerMessages();

  useDocumentTitle(show ? tvm?.propertyColorize.title : undefined);

  const dispatch = useDispatch();

  const features =
    useAppSelector((state) => state.trackViewer.trackGeojson?.features) ??
    NO_FEATURES;

  const saved = useAppSelector((state) => state.trackViewer.colorizeByProperty);

  const importSourceKey = useAppSelector(
    (state) => state.trackViewerSettings.importSourceKey,
  );

  // The coloring in use, else one by the property offered first.
  const [draft, setDraft] = useState<PropertyColorize | undefined>(() => {
    if (saved) {
      return saved;
    }

    const key = defaultCategoryKey(features, importSourceKey);

    return key === undefined ? undefined : frozenColorize(features, key);
  });

  // Saveable also when only suggested; worth a "discard?" only once edited.
  const dirty = Boolean(draft) && !sameValue(draft, saved);

  useDirtyForm(useDirtySince(draft));

  const keys = useMemo(() => categoryKeys(features), [features]);

  const colors = useMemo(
    () => (draft ? [...categoryColors(features, draft)] : []),
    [features, draft],
  );

  // Already what Reset gives: the palette's colors in the values' order.
  const isFresh = colors.every(([, color], i) => color === paletteColor(i));

  const close = () => {
    dispatch(setActiveModal(null));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!draft) {
      return;
    }

    if (!saved) {
      trackMatomo(['trackEvent', 'TrackViewer', 'colorize', 'property']);
    }

    dispatch(dataViewerColorizeByProperty(draft));

    close();
  };

  return (
    <Modal show={show} onHide={close} scrollable>
      <form onSubmit={handleSubmit} className="d-contents">
        <Modal.Header closeButton>
          <Modal.Title>
            <FaPalette /> {tvm?.propertyColorize.title}
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <Form.Group controlId="colorize-property" className="mb-3">
            <Form.Label>{tvm?.propertyColorize.property}</Form.Label>

            <Form.Select
              value={draft?.key ?? ''}
              onChange={(e) =>
                setDraft(frozenColorize(features, e.currentTarget.value))
              }
            >
              {/* With none chosen, an empty row: the first key would show as
                  chosen and picking it would change nothing. */}
              {!draft && <option value="" disabled />}

              {/* A key no feature has any more stays pickable, as the one in use. */}
              {draft && !keys.includes(draft.key) && (
                <option value={draft.key}>{draft.key}</option>
              )}

              {keys.map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </Form.Select>
          </Form.Group>

          {draft && colors.length > 0 && (
            <Table size="sm" className="align-middle mb-0">
              <thead>
                <tr>
                  <th>{tvm?.propertyColorize.value}</th>
                  <th />
                </tr>
              </thead>

              <tbody>
                {colors.map(([value, color]) => (
                  <tr key={value}>
                    <td className="text-break">{value}</td>

                    <td className="text-end">
                      <RgbaColorPicker
                        // A table cell would shrink the full-width swatch to nothing.
                        style={{ width: '4rem', marginLeft: 'auto' }}
                        alpha={false}
                        value={color}
                        onChange={(picked) =>
                          setDraft(
                            frozenColorize(features, draft.key, {
                              ...draft.colors,
                              [value]: picked,
                            }),
                          )
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Modal.Body>

        <FmModalFooter>
          <FmFooterButton
            variant="primary"
            type="submit"
            disabled={!dirty}
            icon={<FaCheck />}
            label={m?.general.save}
          />

          <FmFooterButton
            variant="secondary"
            icon={<FaUndo />}
            label={tvm?.propertyColorize.reset}
            disabled={!draft || isFresh}
            onClick={() =>
              draft && setDraft(frozenColorize(features, draft.key))
            }
          />

          <FmDismissButton label={m?.general.cancel} onClick={close} />
        </FmModalFooter>
      </form>
    </Modal>
  );
}
