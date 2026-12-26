import { Text } from '@features/l10n/Text.js';
import { trackOnCommit } from '@shared/trackOnCommit.js';
import type { ReactElement } from 'react';
import { Form, OverlayTrigger, Popover } from 'react-bootstrap';
import { FaEyeSlash } from 'react-icons/fa';
import { useMapSettingsMessages } from '../translations/useMapSettingsMessages.js';
import classes from './OpacityButton.module.css';

const trackOpacity = trackOnCommit('layerOpacity');

type Props = {
  /** 0 to 1. */
  value: number;
  onChange: (value: number) => void;
  min?: number;
  /** With `onHide`, a checkbox to hide the layer whatever its opacity. */
  hidden?: boolean;
  onHide?: (hidden: boolean) => void;
};

/** A swatch as opaque as the layer, opening a slider for it. */
export function OpacityButton({
  value,
  onChange,
  min = 0,
  hidden = false,
  onHide,
}: Props): ReactElement {
  const msm = useMapSettingsMessages();

  return (
    <OverlayTrigger
      trigger="click"
      placement="left"
      rootClose
      overlay={
        <Popover>
          <Popover.Header as="h3">
            <Text m={msm} k="overlayOpacity" />
          </Popover.Header>

          <Popover.Body>
            <Form.Range
              min={Math.round(min * 100)}
              max={100}
              value={Math.round(value * 100)}
              disabled={hidden}
              onChange={(e) => onChange(Number(e.currentTarget.value) / 100)}
              ref={trackOpacity}
            />

            {onHide && (
              <Form.Check
                id="layer-shown"
                type="checkbox"
                className="mt-2"
                checked={!hidden}
                onChange={(e) => onHide(!e.currentTarget.checked)}
                label={<Text m={msm} k="shownOnMap" />}
              />
            )}
          </Popover.Body>
        </Popover>
      }
    >
      {/* One element either way: the popover is placed by it. */}
      <div className={hidden ? classes.hiddenButton : classes.opacityButton}>
        <button type="button" style={{ opacity: hidden ? 1 : value }}>
          {hidden && <FaEyeSlash />}
        </button>
      </div>
    </OverlayTrigger>
  );
}
