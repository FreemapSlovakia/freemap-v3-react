import { ManualHeaderButton } from '@features/documents/components/ManualHeaderButton.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import {
  FmFooterButton,
  FmModalFooter,
} from '@shared/components/FmModalFooter.js';
import { Modal } from '@shared/components/Modal.js';
import { OfflineAlert } from '@shared/components/OfflineAlert.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useOnline } from '@shared/hooks/useOnline.js';
import { type ReactElement, useEffect } from 'react';
import { Alert, ListGroup } from 'react-bootstrap';
import { FaBullseye, FaChevronLeft, FaPlus } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { trackingActions } from '../model/actions.js';
import { useTrackingMessages } from '../translations/useTrackingMessages.js';
import { AccessToken } from './AccessToken.js';

export function AccessTokens(): ReactElement {
  const m = useMessages();

  const online = useOnline();

  const tm = useTrackingMessages();

  const dispatch = useDispatch();
  const accessTokens = useAppSelector((state) => state.tracking.accessTokens);

  const deviceName = useAppSelector(
    (state) =>
      (
        state.tracking.devices.find(
          (device) => device.id === state.tracking.accessTokensDeviceId,
        ) || { name: '???' }
      ).name,
  );

  useEffect(() => {
    dispatch(trackingActions.loadAccessTokens());
  }, [dispatch]);

  return (
    <>
      <Modal.Header closeButton>
        <Modal.Title>
          <FaBullseye />{' '}
          <Text m={tm}>{(tm) => tm.accessTokens.modalTitle(deviceName)}</Text>
        </Modal.Title>
        <ManualHeaderButton chapter="tracking" />
      </Modal.Header>

      <Modal.Body>
        <OfflineAlert />

        <Alert variant="secondary">
          <Text m={tm}>{(tm) => tm.accessTokens.desc(deviceName)}</Text>
        </Alert>

        {accessTokens.length > 0 && (
          <ListGroup>
            {accessTokens.map((accessToken) => (
              <AccessToken key={accessToken.id} accessToken={accessToken} />
            ))}
          </ListGroup>
        )}
      </Modal.Body>

      <FmModalFooter>
        <FmFooterButton
          disabled={!online}
          onClick={() => {
            dispatch(trackingActions.modifyAccessToken(null));
          }}
          icon={<FaPlus />}
          label={m?.general.add}
        />

        <FmFooterButton
          variant="dark"
          onClick={() => {
            dispatch(trackingActions.showAccessTokens(undefined));
          }}
          icon={<FaChevronLeft />}
          label={m?.general.back}
          kbd="Esc"
        />
      </FmModalFooter>
    </>
  );
}
