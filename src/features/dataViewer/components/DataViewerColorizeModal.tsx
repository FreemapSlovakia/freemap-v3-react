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
import type { Feature } from 'geojson';
import { type ReactElement, useMemo } from 'react';
import { Form, Table } from 'react-bootstrap';
import { FaPalette, FaUndo } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { dataViewerColorizeByProperty } from '../model/actions.js';
import {
  categoryColors,
  categoryKeys,
  frozenColorize,
  type PropertyColorize,
  paletteColor,
} from '../propertyColorize.js';
import { useDataViewerMessages } from '../translations/useDataViewerMessages.js';

type Props = { show: boolean };

const NO_FEATURES: Feature[] = [];

/** The property the features are colored by, and each value's color. */
export default function DataViewerColorizeModal({ show }: Props): ReactElement {
  const m = useMessages();

  const tvm = useDataViewerMessages();

  useDocumentTitle(show ? tvm?.propertyColorize.title : undefined);

  const dispatch = useDispatch();

  const features =
    useAppSelector((state) => state.trackViewer.trackGeojson?.features) ??
    NO_FEATURES;

  const colorize = useAppSelector(
    (state) => state.trackViewer.colorizeByProperty,
  );

  const keys = useMemo(() => categoryKeys(features), [features]);

  const colors = useMemo(
    () => (colorize ? [...categoryColors(features, colorize)] : []),
    [features, colorize],
  );

  // Already what Reset gives: the palette's colors in the values' order.
  const isFresh = colors.every(([, color], i) => color === paletteColor(i));

  const set = (next: PropertyColorize) =>
    dispatch(dataViewerColorizeByProperty(next));

  const close = () => {
    dispatch(setActiveModal(null));
  };

  return (
    <Modal show={show} onHide={close} scrollable>
      <Modal.Header closeButton>
        <Modal.Title>
          <FaPalette /> {tvm?.propertyColorize.title}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <Form.Group controlId="colorize-property" className="mb-3">
          <Form.Label>{tvm?.propertyColorize.property}</Form.Label>

          <Form.Select
            value={colorize?.key ?? ''}
            onChange={(e) =>
              set(frozenColorize(features, e.currentTarget.value))
            }
          >
            {/* With none in use, an empty row: the first key would show as
                chosen and picking it would change nothing. */}
            {!colorize && <option value="" disabled />}

            {/* A key no feature has any more stays pickable, as the one in use. */}
            {colorize && !keys.includes(colorize.key) && (
              <option value={colorize.key}>{colorize.key}</option>
            )}

            {keys.map((key) => (
              <option key={key} value={key}>
                {key}
              </option>
            ))}
          </Form.Select>
        </Form.Group>

        {colorize && colors.length > 0 && (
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
                        set(
                          frozenColorize(features, colorize.key, {
                            ...colorize.colors,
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
          variant="secondary"
          icon={<FaUndo />}
          label={tvm?.propertyColorize.reset}
          disabled={!colorize || isFresh}
          onClick={() =>
            colorize && set(frozenColorize(features, colorize.key))
          }
        />

        <FmDismissButton label={m?.general.close} onClick={close} />
      </FmModalFooter>
    </Modal>
  );
}
