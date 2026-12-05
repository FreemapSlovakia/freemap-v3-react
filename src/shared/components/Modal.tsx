import type { ModalHandle } from '@restart/ui/Modal';
import { askBeforeClosing } from '@shared/modalCloseGuard.js';
import {
  type ComponentProps,
  createContext,
  type ReactElement,
  type Ref,
  type RefObject,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
} from 'react';
import { Modal as BootstrapModal } from 'react-bootstrap';

type Props = ComponentProps<typeof BootstrapModal> & {
  /**
   * Which view the modal shows, for one that swaps a list for a form: going
   * back to the view left before restores where its body was scrolled.
   */
  view?: string;
};

/** What Escape does instead of closing: the footer's dismiss button's action. */
const ModalEscape = createContext<RefObject<(() => void) | null> | null>(null);

/**
 * Makes Escape in the enclosing `Modal` do `handler` instead of closing it —
 * for the footer's one way out. The last one mounted wins.
 */
export function useModalEscape(handler: (() => void) | undefined): void {
  const onEscape = useContext(ModalEscape);

  useEffect(() => {
    if (!onEscape || !handler) {
      return;
    }

    onEscape.current = handler;

    return () => {
      if (onEscape.current === handler) {
        onEscape.current = null;
      }
    };
  }, [onEscape, handler]);
}

function useViewScroll(
  modalRef: RefObject<ModalHandle | null>,
  show: boolean | undefined,
  view: string | undefined,
) {
  // The body's scroll as last seen; it is gone by the time the view changes.
  const lastTop = useRef(0);

  const stack = useRef<{ view: string | undefined; top: number }[]>([]);

  const prevView = useRef(view);

  const tracked = view !== undefined;

  useEffect(() => {
    const dialog = modalRef.current?.dialog;

    if (!show || !tracked || !dialog) {
      return;
    }

    // Capture: a scroll does not bubble.
    const onScroll = (e: Event) => {
      const target = e.target;

      if (
        target instanceof HTMLElement &&
        target.classList.contains('modal-body')
      ) {
        lastTop.current = target.scrollTop;
      }
    };

    dialog.addEventListener('scroll', onScroll, {
      capture: true,
      passive: true,
    });

    return () => dialog.removeEventListener('scroll', onScroll, true);
  }, [modalRef, show, tracked]);

  useEffect(() => {
    if (!show) {
      stack.current = [];

      lastTop.current = 0;
    }
  }, [show]);

  useLayoutEffect(() => {
    if (view === prevView.current) {
      return;
    }

    const body =
      modalRef.current?.dialog?.querySelector<HTMLElement>('.modal-body');

    const back = stack.current.at(-1);

    if (back && back.view === view) {
      stack.current.pop();

      // Unless the view has scrolled itself, as to a just-saved row.
      if (body && body.scrollTop === 0) {
        body.scrollTop = back.top;
      }
    } else {
      stack.current.push({ view: prevView.current, top: lastTop.current });
    }

    lastTop.current = body?.scrollTop ?? 0;

    prevView.current = view;
  }, [modalRef, view]);
}

function GuardedModal({
  onHide,
  onEscapeKeyDown,
  view,
  children,
  ...props
}: Props): ReactElement {
  const onEscape = useRef<(() => void) | null>(null);

  const modalRef = useRef<ModalHandle>(null);

  useViewScroll(modalRef, props.show, view);

  return (
    <BootstrapModal
      {...props}
      // Typed as its div, the ref gets @restart/ui's handle.
      ref={modalRef as unknown as Ref<HTMLDivElement>}
      onHide={onHide && (() => askBeforeClosing(() => onHide()))}
      onEscapeKeyDown={(e) => {
        onEscapeKeyDown?.(e);

        if (!e.defaultPrevented && onEscape.current) {
          e.preventDefault();

          onEscape.current();
        }
      }}
    >
      <ModalEscape value={onEscape}>{children}</ModalEscape>
    </BootstrapModal>
  );
}

/**
 * react-bootstrap's `Modal` whose ×, Escape and backdrop ask before losing a
 * form being edited (`useDirtyForm`). Escape does what the footer's
 * `FmDismissButton` does, so a form's Cancel goes back to its list. Not for the
 * question itself.
 */
export const Modal = Object.assign(GuardedModal, {
  Header: BootstrapModal.Header,
  Title: BootstrapModal.Title,
  Body: BootstrapModal.Body,
  Footer: BootstrapModal.Footer,
  Dialog: BootstrapModal.Dialog,
});
