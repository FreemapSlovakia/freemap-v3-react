import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

/** A label, or an action that folds into ⋮; a label goes before an action of the same priority. */
type Kind = 'label' | 'fold';

type Item = { priority: number; kind: Kind; seq: number };

type FitContextValue = {
  register: (id: string, priority: number, kind: Kind) => () => void;
  collapsed: ReadonlySet<string>;
};

const FitContext = createContext<FitContextValue | null>(null);

/**
 * Whether an item of the nearest {@link useFitScope} is collapsed; undefined
 * outside a scope or without a priority, where the caller decides on its own.
 */
export function useFitCollapsed(
  priority: number | undefined,
  kind: Kind,
  id?: string,
): boolean | undefined {
  const ctx = useContext(FitContext);

  const ownId = useId();

  const key = id ?? ownId;

  const register = ctx?.register;

  useLayoutEffect(() => {
    if (!register || priority === undefined) {
      return;
    }

    return register(key, priority, kind);
  }, [register, key, priority, kind]);

  return ctx && priority !== undefined ? ctx.collapsed.has(key) : undefined;
}

/** Several items registered by one component, such as a row of actions. */
export function useFitCollapsedSet(
  items: { id: string; priority: number; kind: Kind }[],
): ReadonlySet<string> | undefined {
  const ctx = useContext(FitContext);

  const register = ctx?.register;

  // A stable dependency for a list rebuilt on every render; ids hold no spaces.
  const signature = items
    .map(({ id, priority, kind }) => `${id} ${priority} ${kind}`)
    .join('\n');

  useLayoutEffect(() => {
    if (!register || !signature) {
      return;
    }

    const unregister = signature.split('\n').map((line) => {
      const [id = '', priority, kind] = line.split(' ');

      return register(id, Number(priority), kind as Kind);
    });

    return () => {
      for (const fn of unregister) {
        fn();
      }
    };
  }, [register, signature]);

  return ctx?.collapsed;
}

function horizontal(style: CSSStyleDeclaration, prop: 'margin' | 'padding') {
  return (
    (Number.parseFloat(style[`${prop}Left`]) || 0) +
    (Number.parseFloat(style[`${prop}Right`]) || 0)
  );
}

/** The width the content would take unconstrained, margins included. */
function naturalWidth(content: HTMLElement): number {
  const { width } = content.style;

  content.style.width = 'max-content';

  const natural = content.getBoundingClientRect().width;

  content.style.width = width;

  return natural + horizontal(getComputedStyle(content), 'margin');
}

function innerWidth(el: HTMLElement): number {
  return el.clientWidth - horizontal(getComputedStyle(el), 'padding');
}

/**
 * The most the content can be given: within a scroller, its parent's inner
 * width less the scroller's own spacing; without one, the content's parent.
 */
function room(host: HTMLElement, scroller: boolean): number {
  if (!scroller) {
    return innerWidth(host);
  }

  const style = getComputedStyle(host);

  const outer = host.parentElement
    ? innerWidth(host.parentElement)
    : host.clientWidth;

  return outer - horizontal(style, 'margin') - horizontal(style, 'padding');
}

/**
 * Collapses registered items, lowest priority first, while the row's content
 * outgrows its scroller's room, and restores them once their width fits again.
 */
export function useFitScope(): {
  contentRef: (el: HTMLElement | null) => void;
  value: FitContextValue | null;
} {
  const items = useRef(new Map<string, Item>());

  /** Kept past unregistering, so an item that comes back keeps its place. */
  const seqs = useRef(new Map<string, number>());

  /** Collapsed items, in the order they went. */
  const [stack, setStack] = useState<string[]>([]);

  /**
   * The content's natural width with exactly these items collapsed, keyed by
   * them: a folded action's own label unregisters, so a count would shift.
   */
  const needs = useRef(new Map<string, number>());

  /** The room a set was found not to fit by the scroller's own overflow. */
  const blocked = useRef(new Map<string, number>());

  const [content, setContent] = useState<HTMLElement | null>(null);

  /** Bumped by a resize or a registration: the measurement runs only then. */
  const [tick, setTick] = useState(0);

  const register = useCallback((id: string, priority: number, kind: Kind) => {
    let itemSeq = seqs.current.get(id);

    if (itemSeq === undefined) {
      itemSeq = seqs.current.size;

      seqs.current.set(id, itemSeq);
    }

    items.current.set(id, { priority, kind, seq: itemSeq });

    setTick((n) => n + 1);

    return () => {
      items.current.delete(id);

      setTick((n) => n + 1);
    };
  }, []);

  const scroller = content?.closest('.fm-ib-scroller');

  const inScroller = scroller instanceof HTMLElement;

  // What the room is read from: the scroller, or else the content's parent.
  const host = inScroller ? scroller : (content?.parentElement ?? null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `tick` is what asks for a new measurement
  useLayoutEffect(() => {
    if (!content || !host) {
      return;
    }

    // An unmounted item stays in the stack, so a folded action's label returns
    // collapsed; one left on top is gone for good and must not block the rest.
    const top = stack.at(-1);

    if (top !== undefined && !items.current.has(top)) {
      setStack(stack.slice(0, -1));

      return;
    }

    // A hidden row (`d-none`) has no room to fit into; it keeps its state.
    if (content.getClientRects().length === 0) {
      return;
    }

    // Whole pixels on both sides, so collapsing and expanding agree at the edge.
    const need = Math.ceil(naturalWidth(content));

    const available = Math.floor(room(host, inScroller));

    const key = stack.join(' ');

    // The content changed under the same state: other sets' widths are stale.
    const known = needs.current.get(key);

    if (known !== undefined && known !== need) {
      needs.current.clear();

      blocked.current.clear();
    }

    needs.current.set(key, need);

    // The scroller's own overflow too: anything the natural width misses.
    if (
      need > available ||
      (inScroller && host.scrollWidth > host.clientWidth)
    ) {
      // Or the expand below would undo it.
      blocked.current.set(key, available + 1);

      const next = [...items.current]
        .filter(([id]) => !stack.includes(id))
        .sort(
          ([, a], [, b]) =>
            a.priority - b.priority ||
            (a.kind === b.kind ? 0 : a.kind === 'label' ? -1 : 1) ||
            b.seq - a.seq,
        )[0];

      if (next) {
        // TODO: one item per synchronous re-render; collapse several at once if a row ever nears React's nested-update limit.
        setStack([...stack, next[0]]);
      }

      return;
    }

    if (stack.length === 0) {
      return;
    }

    const prev = stack.slice(0, -1).join(' ');

    const before = Math.max(
      needs.current.get(prev) ?? 0,
      blocked.current.get(prev) ?? 0,
    );

    if (before <= available) {
      setStack(stack.slice(0, -1));
    }
  }, [content, host, inScroller, stack, tick]);

  // The room changes with the row, the need with whatever the items show — the
  // children too, as a block-level row keeps its size when one of them grows.
  useLayoutEffect(() => {
    if (!content || !host) {
      return;
    }

    const bump = () => setTick((n) => n + 1);

    const observer = new ResizeObserver(bump);

    const observeAll = () => {
      for (const el of [
        host,
        host.parentElement,
        content,
        ...content.children,
      ]) {
        if (el) {
          observer.observe(el);
        }
      }
    };

    observeAll();

    const mutations = new MutationObserver(() => {
      observeAll();

      bump();
    });

    mutations.observe(content, { childList: true });

    return () => {
      observer.disconnect();

      mutations.disconnect();
    };
  }, [content, host]);

  const collapsed = useMemo(() => new Set(stack), [stack]);

  // Live only once the content is placed and its room can be read.
  const value = useMemo(
    () => (host ? { register, collapsed } : null),
    [host, register, collapsed],
  );

  return { contentRef: setContent, value };
}

export function FitProvider({
  value,
  children,
}: {
  value: FitContextValue | null;
  children: ReactNode;
}): ReactNode {
  return <FitContext value={value}>{children}</FitContext>;
}
