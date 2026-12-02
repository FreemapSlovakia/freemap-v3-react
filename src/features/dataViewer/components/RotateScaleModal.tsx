import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import {
  FmDismissButton,
  FmFooterButton,
  FmModalFooter,
} from '@shared/components/FmModalFooter.js';
import { Modal } from '@shared/components/Modal.js';
import { type ReactElement, type SubmitEvent, useState } from 'react';
import { Form, InputGroup } from 'react-bootstrap';
import { FaCheck } from 'react-icons/fa';
import { TbArrowsDiagonal, TbRotateClockwise } from 'react-icons/tb';
import { useDataViewerMessages } from '../translations/useDataViewerMessages.js';

type Props = {
  /** Which value it asks for; none hides it. */
  kind: 'rotate' | 'scale' | undefined;
  /** Clockwise degrees, or the new size in %. */
  onApply: (value: number) => void;
  onClose: () => void;
};

/** Turns or resizes the selected feature about its centre by a number. */
export function RotateScaleModal({
  kind,
  onApply,
  onClose,
}: Props): ReactElement {
  const m = useMessages();

  const dvm = useDataViewerMessages();

  const [input, setInput] = useState('');

  // What it last asked for, kept while it fades out.
  const [lastKind, setLastKind] = useState(kind);

  if (kind && kind !== lastKind) {
    setLastKind(kind);
  }

  const scale = (kind ?? lastKind) === 'scale';

  const value = Number.parseFloat(input);

  const valid = Number.isFinite(value) && (!scale || value > 0);

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (valid) {
      onApply(value);
    }
  };

  return (
    <Modal
      show={kind !== undefined}
      onHide={onClose}
      onExited={() => setInput('')}
      size="sm"
      contentClassName="bg-body-tertiary"
    >
      <form onSubmit={handleSubmit} className="d-contents">
        <Modal.Header closeButton>
          <Modal.Title>
            {scale ? <TbArrowsDiagonal /> : <TbRotateClockwise />}{' '}
            <Text m={dvm} k={scale ? 'move.byPercent' : 'move.byAngle'} />
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <Form.Group controlId="transform-value">
            <Form.Label>
              <Text m={dvm} k={scale ? 'move.size' : 'move.angle'} />
            </Form.Label>

            <InputGroup hasValidation>
              <Form.Control
                type="number"
                value={input}
                onChange={(e) => setInput(e.currentTarget.value)}
                isInvalid={input !== '' && !valid}
                autoFocus
              />

              <InputGroup.Text>{scale ? '%' : '°'}</InputGroup.Text>

              <Form.Control.Feedback type="invalid">
                <Text>{(m) => m.general.valueAbove({ min: '0 %' })}</Text>
              </Form.Control.Feedback>
            </InputGroup>
          </Form.Group>
        </Modal.Body>

        <FmModalFooter>
          <FmFooterButton
            type="submit"
            disabled={!valid}
            icon={<FaCheck />}
            label={<Text m={dvm} k="move.apply" />}
          />

          <FmDismissButton label={m?.general.close} onClick={onClose} />
        </FmModalFooter>
      </form>
    </Modal>
  );
}
