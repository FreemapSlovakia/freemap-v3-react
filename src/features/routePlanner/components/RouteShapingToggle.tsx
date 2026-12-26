import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { ReactElement } from 'react';
import { Button } from 'react-bootstrap';
import { FaRegDotCircle } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { routePlannerSetShaping } from '../model/actions.js';
import { useRoutePlannerMessages } from '../translations/useRoutePlannerMessages.js';

/** Makes an inner waypoint a shaping point, or a real one again. */
export function RouteShapingToggle({
  index,
  shaping,
  disabled,
}: {
  index: number;
  shaping: boolean;
  disabled: boolean;
}): ReactElement {
  const dispatch = useDispatch();

  const rpm = useRoutePlannerMessages();

  return (
    <LongPressTooltip
      priority={4}
      label={rpm?.shaping.label}
      hint={disabled ? rpm?.shaping.transportChanges : rpm?.shaping.hint}
      disabled={disabled}
    >
      {({ props, label, labelClassName }) => (
        <Button
          {...props}
          variant="outline-primary"
          active={shaping}
          disabled={disabled}
          onClick={() => {
            if (!shaping) {
              trackMatomo(['trackEvent', 'RoutePlanner', 'shaping']);
            }

            dispatch(routePlannerSetShaping({ index, shaping: !shaping }));
          }}
        >
          <FaRegDotCircle />
          <span className={labelClassName}>{label}</span>
        </Button>
      )}
    </LongPressTooltip>
  );
}
