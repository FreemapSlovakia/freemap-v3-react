import { purchase, setActiveModal } from '@app/store/actions.js';
import { ManualHeaderButton } from '@features/documents/components/ManualHeaderButton.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import { FmDropdownMenu } from '@shared/components/FmDropdownMenu.js';
import {
  FmDismissButton,
  FmModalFooter,
} from '@shared/components/FmModalFooter.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { Modal } from '@shared/components/Modal.js';
import { OfflineAlert } from '@shared/components/OfflineAlert.js';
import { useNumberFormat } from '@shared/hooks/useNumberFormat.js';
import { useOnline } from '@shared/hooks/useOnline.js';
import { isInvalidInt } from '@shared/numberValidator.js';
import { type ReactElement, type SubmitEvent, useState } from 'react';
import {
  Button,
  ButtonGroup,
  Dropdown,
  Form,
  InputGroup,
} from 'react-bootstrap';
import { FaCheck, FaCoins, FaStopwatch } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { useCreditsMessages } from '../translations/useCreditsMessages.js';
import { CreditsAlert } from './CredistAlert.js';

type Props = { show: boolean };

export default function CurrentDrawingPropertiesModal({
  show,
}: Props): ReactElement {
  const dispatch = useDispatch();

  const [credits, setCredits] = useState('500');

  const close = () => {
    dispatch(setActiveModal(null));
  };

  const buyPolar = () => {
    dispatch(purchase({ type: 'credits', amount: Number(credits) }));
  };

  const handleSubmit = (e: SubmitEvent) => {
    e.preventDefault();

    buyPolar();
  };

  const buyWithChrons = () => {
    dispatch(
      purchase({ type: 'credits', amount: Number(credits), via: 'rovas' }),
    );
  };

  const m = useMessages();

  const online = useOnline();

  const cm = useCreditsMessages();

  const nf = useNumberFormat({
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const invalidCredits = isInvalidInt(credits, true, 500);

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
            <FaCoins /> <Text m={cm} k="buyCredits" />
          </Modal.Title>
          <ManualHeaderButton chapter="premium" />
        </Modal.Header>

        <Modal.Body>
          <OfflineAlert />

          <CreditsAlert explainCredits />

          <Form.Group controlId="amount">
            <Form.Label className="required">
              <Text m={cm} k="amount" />
            </Form.Label>

            <InputGroup>
              <Form.Control
                type="number"
                value={credits}
                min={500}
                step={10}
                isInvalid={invalidCredits}
                onChange={(e) => setCredits(e.currentTarget.value)}
              />

              <InputGroup.Text>
                <Text m={cm} k="credits" /> = {nf.format(Number(credits) / 100)}{' '}
                €
              </InputGroup.Text>
            </InputGroup>
          </Form.Group>

          <hr className="mt-4" />

          <p className="mt-3 mb-0 text-body-secondary">
            <Text m={cm} k="chronsHint" />
          </p>
        </Modal.Body>

        <FmModalFooter>
          <Dropdown as={ButtonGroup}>
            <Button
              variant="primary"
              disabled={invalidCredits || !online}
              onClick={buyPolar}
            >
              <FaCheck />
              <Text m={cm} k="buy" />
            </Button>

            <Dropdown.Toggle
              split
              variant="primary"
              id="credits-buy"
              disabled={invalidCredits || !online}
            />

            <FmDropdownMenu renderOnMount>
              <Dropdown.Item
                as="button"
                type="button"
                disabled={invalidCredits || !online}
                onClick={buyWithChrons}
              >
                <FaStopwatch />
                <MenuLabel>
                  <Text m={cm} k="payWithChrons" />
                </MenuLabel>
              </Dropdown.Item>
            </FmDropdownMenu>
          </Dropdown>

          <FmDismissButton label={m?.general.cancel} onClick={close} />
        </FmModalFooter>
      </form>
    </Modal>
  );
}
