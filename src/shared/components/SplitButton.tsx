import type { ReactElement, ReactNode } from 'react';
import { Button, ButtonGroup, Dropdown } from 'react-bootstrap';
import { FmDropdownMenu } from './FmDropdownMenu.js';
import { LongPressTooltip } from './LongPressTooltip.js';
import { MenuLabel } from './MenuLabel.js';

export type SplitButtonItem = {
  icon?: ReactNode;
  label: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
};

type Props = {
  /** What the button itself does — the way most presses will go. */
  label: ReactNode;
  icon: ReactNode;
  onClick: () => void;
  /** The other ways to the same end, behind the caret. */
  items: SplitButtonItem[];
  variant?: string;
  disabled?: boolean;
  /** Writes the label beside the icon instead of hiding it in the tooltip. */
  showLabel?: boolean;
};

/**
 * One job, two ways to ask for it: the common one under the button, the rest
 * behind a caret beside it.
 */
export function SplitButton({
  label,
  icon,
  onClick,
  items,
  variant = 'secondary',
  disabled,
  showLabel,
}: Props): ReactElement {
  return (
    // Keyed by index through the dropdown's own `onSelect`: an item's own
    // `onSelect` is not what `Dropdown` dispatches to, so it is never called.
    <Dropdown
      as={ButtonGroup}
      onSelect={(key) => items[Number(key)]?.onSelect()}
    >
      {showLabel ? (
        <Button variant={variant} onClick={onClick} disabled={disabled}>
          {icon}
          {label}
        </Button>
      ) : (
        <LongPressTooltip label={label}>
          {({ props }) => (
            <Button
              variant={variant}
              onClick={onClick}
              disabled={disabled}
              {...props}
            >
              {icon}
            </Button>
          )}
        </LongPressTooltip>
      )}

      {items.length > 0 && (
        <>
          <Dropdown.Toggle split variant={variant} disabled={disabled} />

          <FmDropdownMenu>
            {items.map((item, i) => (
              <Dropdown.Item
                // Keyed as the event key is: by position in this render's list.
                key={i}
                as="button"
                type="button"
                eventKey={String(i)}
                disabled={item.disabled}
              >
                {item.icon}
                <MenuLabel>{item.label}</MenuLabel>
              </Dropdown.Item>
            ))}
          </FmDropdownMenu>
        </>
      )}
    </Dropdown>
  );
}
