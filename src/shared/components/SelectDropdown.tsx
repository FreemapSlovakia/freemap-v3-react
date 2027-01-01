import { FmDropdownMenu } from '@shared/components/FmDropdownMenu.js';
import { MenuGutter } from '@shared/components/MenuGutter.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { SelectToggle } from '@shared/components/SelectToggle.js';
import type { ReactElement, ReactNode } from 'react';
import { Dropdown } from 'react-bootstrap';
import { KEEP_OPEN_PROPS, KeepOpenDropdown } from './KeepOpenDropdown.js';
import { LongPressTooltip } from './LongPressTooltip.js';
import classes from './SelectDropdown.module.css';

export type SelectDropdownOption = {
  value: string;
  label: ReactNode;
  icon?: ReactNode;
  /** Space-separated keys rendered as `<kbd>` after the label in the menu. */
  kbd?: string;
  disabled?: boolean;
  /** Override the highlighted state; defaults to `value === <selected value>`. */
  active?: boolean;
  title?: string;
  /**
   * Header shown above the option; a new header is emitted whenever an option's
   * `group` differs from the previous one's (`undefined` groups are headerless).
   */
  group?: ReactNode;
  /** Extra content after the label inside the menu item (e.g. a premium badge). */
  extra?: ReactNode;
  /**
   * Menu content of its own after the option — a setting the option owns, not
   * something to pick.
   */
  after?: ReactNode;
  /** Picking the option leaves the menu open, for what it then offers in `after`. */
  keepOpen?: boolean;
  /**
   * Render a divider after this option; `'strong'` draws a heavier one, for a
   * row set apart from the list rather than one group of it from the next.
   */
  divider?: boolean | 'strong';
};

type Props = {
  value: string | null | undefined;
  onSelect: (value: string | null) => void;
  options: SelectDropdownOption[];
  /** Toggle icon; defaults to the selected option's icon. */
  toggleIcon?: ReactNode;
  /** Toggle label; defaults to the selected option's label. */
  toggleLabel?: ReactNode;
  /**
   * Name of the control (e.g. "Display"). When set, the toggle always shows the
   * selected value and the name moves into the tooltip — see `LongPressTooltip`.
   */
  name?: ReactNode;
  /**
   * The toggle label's priority in a fitting row; see `LongPressTooltip`. Omit
   * for an icon-only toggle. Ignored by `asSelect`, whose label always shows.
   */
  priority?: number;
  /** Toggle keyboard hint shown in the tooltip. */
  kbd?: string;
  /**
   * Extra classes on the toggle itself — e.g. `text-warning`, saying the value
   * on show is the one the account is held to. A mark of its own would need a
   * tooltip that opens over the toggle's; this needs none, and `toggleHint`
   * says what it means.
   */
  toggleClassName?: string;
  /**
   * A line under the toggle's own tooltip, saying what `toggleClassName`
   * means. Ignored by `asSelect`, whose toggle has no tooltip.
   */
  toggleHint?: ReactNode;
  /** Render the toggle as a native-like `<select>` with an always-visible label. */
  asSelect?: boolean;
  /** Dims the whole control, for when none of the options can be acted on. */
  disabled?: boolean;
  className?: string;
  id?: string;
};

/**
 * A `<Dropdown>` that behaves like a `<select>`: pick one option, the current
 * one is highlighted. The toggle shows an icon plus a label that, away from
 * `asSelect`, collapses into a `LongPressTooltip` by its `priority`.
 */
export function SelectDropdown({
  value,
  onSelect,
  options,
  toggleIcon,
  toggleLabel,
  name,
  priority,
  kbd,
  toggleClassName,
  toggleHint,
  asSelect,
  disabled,
  className,
  id,
}: Props): ReactElement {
  const selected = options.find((o) => o.value === value);

  const icon = toggleIcon ?? selected?.icon;

  const label = toggleLabel !== undefined ? toggleLabel : selected?.label;

  return (
    <KeepOpenDropdown className={className} onSelect={(key) => onSelect(key)}>
      {asSelect ? (
        <Dropdown.Toggle
          as={SelectToggle}
          id={id}
          disabled={disabled}
          className={toggleClassName}
        >
          {icon}
          {icon && label != null ? ' ' : null}
          {label}
        </Dropdown.Toggle>
      ) : (
        <LongPressTooltip
          priority={priority}
          label={label ?? undefined}
          name={name}
          kbd={kbd}
          hint={toggleHint}
        >
          {({ label: tipLabel, labelClassName, props }) => (
            <Dropdown.Toggle
              variant="secondary"
              id={id}
              disabled={disabled}
              className={toggleClassName}
              {...props}
            >
              {icon}
              <span className={labelClassName}>
                {icon ? ' ' : null}
                {tipLabel}
              </span>
            </Dropdown.Toggle>
          )}
        </LongPressTooltip>
      )}

      <FmDropdownMenu>{selectDropdownItems(options, value)}</FmDropdownMenu>
    </KeepOpenDropdown>
  );
}

/**
 * The menu of a {@link SelectDropdown}, for one hosted elsewhere — a menu-only
 * action of `ResponsiveActions`; `keyPrefix` keeps its event keys apart there.
 */
export function selectDropdownItems(
  options: SelectDropdownOption[],
  value: string | null | undefined,
  keyPrefix = '',
): ReactNode[] {
  const items: ReactNode[] = [];

  let prevGroup: ReactNode;

  options.forEach((opt, i) => {
    if (i === 0 || opt.group !== prevGroup) {
      if (opt.group != null && opt.group !== '') {
        items.push(
          <Dropdown.Header key={`h${i}`}>{opt.group}</Dropdown.Header>,
        );
      }

      prevGroup = opt.group;
    }

    items.push(
      <Dropdown.Item
        key={opt.value}
        as="button"
        type="button"
        eventKey={keyPrefix + opt.value}
        active={opt.active ?? opt.value === value}
        disabled={opt.disabled}
        title={opt.title}
        {...(opt.keepOpen && KEEP_OPEN_PROPS)}
      >
        {opt.icon}
        <MenuLabel>{opt.label}</MenuLabel>

        {(opt.kbd || opt.extra) && (
          <MenuGutter>
            {opt.extra}
            {(opt.kbd?.split(' ') ?? []).map((k) => (
              <kbd key={k}>{k}</kbd>
            ))}
          </MenuGutter>
        )}
      </Dropdown.Item>,
    );

    if (opt.after) {
      items.push(
        <div
          key={`a${i}`}
          className="px-3 pt-1 pb-2"
          onClick={(e) => {
            e.stopPropagation();
          }}
          onKeyDown={(e) => {
            // Escape is left to close the dropdown.
            if (e.key !== 'Escape') {
              e.stopPropagation();
            }
          }}
        >
          {opt.after}
        </div>,
      );
    }

    if (opt.divider) {
      items.push(
        <Dropdown.Divider
          key={`d${i}`}
          className={opt.divider === 'strong' ? classes['strongDivider'] : ''}
        />,
      );
    }
  });

  return items;
}
