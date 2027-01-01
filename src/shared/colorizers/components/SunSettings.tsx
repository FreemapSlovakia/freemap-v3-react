import { Text } from '@features/l10n/Text.js';
import { routePlannerSetSunSettings } from '@features/routePlanner/model/actions.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { ReactElement } from 'react';
import { Form, ToggleButton, ToggleButtonGroup } from 'react-bootstrap';
import { useDispatch } from 'react-redux';
import { useColorizerMessages } from '../translations/useColorizerMessages.js';

/** Where the sun height's palette ends. */
export function SunHeightSetting(): ReactElement {
  const dispatch = useDispatch();

  const toMax = useAppSelector(
    (state) => state.routePlannerSettings.sunHeightToMax,
  );

  return (
    <ToggleButtonGroup
      type="radio"
      name="sunHeightToMax"
      size="sm"
      className="w-100"
      value={toMax ? 'max' : '90'}
      onChange={(value: string) => {
        dispatch(
          routePlannerSetSunSettings({ sunHeightToMax: value === 'max' }),
        );
      }}
    >
      <ToggleButton id="sun-height-90" value="90" variant="outline-primary">
        0–90°
      </ToggleButton>

      <ToggleButton id="sun-height-max" value="max" variant="outline-primary">
        0–max
      </ToggleButton>
    </ToggleButtonGroup>
  );
}

/** Whether the sun direction tells left from right. */
export function SunSidesSetting(): ReactElement {
  const dispatch = useDispatch();

  const cm = useColorizerMessages();

  const sides = useAppSelector((state) => state.routePlannerSettings.sunSides);

  return (
    <Form.Check
      id="sun-sides"
      type="checkbox"
      label={<Text m={cm} k="sunSides" />}
      checked={sides}
      onChange={(e) => {
        dispatch(
          routePlannerSetSunSettings({ sunSides: e.currentTarget.checked }),
        );
      }}
    />
  );
}
