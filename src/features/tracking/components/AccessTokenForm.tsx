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
import { toDatetimeLocal } from '@shared/dateUtils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useDirtyForm, useDirtySince } from '@shared/hooks/useDirtyForm.js';
import { useOnline } from '@shared/hooks/useOnline.js';
import { useTextInputState } from '@shared/hooks/useTextInputState.js';
import { type ReactElement, type SubmitEvent, useState } from 'react';
import { Form } from 'react-bootstrap';
import { FaBullseye, FaCheck } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { trackingActions } from '../model/actions.js';
import { useTrackingMessages } from '../translations/useTrackingMessages.js';
import { useDeleteAccessToken } from './useTrackingDeletes.js';

export function AccessTokenForm(): ReactElement {
  const m = useMessages();

  const online = useOnline();

  const tm = useTrackingMessages();

  const dispatch = useDispatch();

  const deleteAccessToken = useDeleteAccessToken();

  const accessToken = useAppSelector((state) =>
    state.tracking.modifiedAccessTokenId
      ? state.tracking.accessTokens.find(
          (accessToken) =>
            accessToken.id === state.tracking.modifiedAccessTokenId,
        )
      : undefined,
  );

  const deviceName = useAppSelector(
    (state) =>
      (
        state.tracking.devices.find(
          (device) => device.id === state.tracking.accessTokensDeviceId,
        ) || { name: '???' }
      ).name,
  );

  const [note, setNote] = useTextInputState(accessToken?.note ?? '');

  const [timeFrom, setTimeFrom] = useState(
    accessToken?.timeFrom ? toDatetimeLocal(accessToken.timeFrom) : '',
  );

  const [timeTo, setTimeTo] = useState(
    accessToken?.timeTo ? toDatetimeLocal(accessToken.timeTo) : '',
  );

  // const [listingLabel, setListingLabel] = useTextInputState(
  //   accessToken?.listingLabel ?? '',
  // );

  // A successful save leaves the form, which takes its guard along.
  useDirtyForm(useDirtySince([note, timeFrom, timeTo]));

  const handleSubmit = (e: SubmitEvent) => {
    e.preventDefault();

    // Enter in a field submits the form whatever the Save button says.
    if (!online) {
      return;
    }

    dispatch(
      trackingActions.saveAccessToken({
        note: note.trim() || null,
        timeFrom: timeFrom === '' ? null : new Date(timeFrom),
        timeTo: timeTo === '' ? null : new Date(timeTo),
        listingLabel: null, // listingLabel.trim() || null,
      }),
    );
  };

  return (
    <Form onSubmit={handleSubmit} className="d-contents">
      <Modal.Header closeButton>
        <Modal.Title>
          <FaBullseye />{' '}
          <Text m={tm}>
            {(tm) =>
              accessToken
                ? tm.accessTokens.modifyTitle({
                    token: accessToken.token,
                    deviceName,
                  })
                : tm.accessTokens.createTitle(deviceName)
            }
          </Text>
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <Form.Group controlId="timeFrom" className="mb-3">
          <Form.Label>
            <Text m={tm} k="accessToken.timeFrom" />
          </Form.Label>

          <DateTime value={timeFrom} onChange={setTimeFrom} />
        </Form.Group>

        <Form.Group controlId="timeTo" className="mb-3">
          <Form.Label>
            <Text m={tm} k="accessToken.timeTo" />
          </Form.Label>

          <DateTime value={timeTo} onChange={setTimeTo} />
        </Form.Group>

        {/* <Form.Group  controlId="listingLabel" className="mb-3">
          <Form.Label>{tm?.accessToken.listingLabel}</Form.Label>
          <Form.Control
            value={listingLabel}
            onChange={setListingLabel}
            maxLength={255}
          />
        </Form.Group> */}

        <Form.Group controlId="note" className="mb-3">
          <Form.Label>
            <Text m={tm} k="accessToken.note" />
          </Form.Label>

          <Form.Control value={note} onChange={setNote} maxLength={255} />
        </Form.Group>
      </Modal.Body>

      <FmModalFooter>
        <FmFooterButton
          type="submit"
          disabled={!online}
          icon={<FaCheck />}
          label={m?.general.save}
          kbd="Enter"
        />

        {accessToken && (
          <FmDeleteButton
            disabled={!online}
            onClick={async () => {
              if (await deleteAccessToken(accessToken)) {
                dispatch(trackingActions.modifyAccessToken(undefined));
              }
            }}
          />
        )}

        <FmDismissButton
          label={m?.general.cancel}
          onClick={() => dispatch(trackingActions.modifyAccessToken(undefined))}
        />
      </FmModalFooter>
    </Form>
  );
}
