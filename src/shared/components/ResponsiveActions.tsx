import type { SelectCallback } from '@restart/ui/types';
import { type Breakpoint, useBreakpointMatches } from '@shared/breakpoints.js';
import { useFitCollapsedSet } from '@shared/components/FitScope.js';
import { FmDropdownMenu } from '@shared/components/FmDropdownMenu.js';
import {
  KeepOpenDropdown,
  keepsOpen,
} from '@shared/components/KeepOpenDropdown.js';
import { SubmenuHeader } from '@shared/components/SubmenuHeader.js';
import clsx from 'clsx';
import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type Ref,
  useId,
  useState,
} from 'react';
import {
  Button,
  ButtonGroup,
  type ButtonProps,
  Dropdown,
} from 'react-bootstrap';
import { FaChevronRight, FaEllipsisV } from 'react-icons/fa';
import { useOnline } from '../hooks/useOnline.js';
import { afterPrefix } from '../types/typeUtils.js';
import {
  LongPressTooltip,
  type TooltipTargetProps,
} from './LongPressTooltip.js';
import { MenuGutter } from './MenuGutter.js';
import { MenuLabel } from './MenuLabel.js';
import { OfflineBadge } from './OfflineBadge.js';

export type ActionProps = {
  label: ReactNode;
  icon?: ReactNode;
  /**
   * Outside a fitting row: inline from this breakpoint up, packed below it;
   * omit (or `xs`) for always inline. `never` keeps it packed anywhere.
   */
  showFrom?: Breakpoint | 'never';
  /**
   * In a fitting row: a higher number stays inline longer; none never folds.
   * See `FitScope`.
   */
  foldPriority?: number;
  /** In a fitting row: a higher number keeps the label longer; none, icon only. */
  labelPriority?: number;
  /**
   * The action goes to the server: offline it is disabled, and in the packed
   * menu — where it has a label to sit beside — it is badged with the reason.
   * A condition rather than a flag, for an action that needs the network only
   * in some states (a map with no offline copy, say); it must be false wherever
   * something else is what stands in the way, or the badge stops meaning
   * "the connection".
   */
  requiresOnline?: boolean;
  /**
   * `Dropdown.Item`s offering variants of the action. Inline they hang off a
   * split toggle beside the button; packed they follow it in the menu. Pass
   * them bare or as an array — a fragment hides them from packed disabling.
   */
  menu?: ReactNode;
  /**
   * The action *is* its {@link menu}: inline it opens as a plain dropdown
   * instead of a button with a caret, and packed it opens as a submenu like
   * {@link ActionSubmenu}. For a choice with no default to press — `onClick` is
   * never called.
   */
  menuOnly?: boolean;
  /** What the packed row and its submenu say, where `label` is a current value. */
  menuLabel?: ReactNode;
  /**
   * In the menu while the menu holds anything else; alone there, an inline
   * button instead of a ⋮ opening on one item. `showFrom` is ignored.
   */
  menuWhenShared?: boolean;
} & Pick<
  ButtonProps,
  // `variant="danger"` also turns the packed dropdown item red.
  | 'variant'
  | 'onClick'
  | 'href'
  | 'target'
  | 'rel'
  | 'disabled'
  | 'active'
  | 'className'
  | 'title'
  | 'aria-label'
>;

/** Descriptor for {@link ResponsiveActions}; interpreted by the parent, renders nothing on its own. */
export function Action(_props: ActionProps): null {
  return null;
}

/** Separator that renders as a divider when its surrounding actions are packed. */
export function ActionDivider(): null {
  return null;
}

/** Event key of a submenu opener; bare, it is the way back out. */
const SUBMENU_PREFIX = 'fm-submenu-';

/**
 * A group that opens as a submenu of the packed menu instead of running on into
 * it — for a list long enough to bury what is above it.
 */
export function ActionSubmenu(_props: {
  label: ReactNode;
  icon?: ReactNode;
  children: ReactNode;
}): null {
  return null;
}

/**
 * Menu-only content: `Dropdown.Item`s, headers, or a control of its own. It
 * never goes inline, and any `eventKey` it carries reaches the `onSelect` given
 * to {@link ResponsiveActions}.
 */
export function ActionItems(_props: { children: ReactNode }): null {
  return null;
}

type Props = {
  children: ReactNode;
  /** Dropdown alignment for the packed menu. */
  align?: 'start' | 'end';
  size?: ButtonProps['size'];
  /** Bootstrap spacing step between the inline buttons and the toggle. */
  gap?: 0 | 1 | 2 | 3;
  /** Variant for inline buttons that don't set their own, and for the toggle. */
  variant?: ButtonProps['variant'];
  toggle?: ReactNode;
  /** What the packed menu's toggle is, said in its tooltip. */
  toggleLabel?: string;
  /** Handles the `eventKey`s of whatever {@link ActionItems} puts in the menu. */
  onSelect?: SelectCallback;
  toggleRef?: Ref<HTMLButtonElement>;
  className?: string;
};

/**
 * In a fitting row (`Toolbar`, `FloatingWindowControls`) actions fold by what
 * fits, lowest `foldPriority` first; elsewhere by `showFrom`.
 */
export function ResponsiveActions({
  children,
  align = 'end',
  size,
  gap = 2,
  variant = 'secondary',
  toggle = <FaEllipsisV />,
  toggleLabel,
  toggleRef,
  onSelect,
  className,
}: Props): ReactElement {
  const matches = useBreakpointMatches();

  const online = useOnline();

  const [show, setShow] = useState(false);

  // Which submenu the packed menu is showing, by the index of its entry.
  const [submenu, setSubmenu] = useState<number | null>(null);

  const baseId = useId();

  const foldId = (index: number) => `${baseId}:${index}`;

  const foldItems: { id: string; priority: number; kind: 'fold' }[] = [];

  Children.forEach(children, (child, index) => {
    if (isValidElement(child) && child.type === Action) {
      const { showFrom, menuWhenShared, foldPriority } =
        child.props as ActionProps;

      const priority =
        showFrom === 'never' || menuWhenShared ? undefined : foldPriority;

      if (priority !== undefined) {
        foldItems.push({ id: foldId(index), priority, kind: 'fold' });
      }
    }
  });

  // Undefined outside a fitting row, where the breakpoints decide.
  const folded = useFitCollapsedSet(foldItems);

  const isOff = (props: Pick<ActionProps, 'disabled' | 'requiresOnline'>) =>
    props.disabled || (props.requiresOnline && !online);

  // `xs` has no min-width to match, so it is always on.
  const atLeast = (breakpoint: Breakpoint) =>
    breakpoint === 'xs' || matches[breakpoint];

  const isInline = (showFrom: NonNullable<ActionProps['showFrom']> = 'xs') =>
    showFrom !== 'never' && atLeast(showFrom);

  type Entry =
    | { kind: 'divider' }
    | { kind: 'items'; items: ReactNode; index: number }
    | {
        kind: 'submenu';
        label: ReactNode;
        icon?: ReactNode;
        items: ReactNode;
        index: number;
      }
    | { kind: 'action'; props: ActionProps; index: number; inline: boolean };

  const entries: Entry[] = [];

  Children.forEach(children, (child, index) => {
    if (!isValidElement(child)) {
      return;
    }

    if (child.type === ActionDivider) {
      entries.push({ kind: 'divider' });
    } else if (child.type === ActionSubmenu) {
      const props = child.props as {
        label: ReactNode;
        icon?: ReactNode;
        children: ReactNode;
      };

      entries.push({
        kind: 'submenu',
        label: props.label,
        icon: props.icon,
        items: props.children,
        index,
      });
    } else if (child.type === ActionItems) {
      entries.push({
        kind: 'items',
        items: (child.props as { children: ReactNode }).children,
        index,
      });
    } else if (child.type === Action) {
      const props = child.props as ActionProps;

      entries.push({
        kind: 'action',
        props,
        index,
        // Without a fold priority, or outside a fitting row, `showFrom` decides.
        inline:
          !props.menuWhenShared &&
          (folded && props.foldPriority !== undefined
            ? props.showFrom !== 'never' && !folded.has(foldId(index))
            : isInline(props.showFrom)),
      });
    }
  });

  const isPacked = (entry: Entry) =>
    entry.kind === 'items' ||
    entry.kind === 'submenu' ||
    (entry.kind === 'action' && !entry.inline);

  // Collapsing a single action into a dropdown costs more chrome than it saves,
  // so promote a lone packed action back to an inline button — unless it asked
  // for the menu with `never`, which is a decision, not a lack of room, or raw
  // items are holding the menu open anyway.
  const packedActions = entries.filter(
    (e): e is Extract<Entry, { kind: 'action' }> =>
      e.kind === 'action' && !e.inline,
  );

  // Not in a fitting row, where the toggle replacing the button would change
  // the very width that was measured.
  if (
    !folded &&
    packedActions.length === 1 &&
    packedActions[0].props.showFrom !== 'never' &&
    !entries.some((e) => e.kind === 'items' || e.kind === 'submenu')
  ) {
    packedActions[0].inline = true;
  }

  // `menuWhenShared` actions with nothing else packed beside them come out.
  if (
    !entries.some(
      (e) =>
        (e.kind === 'action' && !e.props.menuWhenShared && !e.inline) ||
        e.kind === 'items' ||
        e.kind === 'submenu',
    )
  ) {
    for (const entry of entries) {
      if (entry.kind === 'action' && entry.props.menuWhenShared) {
        entry.inline = true;
      }
    }
  }

  const lastPackedPos = entries.reduce(
    (pos, entry, i) => (isPacked(entry) ? i : pos),
    -1,
  );

  // Drop leading, trailing, and consecutive dividers left dangling by packing:
  // keep a divider only when packed content immediately precedes it and more
  // packed content still follows.
  const packed = entries.filter((entry, i) => {
    if (entry.kind !== 'divider') {
      return isPacked(entry);
    }

    const prev = entries[i - 1];

    return prev !== undefined && isPacked(prev) && i < lastPackedPos;
  });

  // Packed, an action's variants are plain items in the shared menu, so a
  // disabled action has to hand its state down to them itself.
  const renderPackedMenu = (menu: ReactNode, off: boolean | undefined) =>
    off
      ? Children.map(menu, (child) =>
          isValidElement<{ disabled?: boolean }>(child)
            ? cloneElement(child, { disabled: true })
            : child,
        )
      : menu;

  const renderButton = (
    {
      label,
      icon,
      showFrom,
      foldPriority: _foldPriority,
      labelPriority,
      variant: ownVariant,
      requiresOnline,
      disabled,
      menu,
      menuOnly,
      menuWhenShared: _menuWhenShared,
      menuLabel,
      ...rest
    }: ActionProps,
    key: number,
  ) => {
    const off = isOff({ disabled, requiresOnline });

    const dropdown = (content: ReactNode, tipProps?: TooltipTargetProps) => (
      <KeepOpenDropdown
        key={key}
        as={ButtonGroup}
        align={align}
        onSelect={onSelect}
      >
        <Dropdown.Toggle
          variant={ownVariant ?? variant}
          size={size}
          disabled={off}
          active={rest.active}
          className={rest.className}
          {...tipProps}
        >
          {content}
        </Dropdown.Toggle>

        <FmDropdownMenu>{menu}</FmDropdownMenu>
      </KeepOpenDropdown>
    );

    const split = (button: ReactNode) => (
      <KeepOpenDropdown
        key={key}
        as={ButtonGroup}
        align={align}
        onSelect={onSelect}
      >
        {button}

        <Dropdown.Toggle
          split
          variant={ownVariant ?? variant}
          size={size}
          disabled={off}
        />

        <FmDropdownMenu>{menu}</FmDropdownMenu>
      </KeepOpenDropdown>
    );

    const renderPlain = () => {
      if (menuOnly) {
        return dropdown(label);
      }

      const button = (
        <Button
          key={key}
          variant={ownVariant ?? variant}
          size={size}
          disabled={off}
          {...rest}
        >
          {label}
        </Button>
      );

      return menu ? split(button) : button;
    };

    // An inline action is icon-only unless `labelPriority` prints the label
    // beside the icon; where hidden it shows in the tooltip.
    return icon ? (
      <LongPressTooltip
        key={key}
        label={label}
        priority={labelPriority}
        fitId={`${foldId(key)}:label`}
        name={menuLabel}
      >
        {({ label: tipLabel, labelClassName, props: tipProps }) => {
          const content = (
            <>
              {icon}
              {labelPriority !== undefined && (
                <span className={labelClassName}> {tipLabel}</span>
              )}
            </>
          );

          if (menuOnly) {
            return dropdown(content, tipProps);
          }

          const button = (
            <Button
              variant={ownVariant ?? variant}
              size={size}
              disabled={off}
              {...rest}
              {...tipProps}
              aria-label={
                rest['aria-label'] ??
                (typeof label === 'string' ? label : undefined)
              }
            >
              {content}
            </Button>
          );

          return menu ? split(button) : button;
        }}
      </LongPressTooltip>
    ) : (
      renderPlain()
    );
  };

  const inlineEntries = entries.filter(
    (e): e is Extract<Entry, { kind: 'action' }> =>
      e.kind === 'action' && e.inline,
  );

  const inline = inlineEntries.map((e) => renderButton(e.props, e.index));

  const hasPacked = packed.some((entry) => entry.kind !== 'divider');

  // A packed `menuOnly` action opens as a submenu of its own, so its variants
  // are read under the name of the action they belong to rather than loose.
  const openEntry = entries.find(
    (entry) =>
      (entry.kind === 'submenu' ||
        (entry.kind === 'action' && entry.props.menuOnly)) &&
      entry.index === submenu,
  );

  const openSubmenu =
    openEntry?.kind === 'submenu'
      ? openEntry
      : openEntry?.kind === 'action'
        ? {
            label: openEntry.props.menuLabel ?? openEntry.props.label,
            icon: openEntry.props.icon,
            items: openEntry.props.menu,
          }
        : undefined;

  const openMenu = (next: boolean) => {
    setShow(next);

    if (!next) {
      setSubmenu(null);
    }
  };

  const renderToggle = () => {
    const button = (tipProps?: TooltipTargetProps) => (
      <Dropdown.Toggle
        variant={variant}
        size={size}
        {...tipProps}
        ref={(el: HTMLButtonElement | null) => {
          tipProps?.ref(el);

          if (typeof toggleRef === 'function') {
            toggleRef(el);
          } else if (toggleRef) {
            toggleRef.current = el;
          }
        }}
      >
        {toggle}
      </Dropdown.Toggle>
    );

    // Named only in the tooltip: the toggle is a glyph wherever it appears, and
    // the label would crowd a toolbar that packed its actions for want of room.
    return toggleLabel ? (
      <LongPressTooltip label={toggleLabel}>
        {({ props }) => button(props)}
      </LongPressTooltip>
    ) : (
      button()
    );
  };

  return (
    <div
      className={clsx(
        'd-inline-flex flex-nowrap align-items-center',
        `gap-${gap}`,
        className,
      )}
    >
      {inline}

      {hasPacked && (
        <Dropdown
          align={align}
          show={show}
          onToggle={openMenu}
          // Selecting closes the menu below, so that opening a submenu — the one
          // selection that must leave it up — can decline to.
          autoClose="outside"
          onSelect={(eventKey, e) => {
            const level = afterPrefix(String(eventKey), SUBMENU_PREFIX);

            if (level !== undefined) {
              setSubmenu(level === '' ? null : Number(level));

              return;
            }

            onSelect?.(eventKey, e);

            if (!keepsOpen(e)) {
              openMenu(false);
            }
          }}
        >
          {renderToggle()}

          <FmDropdownMenu level={submenu}>
            {openSubmenu && (
              <>
                <SubmenuHeader
                  icon={openSubmenu.icon}
                  title={openSubmenu.label}
                  backEventKey={SUBMENU_PREFIX}
                  kbd={false}
                />

                {openSubmenu.items}
              </>
            )}

            {!openSubmenu &&
              packed.map((entry, i) =>
                entry.kind === 'divider' ? (
                  <Dropdown.Divider key={`divider-${i}`} />
                ) : entry.kind === 'items' ? (
                  <Fragment key={entry.index}>{entry.items}</Fragment>
                ) : entry.kind === 'submenu' ? (
                  <Dropdown.Item
                    key={entry.index}
                    as="button"
                    eventKey={`${SUBMENU_PREFIX}${entry.index}`}
                  >
                    {entry.icon}
                    <MenuLabel>{entry.label}</MenuLabel>
                    <MenuGutter>
                      <FaChevronRight />
                    </MenuGutter>
                  </Dropdown.Item>
                ) : entry.props.menuOnly ? (
                  <Dropdown.Item
                    key={entry.index}
                    as="button"
                    disabled={isOff(entry.props)}
                    eventKey={`${SUBMENU_PREFIX}${entry.index}`}
                  >
                    {entry.props.icon}
                    <MenuLabel>
                      {entry.props.menuLabel ?? entry.props.label}
                    </MenuLabel>
                    <MenuGutter>
                      <FaChevronRight />
                      {entry.props.requiresOnline && <OfflineBadge />}
                    </MenuGutter>
                  </Dropdown.Item>
                ) : (
                  <Fragment key={entry.index}>
                    <Dropdown.Item
                      {...(entry.props.href
                        ? {
                            href: entry.props.href,
                            target: entry.props.target,
                            rel: entry.props.rel,
                          }
                        : ({ as: 'button', type: 'button' } as const))}
                      onClick={entry.props.onClick}
                      disabled={isOff(entry.props)}
                      active={entry.props.active}
                      className={clsx(
                        entry.props.variant === 'danger' && 'text-danger',
                        entry.props.className,
                      )}
                      title={entry.props.title}
                      aria-label={entry.props['aria-label']}
                    >
                      {entry.props.icon}
                      <MenuLabel>{entry.props.label}</MenuLabel>

                      {entry.props.requiresOnline && (
                        <MenuGutter>
                          <OfflineBadge />
                        </MenuGutter>
                      )}
                    </Dropdown.Item>

                    {renderPackedMenu(entry.props.menu, isOff(entry.props))}
                  </Fragment>
                ),
              )}
          </FmDropdownMenu>
        </Dropdown>
      )}
    </div>
  );
}
