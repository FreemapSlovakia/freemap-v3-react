import { useMessages } from '@features/l10n/l10nInjector.js';
import clsx from 'clsx';
import {
  createContext,
  type ElementType,
  type ReactElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
} from 'react';
import { Button, type ButtonProps, Modal } from 'react-bootstrap';
import { FaTimes, FaTrash } from 'react-icons/fa';
import { askBeforeClosing } from '../modalCloseGuard.js';
import classes from './FmModalFooter.module.css';
import { LongPressTooltip } from './LongPressTooltip.js';
import { useModalEscape } from './Modal.js';

const DISMISS_PRIORITY = -1;

/** More than a classic scrollbar takes. */
const RESTORE_MARGIN = 24;

/** Labels of this priority and below are collapsed. */
const FooterCollapse = createContext(Number.NEGATIVE_INFINITY);

type Props = {
  className?: string;
  children: ReactNode;
  /** A row outside a modal: the element to render instead of `Modal.Footer`. */
  as?: ElementType;
};

/**
 * A `Modal.Footer` that keeps its buttons on one line: when they don't fit,
 * labels drop to their tooltips one priority at a time — the dismiss button's
 * first, then each {@link FmFooterButton}'s by its `priority` — only as far as
 * the row needs. It measures with every label shown, so the reading never
 * depends on what it decides.
 */
export function FmModalFooter({
  className,
  children,
  as: Row = Modal.Footer,
}: Props): ReactElement {
  const [el, setEl] = useState<HTMLElement | null>(null);

  const [threshold, setThreshold] = useState(Number.NEGATIVE_INFINITY);

  const measure = useCallback(() => {
    if (!el?.isConnected) {
      return;
    }

    const available = el.getBoundingClientRect().width;

    if (!available) {
      return; // laid out nowhere, so there is nothing to compare against
    }

    el.classList.add(classes.measure);

    const full = el.getBoundingClientRect().width;

    const widths = new Map<number, number>();

    for (const label of el.querySelectorAll<HTMLElement>(`.${classes.label}`)) {
      const priority = Number(label.dataset['priority']);

      // Hiding a label frees the button's gap before it too.
      const gap = label.previousElementSibling
        ? Number.parseFloat(getComputedStyle(label.parentElement!).columnGap) ||
          0
        : 0;

      widths.set(
        priority,
        (widths.get(priority) ?? 0) + label.getBoundingClientRect().width + gap,
      );
    }

    el.classList.remove(classes.measure);

    const byPriority = [...widths].sort(([a], [b]) => a - b);

    const thresholdFor = (room: number) => {
      let required = full;

      let next = Number.NEGATIVE_INFINITY;

      for (const [priority, width] of byPriority) {
        if (required <= room) {
          break;
        }

        required -= width;

        next = priority;
      }

      return next;
    };

    const tight = thresholdFor(available);

    // Showing labels can take room away (a scrollbar comes with the taller
    // row), so they return only with a margin to spare, or it loops.
    // TODO: a content-sized row shrinks as its labels drop, so they never return;
    // after content shrinks, labels fitting with less than the margin stay hidden.
    const loose = thresholdFor(available - RESTORE_MARGIN);

    setThreshold((prev) => Math.min(Math.max(prev, tight), loose));
  }, [el]);

  // Every render: labels change with the language, and buttons come and go.
  useLayoutEffect(measure);

  useEffect(() => {
    if (!el || !window.ResizeObserver) {
      return;
    }

    const ro = new ResizeObserver(measure);

    ro.observe(el);

    return () => ro.disconnect();
  }, [el, measure]);

  return (
    <FooterCollapse value={threshold}>
      <Row ref={setEl} className={className}>
        {children}
      </Row>
    </FooterCollapse>
  );
}

type LabelProps = {
  priority: number;
  className: string;
  children: ReactNode;
};

/** A label the footer measures, grouped by its priority. */
function CollapsibleLabel({ priority, className, children }: LabelProps) {
  return (
    <span className={clsx(className, classes.label)} data-priority={priority}>
      {children}
    </span>
  );
}

/**
 * A label of something other than an {@link FmFooterButton} — a dropdown's
 * toggle, say — that the footer drops the same way.
 */
export function FmCollapsibleLabel({
  priority,
  children,
}: {
  priority: number;
  children: ReactNode;
}): ReactElement {
  const threshold = useContext(FooterCollapse);

  return (
    <CollapsibleLabel
      priority={priority}
      className={priority <= threshold ? 'd-none' : ''}
    >
      {children}
    </CollapsibleLabel>
  );
}

type FooterButtonProps = {
  icon: ReactNode;
  label: ReactNode;
  kbd?: string;
  /**
   * The higher, the longer the label stays when room runs out. Defaults to 1
   * for a `primary` button, 0 otherwise; the dismiss button is below both.
   */
  priority?: number;
  /** With `kbd="Esc"`, Escape in the enclosing `Modal` does it too. */
  onClick?: () => void;
} & Omit<ButtonProps, 'children' | 'onClick'>;

/**
 * A footer button whose label gives way to its tooltip once the footer has no
 * room left for it. Outside an `FmModalFooter` it is a plain icon-and-label
 * button.
 */
export function FmFooterButton({
  priority,
  ...rest
}: FooterButtonProps): ReactElement {
  // `Button` itself renders `primary` when no variant is given.
  return (
    <CollapsibleButton
      {...rest}
      priority={priority ?? ((rest.variant ?? 'primary') === 'primary' ? 1 : 0)}
    />
  );
}

function CollapsibleButton({
  icon,
  label,
  kbd,
  priority,
  onClick,
  ...rest
}: FooterButtonProps & { priority: number }): ReactElement {
  const threshold = useContext(FooterCollapse);

  // Disabled, Escape does nothing rather than close.
  useModalEscape(
    kbd === 'Esc' ? (rest.disabled ? () => {} : onClick) : undefined,
  );

  return (
    // Disabled too, or a collapsed button would be a bare icon nothing names.
    <LongPressTooltip
      label={label}
      kbd={kbd}
      hideLabel={priority <= threshold}
      disabled={rest.disabled}
    >
      {({ props, label: content, labelClassName }) => (
        <Button {...rest} {...props} onClick={onClick}>
          {icon}

          <CollapsibleLabel priority={priority} className={labelClassName}>
            {content}
          </CollapsibleLabel>
        </Button>
      )}
    </LongPressTooltip>
  );
}

/** The footer's Delete, for what the form edits; disabled while it runs. */
export function FmDeleteButton({
  onClick,
  disabled,
}: {
  /** A promise returned keeps the button disabled until it settles. */
  onClick: () => unknown;
  disabled?: boolean;
}): ReactElement {
  const m = useMessages();

  const [pending, setPending] = useState(false);

  const handleClick = async () => {
    setPending(true);

    try {
      await onClick();
    } finally {
      setPending(false);
    }
  };

  return (
    <CollapsibleButton
      variant="danger"
      icon={<FaTrash />}
      label={m?.general.delete}
      priority={0}
      onClick={handleClick}
      disabled={disabled || pending}
    />
  );
}

type DismissProps = {
  label: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  /** For the question `askBeforeClosing` asks itself, which it must not ask. */
  unguarded?: boolean;
};

/**
 * The footer's dismiss button, the first to drop to its glyph: the ✕, the
 * variant and the last position already name it. It asks before losing a form
 * being edited (`useDirtyForm`).
 */
export function FmDismissButton({
  label,
  onClick,
  disabled,
  unguarded,
}: DismissProps): ReactElement {
  return (
    <CollapsibleButton
      variant="dark"
      icon={<FaTimes />}
      label={label}
      kbd="Esc"
      priority={DISMISS_PRIORITY}
      onClick={unguarded ? onClick : () => askBeforeClosing(onClick)}
      disabled={disabled}
    />
  );
}
