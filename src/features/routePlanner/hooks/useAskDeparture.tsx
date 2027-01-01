import {
  type ModalBodyProps,
  useModal,
} from '@shared/components/ModalProvider.js';
import { nextQuarter, toDatetimeLocal } from '@shared/dateUtils.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { Form } from 'react-bootstrap';
import { FaClock } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { routePlannerSetDeparture } from '../model/actions.js';
import { isSunTime } from '../model/routeSun.js';
import { useRoutePlannerMessages } from '../translations/useRoutePlannerMessages.js';

function DepartureBody({ value, setValue, submit }: ModalBodyProps<string>) {
  return (
    <Form.Control
      type="datetime-local"
      autoFocus
      value={value}
      onChange={(e) => setValue(e.currentTarget.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();

          submit();
        }
      }}
    />
  );
}

// Parsed as local time, as the field shows it.
const toMs = (value: string) => new Date(value).getTime();

/**
 * Asks for the departure the sun colorize modes count the time from, and sets
 * it; resolves to whether it was given.
 */
export function useAskDeparture(): () => Promise<boolean> {
  const rpm = useRoutePlannerMessages();

  const open = useModal();

  const dispatch = useDispatch();

  return async () => {
    // A menu closing on the same click gives the focus back to its toggle, and
    // would take it from the field.
    await new Promise((resolve) => setTimeout(resolve));

    const { result, value } = await open({
      title: rpm?.departureTime,
      icon: <FaClock />,
      message: <p>{rpm?.sunDeparture}</p>,
      body: DepartureBody,
      initialValue: toDatetimeLocal(new Date(nextQuarter(Date.now()))),
      confirmDisabled: (value) => !isSunTime(toMs(value)),
    });

    if (result !== 'confirm') {
      return false;
    }

    trackMatomo(['trackEvent', 'RoutePlanner', 'departure']);

    dispatch(routePlannerSetDeparture(toMs(value)));

    return true;
  };
}
