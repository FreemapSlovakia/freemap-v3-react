import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import {
  FmDeleteButton,
  FmDismissButton,
  FmFooterButton,
  FmModalFooter,
} from '@shared/components/FmModalFooter.js';
import { Modal } from '@shared/components/Modal.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useDirtyForm, useDirtySince } from '@shared/hooks/useDirtyForm.js';
import { useOnline } from '@shared/hooks/useOnline.js';
import { useTextInputState } from '@shared/hooks/useTextInputState.js';
import { isInvalidInt } from '@shared/numberValidator.js';
import type { ReactElement, SubmitEvent } from 'react';
import { Form, InputGroup } from 'react-bootstrap';
import { FaBullseye, FaCheck } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { trackingActions } from '../model/actions.js';
import { useTrackingMessages } from '../translations/useTrackingMessages.js';
import { useDeleteDevice } from './useTrackingDeletes.js';

export function MyDeviceForm(): ReactElement {
  const m = useMessages();

  const online = useOnline();

  const tm = useTrackingMessages();

  const dispatch = useDispatch();

  const deleteDevice = useDeleteDevice();

  const device = useAppSelector((state) =>
    state.tracking.modifiedDeviceId
      ? state.tracking.devices.find(
          (device) => device.id === state.tracking.modifiedDeviceId,
        )
      : null,
  );

  const [token, setToken] = useTextInputState(
    device?.token?.replace(/[^:]*:/, '') ?? '',
  );

  const [name, setName] = useTextInputState(device?.name ?? '');

  const [maxCount, setMaxCount] = useTextInputState(
    device?.maxCount?.toString() ?? '',
  );

  const [maxAge, setMaxAge] = useTextInputState(
    typeof device?.maxAge === 'number' ? (device?.maxAge / 60).toString() : '',
  );

  // A successful save leaves the form, which takes its guard along.
  useDirtyForm(useDirtySince([token, name, maxCount, maxAge]));

  const handleSubmit = (e: SubmitEvent) => {
    e.preventDefault();

    // Enter in a field submits the form whatever the Save button says.
    if (!online) {
      return;
    }

    dispatch(
      trackingActions.saveDevice({
        name: name.trim(),
        maxCount: maxCount === '' ? null : Number.parseInt(maxCount, 10),
        maxAge: maxAge === '' ? null : Number.parseInt(maxAge, 10) * 60,
        token,
      }),
    );
  };

  const invalidMaxCount = isInvalidInt(maxCount, false, 0);

  const invalidMaxAge = isInvalidInt(maxAge, false, 0);

  const invalidName = !/.*\w.*/.test(name) || name.length > 255;

  return (
    <Form onSubmit={handleSubmit} className="d-contents">
      <Modal.Header closeButton>
        <Modal.Title>
          <FaBullseye />{' '}
          <Text m={tm}>
            {(tm) =>
              device
                ? tm.devices.modifyTitle({
                    name: device.name,
                  })
                : tm.devices.createTitle
            }
          </Text>
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <Form.Group controlId="deviceName" className="mb-3">
          <Form.Label className="required">
            <Text m={tm} k="device.name" />
          </Form.Label>

          <Form.Control
            type="text"
            value={name}
            isInvalid={invalidName}
            onChange={setName}
            required
            pattern=".*\w.*"
            maxLength={255}
          />
        </Form.Group>

        <Form.Group controlId="token" className="mb-3 ">
          <Form.Label className="required">Token</Form.Label>

          <Form.Control
            type="text"
            placeholder={tm?.device.generatedToken}
            value={token}
            onChange={setToken}
          />
        </Form.Group>

        <Form.Group controlId="maxCount" className="mb-3">
          <Form.Label>
            <Text m={tm} k="device.maxCount" />
          </Form.Label>

          <Form.Control
            type="number"
            min="0"
            step="1"
            value={maxCount}
            isInvalid={invalidMaxCount}
            onChange={setMaxCount}
          />
        </Form.Group>

        <Form.Group controlId="maxAge" className="mb-3">
          <Form.Label>
            <Text m={tm} k="device.maxAge" />
          </Form.Label>

          <InputGroup>
            <Form.Control
              type="number"
              min="0"
              step="1"
              value={maxAge}
              isInvalid={invalidMaxAge}
              onChange={setMaxAge}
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
          disabled={!online || invalidName || invalidMaxCount || invalidMaxAge}
          icon={<FaCheck />}
          label={m?.general.save}
        />

        {device && (
          <FmDeleteButton
            disabled={!online}
            onClick={async () => {
              if (await deleteDevice(device)) {
                dispatch(trackingActions.modifyDevice(undefined));
              }
            }}
          />
        )}

        <FmDismissButton
          label={m?.general.cancel}
          onClick={() => dispatch(trackingActions.modifyDevice(undefined))}
        />
      </FmModalFooter>
    </Form>
  );
}
