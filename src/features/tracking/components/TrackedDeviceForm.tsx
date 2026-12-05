import { selectFeature, setActiveModal } from '@app/store/actions.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import { DateTime } from '@shared/components/DateTime.js';
import {
  FmDeleteButton,
  FmDismissButton,
  FmFooterButton,
  FmModalFooter,
} from '@shared/components/FmModalFooter.js';
import { Modal } from '@shared/components/Modal.js';
import { RgbaColorPicker } from '@shared/components/RgbaColorPicker.js';
import { toDatetimeLocal } from '@shared/dateUtils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useDirtyForm, useDirtySince } from '@shared/hooks/useDirtyForm.js';
import { useTextInputState } from '@shared/hooks/useTextInputState.js';
import { isInvalidFloat, isInvalidInt } from '@shared/numberValidator.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { type ReactElement, type SubmitEvent, useState } from 'react';
import { Form, InputGroup } from 'react-bootstrap';
import { FaBullseye, FaCheck } from 'react-icons/fa';
import { shallowEqual, useDispatch } from 'react-redux';
import { trackingActions } from '../model/actions.js';
import type { TrackedDevice } from '../model/types.js';
import { useTrackingMessages } from '../translations/useTrackingMessages.js';
import { useDeleteTrackedDevice } from './useTrackingDeletes.js';

export function TrackedDeviceForm(): ReactElement {
  const m = useMessages();

  const tm = useTrackingMessages();

  const dispatch = useDispatch();

  const deleteTrackedDevice = useDeleteTrackedDevice();

  const { device, forceNew, previousToken } = useAppSelector((state) => {
    const am = state.main.activeModal;

    const token = am?.type === 'tracking-watched' ? am.token : undefined;

    let device: TrackedDevice | undefined;

    let forceNew = false;

    if (token) {
      device = state.tracking.trackedDevices.find((d) => d.token === token);

      if (!device) {
        device = { token } as TrackedDevice;

        forceNew = true;
      }
    } else {
      forceNew = true;
    }

    return {
      device,
      forceNew,
      previousToken: forceNew ? null : (device?.token ?? null),
    };
  }, shallowEqual);

  const [id, setId] = useTextInputState(device?.token?.toString() ?? '');

  const [label, setLabel] = useTextInputState(device?.label ?? '');

  const [color, setColor] = useState(device?.color ?? '#7239a8');

  const [width, setWidth] = useTextInputState(device?.width?.toString() ?? '');

  const [fromTime, setFromTime] = useState(
    device?.fromTime ? toDatetimeLocal(device.fromTime) : '',
  );

  const [maxCount, setMaxCount] = useTextInputState(
    device?.maxCount?.toString() ?? '',
  );

  const [maxAge, setMaxAge] = useTextInputState(
    typeof device?.maxAge === 'number' ? (device?.maxAge / 60).toString() : '',
  );

  const [splitDistance, setSplitDistance] = useTextInputState(
    device?.splitDistance?.toString() ?? '',
  );

  const [splitDuration, setSplitDuration] = useTextInputState(
    device?.splitDuration?.toString() ?? '',
  );

  const invalidWidth = isInvalidFloat(width, false, 1);
  const invalidMaxCount = isInvalidInt(maxCount, false, 0);
  const invalidMaxAge = isInvalidInt(maxAge, false, 0);
  const invalidSplitDistance = isInvalidFloat(splitDistance, false, 0);
  const invalidSplitDuration = isInvalidInt(splitDuration, false, 0);

  useDirtyForm(
    useDirtySince([
      id,
      label,
      color,
      width,
      fromTime,
      maxCount,
      maxAge,
      splitDistance,
      splitDuration,
    ]),
  );

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    const did = id.trim();

    trackMatomo([
      'trackEvent',
      'Tracking',
      forceNew || !device ? 'create' : 'update',
      'watchedDevice',
    ]);

    dispatch(
      trackingActions.saveTrackedDevice({
        device: {
          token: did,
          label: label.trim() || null,
          color: color === '#7239a8' ? null : color.trim() || null,
          fromTime: fromTime === '' ? null : new Date(fromTime),
          maxAge: maxAge === '' ? null : Number.parseInt(maxAge, 10) * 60,
          maxCount: maxCount === '' ? null : Number.parseInt(maxCount, 10),
          width: width === '' ? null : Number.parseInt(width, 10),
          splitDistance:
            splitDistance === '' ? null : Number.parseInt(splitDistance, 10),
          splitDuration:
            splitDuration === '' ? null : Number.parseInt(splitDuration, 10),
        },
        previousToken,
      }),
    );

    dispatch(selectFeature({ type: 'tracking', id: did }));

    dispatch(setActiveModal({ type: 'tracking-watched' }));
  };

  return (
    <Form onSubmit={handleSubmit} className="d-contents">
      <Modal.Header closeButton>
        <Modal.Title>
          <FaBullseye />{' '}
          <Text m={tm}>
            {(tm) =>
              device && !forceNew
                ? tm.trackedDevices.modifyTitle(device.label || device.token)
                : tm.trackedDevices.createTitle(device?.label ?? device?.token)
            }
          </Text>
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <Form.Group controlId="token" className="mb-3 ">
          {/* TODD: or ID */}
          <Form.Label className="required">
            <Text m={tm} k="trackedDevice.token" />
          </Form.Label>

          <Form.Control
            isInvalid={!id.trim()}
            value={id}
            onChange={setId}
            required
          />
        </Form.Group>

        <Form.Group controlId="label" className="mb-3">
          <Form.Label>
            <Text m={tm} k="trackedDevice.label" />
          </Form.Label>
          <Form.Control value={label} onChange={setLabel} />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>
            <Text m={tm} k="trackedDevice.color" />
          </Form.Label>
          <RgbaColorPicker alpha={false} value={color} onChange={setColor} />
        </Form.Group>

        <Form.Group controlId="width" className="mb-3">
          <Form.Label>
            <Text m={tm} k="trackedDevice.width" />
          </Form.Label>

          <InputGroup>
            <Form.Control
              value={width}
              onChange={setWidth}
              type="number"
              min="1"
              isInvalid={invalidWidth}
            />
            <InputGroup.Text>px</InputGroup.Text>
          </InputGroup>
        </Form.Group>

        <Form.Group controlId="fromTime" className="mb-3">
          <Form.Label>
            <Text m={tm} k="trackedDevice.fromTime" />
          </Form.Label>

          <DateTime value={fromTime} onChange={setFromTime} />
        </Form.Group>

        <Form.Group controlId="maxAge" className="mb-3">
          <Form.Label>
            <Text m={tm} k="trackedDevice.maxAge" />
          </Form.Label>

          <InputGroup>
            <Form.Control
              type="number"
              min="0"
              step="1"
              isInvalid={invalidMaxAge}
              value={maxAge}
              onChange={setMaxAge}
            />
            <InputGroup.Text>
              <Text k="general.minutes" />
            </InputGroup.Text>
          </InputGroup>
        </Form.Group>

        <Form.Group controlId="maxCount" className="mb-3">
          <Form.Label>
            <Text m={tm} k="trackedDevice.maxCount" />
          </Form.Label>

          <Form.Control
            type="number"
            min="0"
            step="1"
            isInvalid={invalidMaxCount}
            value={maxCount}
            onChange={setMaxCount}
          />
        </Form.Group>

        <Form.Group controlId="splitDistance" className="mb-3">
          <Form.Label>
            <Text m={tm} k="trackedDevice.splitDistance" />
          </Form.Label>

          <InputGroup>
            <Form.Control
              type="number"
              min="0"
              isInvalid={invalidSplitDistance}
              value={splitDistance}
              onChange={setSplitDistance}
            />

            <InputGroup.Text>
              <Text k="general.meters" />
            </InputGroup.Text>
          </InputGroup>
        </Form.Group>

        <Form.Group controlId="splitDuration" className="mb-3">
          <Form.Label>
            <Text m={tm} k="trackedDevice.splitDuration" />
          </Form.Label>

          <InputGroup>
            <Form.Control
              type="number"
              min="0"
              step="1"
              isInvalid={invalidSplitDuration}
              value={splitDuration}
              onChange={setSplitDuration}
            />

            <InputGroup.Text>
              <Text k="general.minutes" />
            </InputGroup.Text>
          </InputGroup>
        </Form.Group>
      </Modal.Body>

      <FmModalFooter>
        <FmFooterButton
          type="submit"
          disabled={
            !id.trim() ||
            invalidSplitDistance ||
            invalidSplitDuration ||
            invalidMaxCount ||
            invalidMaxAge ||
            invalidWidth
          }
          icon={<FaCheck />}
          label={m?.general.save}
          kbd="Enter"
        />

        {device && !forceNew && (
          <FmDeleteButton
            onClick={async () => {
              if (await deleteTrackedDevice(device)) {
                dispatch(setActiveModal({ type: 'tracking-watched' }));
              }
            }}
          />
        )}

        <FmDismissButton
          label={m?.general.cancel}
          onClick={() => dispatch(setActiveModal({ type: 'tracking-watched' }))}
        />
      </FmModalFooter>
    </Form>
  );
}
