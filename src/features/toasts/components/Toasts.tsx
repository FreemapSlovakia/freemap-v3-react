import type { RootAction } from '@app/store/rootAction.js';
import { getMessageByKey, useMessages } from '@features/l10n/l10nInjector.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { Leaves } from '@shared/types/common.js';
import {
  type ReactElement,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useDispatch } from 'react-redux';
import type { Messages } from '@/translations/messagesInterface.js';
import {
  type ToastAction,
  toastsRemove,
  toastsRestartTimeout,
  toastsSetPinned,
  toastsStopTimeout,
} from '../model/actions.js';
import { Toast } from './Toast.js';
import classes from './Toasts.module.css';

function resolveMessage(
  m: unknown,
  messageKey: string,
  messageParams?: Record<string, unknown>,
): ReactNode {
  const v = getMessageByKey(m, messageKey);

  if (typeof v === 'string') {
    return v;
  }

  if (typeof v === 'function') {
    return v.call(undefined, messageParams);
  }

  return '…';
}

// Resolves a toast message from a lazily-loaded per-feature bundle, re-running
// when the language changes so the text follows language switches.
function LazyToastMessage<T extends Record<string, unknown>>({
  loader,
  messageKey,
  messageParams,
}: {
  loader: (language: string) => Promise<T>;
  messageKey: Leaves<T>;
  messageParams?: Record<string, unknown>;
}): ReactElement {
  const language = useAppSelector((state) => state.l10n.language);

  const [messages, setMessages] = useState<T>();

  useEffect(() => {
    let cancelled = false;

    loader(language).then((m) => {
      if (!cancelled) {
        setMessages(m);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [loader, language]);

  return (
    <>
      {messages === undefined
        ? '…'
        : resolveMessage(messages, messageKey, messageParams)}
    </>
  );
}

function tx(m: Messages | undefined, toastAction: ToastAction) {
  if ('name' in toastAction) {
    return toastAction.name;
  }

  const v = getMessageByKey(m, toastAction.nameKey);

  if (typeof v === 'string') {
    return v;
  }

  if (v instanceof Function) {
    return v.call(undefined);
  }

  return '…';
}

export function Toasts(): ReactElement {
  const m = useMessages();

  const dispatch = useDispatch();

  const toasts = useAppSelector((state) => state.toasts.toasts);

  const items = useMemo(
    () =>
      Object.values(toasts)
        .map(
          ({
            id,
            actions,
            style,
            noClose,
            timeout,
            timeoutSince,
            pinned,
            ...rest
          }) => {
            const msg = rest.messageLoader ? (
              <LazyToastMessage
                key={id}
                loader={rest.messageLoader}
                messageKey={rest.messageKey}
                messageParams={rest.messageParams}
              />
            ) : (
              resolveMessage(m, rest.messageKey, rest.messageParams)
            );

            return {
              id,
              actions,
              style,
              msg,
              noClose,
              timeout,
              timeoutSince,
              pinned,
            };
          },
        )
        .reverse(),
    [m, toasts],
  );

  // Removed toasts stay rendered at their last place until their exit
  // animation ends.
  const [prevItems, setPrevItems] = useState(items);

  const [leaving, setLeaving] = useState<
    { item: (typeof items)[number]; index: number }[]
  >([]);

  if (items !== prevItems) {
    const ids = new Set(items.map(({ id }) => id));

    setLeaving((leaving) => [
      ...leaving.filter(({ item }) => !ids.has(item.id)),
      ...prevItems.flatMap((item, index) =>
        ids.has(item.id) ? [] : [{ item, index }],
      ),
    ]);

    setPrevItems(items);
  }

  const shown: ((typeof items)[number] & { leaving?: boolean })[] = [...items];

  // TODO the index is from `prevItems`, so with several leaving at once, or a
  // toast arriving meanwhile, a leaving one can land a place off.
  for (const { item, index } of leaving) {
    shown.splice(Math.min(index, shown.length), 0, { ...item, leaving: true });
  }

  const handleLeft = (id: string) =>
    setLeaving((leaving) => leaving.filter(({ item }) => item.id !== id));

  const handleAction = (id: string, action?: RootAction | RootAction[]) => {
    // TODO use some action flag to indicate that we want the action to close the toast
    dispatch(toastsRemove(id));

    if (action) {
      if (Array.isArray(action)) {
        for (const a of action) {
          dispatch(a);
        }
      } else {
        dispatch(action);
      }
    }
  };

  const handleClose = (id: string) => {
    const { onClose } = toasts[id] ?? {};

    // Before the removal: an `onClose` that invalidates whatever the toast
    // was derived from gets to take it down itself, rather than racing a
    // producer that would see the removal and put it straight back.
    if (onClose) {
      for (const a of Array.isArray(onClose) ? onClose : [onClose]) {
        dispatch(a);
      }
    }

    dispatch(toastsRemove(id));
  };

  return (
    // fm-toasts: a hook for scripts/manual-screenshots.mjs; prod hashes module classes.
    <div className={`${classes.toasts} fm-toasts`}>
      {shown.map(
        ({
          id,
          actions,
          style,
          msg,
          noClose,
          timeout,
          timeoutSince,
          pinned,
          leaving,
        }) => {
          return (
            <Toast
              key={id}
              id={id}
              message={msg}
              style={style}
              noClose={noClose}
              onAction={handleAction}
              onClose={handleClose}
              actions={actions.map((action) => ({
                ...action,
                name: tx(m, action),
              }))}
              timeout={timeout}
              timeoutSince={timeoutSince}
              pinned={pinned}
              leaving={leaving}
              onLeft={handleLeft}
              onKeepOpen={(id) => {
                dispatch(toastsSetPinned({ id, pinned: true }));
                dispatch(toastsStopTimeout(id));
              }}
              onTimeoutStop={() => dispatch(toastsStopTimeout(id))}
              onTimeoutRestart={() =>
                dispatch(toastsRestartTimeout({ id, timeoutSince: Date.now() }))
              }
            />
          );
        },
      )}
    </div>
  );
}
