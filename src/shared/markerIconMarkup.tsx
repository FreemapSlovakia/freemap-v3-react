import { Component, type ReactElement, useLayoutEffect, useRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';

// Marker content is stateless SVG: each look renders once, in one hidden root,
// and every marker gets a copy of its markup.
const iconHtml = new Map<string, string>();

type Receiver = (html: string) => void;

/** Who waits for a look still rendering, by its key. */
const waiting = new Map<string, Set<Receiver>>();

/** Looks to render, each under a request number of its own. */
const pending = new Map<string, { icon: ReactElement; request: number }>();

let iconRoot: Root | undefined;

let requests = 0;

/** A look rendered once and unshared: keyless, or props that don't serialise. */
const UNSHARED = 'unshared:';

/** Hands a rendered look's markup to whoever waits for it. */
function settle(id: string, html: string, failed = false) {
  // A failure blanks only the markers waiting now; the look is tried again.
  if (!failed && !id.startsWith(UNSHARED)) {
    iconHtml.set(id, html);
  }

  for (const receive of waiting.get(id) ?? []) {
    receive(html);
  }

  waiting.delete(id);

  pending.delete(id);
}

function CapturedIcon({
  id,
  children,
}: {
  id: string;
  children: ReactElement;
}): ReactElement {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    settle(id, ref.current!.innerHTML);
  }, [id]);

  return <div ref={ref}>{children}</div>;
}

/** One look that throws leaves its markers blank, not all in the batch. */
class IconBoundary extends Component<
  { id: string; children: ReactElement },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Marker icon not rendered', error);

    settle(this.props.id, '', true);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * The markup `icon` renders to, handed to `receive` — at once when a look of
 * this `key` (`markerIconKey`) is cached, else once rendered; empty on failure.
 * Without a key the look renders on its own and isn't kept.
 */
export function markerIconMarkup(
  key: string | undefined,
  icon: ReactElement,
  receive: Receiver,
): void {
  const id = key ?? `${UNSHARED}${++requests}`;

  const html = iconHtml.get(id);

  if (html !== undefined) {
    receive(html);

    return;
  }

  const receivers = waiting.get(id);

  if (receivers) {
    receivers.add(receive);

    return;
  }

  // Looks are few (colour × glyph); a bound keeps arbitrary labels in check.
  if (iconHtml.size > 5000) {
    iconHtml.clear();
  }

  waiting.set(id, new Set([receive]));

  pending.set(id, { icon, request: ++requests });

  // Once for a whole batch of new looks, not once each.
  if (!renderQueued) {
    renderQueued = true;

    queueMicrotask(renderPending);
  }
}

let renderQueued = false;

function renderPending() {
  renderQueued = false;

  iconRoot ??= createRoot(document.createElement('div'));

  // Keyed by the request too: a look asked for again after the cache dropped
  // it mounts anew, so its effect runs again.
  iconRoot.render(
    [...pending].map(([id, { icon, request }]) => (
      <IconBoundary key={`${id}#${request}`} id={id}>
        <CapturedIcon id={id}>{icon}</CapturedIcon>
      </IconBoundary>
    )),
  );
}
