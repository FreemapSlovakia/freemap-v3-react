import { type ReactElement, type ReactNode, useState } from 'react';
import { Button, ToggleButton } from 'react-bootstrap';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { BASIC_KINDS, TRANSPORT_KINDS } from '../model/transports.js';
import { useEventsMessages } from '../translations/useEventsMessages.js';

type Props = {
  idPrefix: string;
  value: readonly string[];
  onChange: (value: string[]) => void;
  /** A toggle before the activities, such as "any"; `id` suffixes its DOM id. */
  leading?: { id: string; value: string; label: ReactNode };
};

const EXTRA_KINDS: ReadonlySet<string> = new Set(
  TRANSPORT_KINDS.map(({ kind }) => kind).filter((k) => !BASIC_KINDS.has(k)),
);

/** The activity toggles: the basic ones, and the rest behind More. */
export function ActivityToggles({
  idPrefix,
  value,
  onChange,
  leading,
}: Props): ReactElement {
  const em = useEventsMessages();

  const [open, setOpen] = useState(false);

  // A non-basic activity once selected stays shown, so unpicking it doesn't hide it.
  const [kept, setKept] = useState<ReadonlySet<string>>(new Set());

  const unkept = value.filter(
    (kind) => EXTRA_KINDS.has(kind) && !kept.has(kind),
  );

  if (unkept.length) {
    setKept(kept.union(new Set(unkept)));
  }

  const extra = TRANSPORT_KINDS.filter(
    ({ kind }) => !BASIC_KINDS.has(kind) && (open || kept.has(kind)),
  );

  const toggle = (v: string, label: ReactNode, id = v) => (
    <ToggleButton
      key={v}
      id={`${idPrefix}-${id}`}
      type="checkbox"
      variant="outline-primary"
      value={v}
      checked={value.includes(v)}
      onChange={(e) =>
        onChange(
          e.currentTarget.checked
            ? [...value, v]
            : value.filter((x) => x !== v),
        )
      }
    >
      {label}
    </ToggleButton>
  );

  const activity = ({
    kind,
    icon,
  }: (typeof TRANSPORT_KINDS)[number]): ReactElement =>
    toggle(
      kind,
      <>
        {icon}
        {em?.activity[kind] ?? kind}
      </>,
    );

  return (
    <div className="d-flex flex-wrap gap-2">
      {leading && toggle(leading.value, leading.label, leading.id)}

      {TRANSPORT_KINDS.filter(({ kind }) => BASIC_KINDS.has(kind)).map(
        activity,
      )}

      {extra.length > 0 && <div className="vr" />}

      {extra.map(activity)}

      <Button
        variant="secondary"
        onClick={() => {
          if (open) {
            setKept(new Set(value.filter((k) => EXTRA_KINDS.has(k))));
          }

          setOpen(!open);
        }}
      >
        {open ? (
          <>
            <FaChevronLeft />
            {em?.form.fewerActivities}
          </>
        ) : (
          <>
            {em?.form.moreActivities}
            <FaChevronRight />
          </>
        )}
      </Button>
    </div>
  );
}
