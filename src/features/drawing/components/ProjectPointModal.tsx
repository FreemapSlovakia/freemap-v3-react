import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import {
  FmDismissButton,
  FmFooterButton,
  FmModalFooter,
} from '@shared/components/FmModalFooter.js';
import { Modal } from '@shared/components/Modal.js';
import {
  type ReactElement,
  type ReactNode,
  type SubmitEvent,
  useEffect,
  useState,
} from 'react';
import { Form, InputGroup } from 'react-bootstrap';
import { FaCheck, FaPlus } from 'react-icons/fa';
import { TbAngle } from 'react-icons/tb';
import { useDrawingMessages } from '../translations/useDrawingMessages.js';

type Props = {
  show: boolean;
  onAdd: (distance: number, azimuth: number) => void;
  onClose: () => void;
  /** For another use of the same two numbers; projecting a point by default. */
  title?: ReactNode;
  submitLabel?: ReactNode;
};

export function ProjectPointModal({
  show,
  onAdd,
  onClose,
  title,
  submitLabel,
}: Props): ReactElement {
  const [distance, setDistance] = useState('');

  const [azimuth, setAzimuth] = useState('');

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    onAdd(Number(distance), Number(azimuth));
  };

  useEffect(() => {
    setDistance('');

    setAzimuth('');
  }, []);

  const m = useMessages();

  const dm = useDrawingMessages();

  // Only what has been typed can be wrong: the fields open empty, and reddening
  // them before anything is entered would mark the dialog as broken on sight.
  const invalidDistance = distance !== '' && !(parseFloat(distance) > 0);

  function isValid() {
    return parseFloat(distance) > 0 && !Number.isNaN(parseFloat(azimuth));
  }

  return (
    <Modal
      show={show}
      onHide={onClose}
      size="sm"
      contentClassName="bg-body-tertiary"
      scrollable
    >
      <form onSubmit={handleSubmit} className="d-contents">
        <Modal.Header closeButton>
          <Modal.Title>
            <TbAngle /> {title ?? <Text m={dm} k="projection.projectPoint" />}
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <Form.Group controlId="distance" className="mb-3">
            <Form.Label>
              <Text m={dm} k="projection.distance" />
            </Form.Label>

            <InputGroup hasValidation>
              <Form.Control
                type="number"
                value={distance}
                onChange={(e) => setDistance(e.currentTarget.value)}
                isInvalid={invalidDistance}
                min={0}
              />

              <InputGroup.Text>m</InputGroup.Text>

              <Form.Control.Feedback type="invalid">
                <Text>{(m) => m.general.valueAbove({ min: '0\u00a0m' })}</Text>
              </Form.Control.Feedback>
            </InputGroup>
          </Form.Group>

          <Form.Group controlId="azimuth">
            <Form.Label>
              <Text m={dm} k="projection.azimuth" />
            </Form.Label>

            <InputGroup>
              <Form.Control
                type="number"
                value={azimuth}
                onChange={(e) => setAzimuth(e.currentTarget.value)}
              />

              <InputGroup.Text>°</InputGroup.Text>
            </InputGroup>
          </Form.Group>
        </Modal.Body>

        <FmModalFooter>
          <FmFooterButton
            type="submit"
            disabled={!isValid()}
            icon={submitLabel ? <FaCheck /> : <FaPlus />}
            label={submitLabel ?? <Text m={dm} k="projection.add" />}
          />

          <FmDismissButton label={m?.general.close} onClick={onClose} />
        </FmModalFooter>
      </form>
    </Modal>
  );
}
