import { setActiveModal } from '@app/store/actions.js';
import { useContentReportMessages } from '@features/contentReport/translations/useContentReportMessages.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { toastsAdd } from '@features/toasts/model/actions.js';
import { COMMENT_EDIT_WINDOW_MS, type Comment } from '@shared/comments.js';
import { HintTooltip } from '@shared/components/HintTooltip.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import { LinkedText } from '@shared/components/Markdown.js';
import { useConfirm } from '@shared/components/ModalProvider.js';
import { UserChip } from '@shared/components/UserChip.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useDateTimeFormat } from '@shared/hooks/useDateTimeFormat.js';
import {
  type FocusEvent,
  type ReactElement,
  type ReactNode,
  useState,
} from 'react';
import { Button, Form } from 'react-bootstrap';
import { FaEdit, FaFlag, FaTrash } from 'react-icons/fa';
import classes from './CommentThread.module.css';

type ThreadProps = {
  comments: Comment[] | undefined;
  /** What the comments are on, naming who removed one. */
  ownerKind: 'event' | 'picture';
  /** Who may remove anyone's comment there: the organizer or the uploader. */
  ownerId: number | null;
  /** Whether the user moderates these comments. */
  moderator: boolean;
  disabled?: boolean;
  onEdit: (id: number, comment: string) => void;
  onDelete: (id: number) => void;
  onReport: (id: number) => void;
};

/** A thread, oldest first, with its author's edit, the delete and the report. */
export function CommentThread({
  comments,
  ownerKind,
  ownerId,
  moderator,
  disabled,
  onEdit,
  onDelete,
  onReport,
}: ThreadProps): ReactElement | null {
  const m = useMessages();

  const crm = useContentReportMessages();

  const userId = useAppSelector((state) => state.auth.user?.id);

  const confirm = useConfirm();

  const [editing, setEditing] = useState<{ id: number; text: string } | null>(
    null,
  );

  const dateFormat = useDateTimeFormat({
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  if (!comments) {
    return null;
  }

  if (!comments.length) {
    return (
      <p>
        <i>{m?.comments.none}</i>
      </p>
    );
  }

  return (
    <>
      {comments.map((c) => {
        const time = dateFormat.format(c.createdAt);

        if (c.deletedBy || !c.user) {
          return (
            <p key={c.id} className="small fst-italic text-body-secondary">
              {time} ·{' '}
              <HintTooltip hint={c.deletedAt && dateFormat.format(c.deletedAt)}>
                {
                  {
                    author: m?.comments.deleted,
                    owner: m?.comments.removedByOwner[ownerKind],
                    moderator: m?.comments.removedByModerator,
                  }[c.deletedBy ?? 'author']
                }
              </HintTooltip>
            </p>
          );
        }

        const own = userId !== undefined && c.user.id === userId;

        // TODO the icon outlives the hour while nothing re-renders; the API
        // then refuses the edit with a toast.
        const canEdit =
          own && Date.now() - c.createdAt.getTime() < COMMENT_EDIT_WINDOW_MS;

        const canDelete =
          userId !== undefined && (own || ownerId === userId || moderator);

        return (
          <div key={c.id} className={`mb-3 ${classes['comment']}`}>
            <div className="d-flex flex-wrap align-items-center column-gap-2 small">
              {/* One flex item: the chip is an avatar and a name side by side. */}
              <span className="d-inline-flex align-items-center">
                <UserChip user={c.user} />
              </span>

              <span className="text-body-secondary">{time}</span>

              {c.editedAt && (
                <span className="text-body-secondary">
                  (
                  <HintTooltip hint={dateFormat.format(c.editedAt)}>
                    {m?.comments.edited}
                  </HintTooltip>
                  )
                </span>
              )}

              {/* The actions wrap together, never one apart; their padding is
                the touch target of `doc/ui-conventions.md`, tiling with no gap. */}
              <span className="d-inline-flex">
                {canEdit && editing?.id !== c.id && (
                  <LongPressTooltip label={m?.general.modify}>
                    {({ props }) => (
                      <Button
                        variant="link"
                        size="sm"
                        className="px-1 py-2 my-n2"
                        disabled={disabled}
                        onClick={() =>
                          setEditing({ id: c.id, text: c.comment ?? '' })
                        }
                        {...props}
                      >
                        <FaEdit />
                      </Button>
                    )}
                  </LongPressTooltip>
                )}

                {canDelete && (
                  <LongPressTooltip label={m?.general.delete}>
                    {({ props }) => (
                      <Button
                        variant="link"
                        size="sm"
                        className="px-1 py-2 my-n2 link-danger"
                        disabled={disabled}
                        onClick={async () => {
                          if (
                            await confirm({
                              title: m?.comments.deleteTitle,
                              message: m?.comments.deleteMessage,
                              confirmLabel: m?.general.delete,
                              confirmStyle: 'danger',
                            })
                          ) {
                            onDelete(c.id);
                          }
                        }}
                        {...props}
                      >
                        <FaTrash />
                      </Button>
                    )}
                  </LongPressTooltip>
                )}

                {!own && (
                  <LongPressTooltip label={crm?.report}>
                    {({ props }) => (
                      <Button
                        variant="link"
                        size="sm"
                        className={`px-1 py-2 my-n2 link-secondary ${classes['report']}`}
                        disabled={disabled}
                        onClick={() => onReport(c.id)}
                        {...props}
                      >
                        <FaFlag />
                      </Button>
                    )}
                  </LongPressTooltip>
                )}
              </span>
            </div>

            {editing?.id === c.id ? (
              <CommentComposer
                value={editing.text}
                onChange={(text) => setEditing({ id: c.id, text })}
                onSubmit={() => {
                  if (editing.text.trim() !== c.comment) {
                    onEdit(c.id, editing.text.trim());
                  }

                  // TODO closed before the save lands: a failed edit loses its text.
                  setEditing(null);
                }}
                submitLabel={m?.general.save}
                onCancel={() => setEditing(null)}
                disabled={disabled}
                autoFocus
              />
            ) : (
              <div className="text-break" style={{ whiteSpace: 'pre-wrap' }}>
                <LinkedText text={c.comment ?? ''} />
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}

type ComposerProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onFocus?: () => void;
  /**
   * Set for a logged-out user: the field stays empty and read-only, and both
   * it and the button ask to log in instead.
   */
  onRequireLogin?: () => void;
  onCancel?: () => void;
  submitLabel?: ReactNode;
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string;
  /** Notes under the field. */
  children?: ReactNode;
};

/** Asks a logged-out user to log in, for a comment field's `onRequireLogin`. */
export const commentLoginToast = () =>
  toastsAdd({
    id: 'comments.login',
    messageKey: 'comments.login',
    style: 'warning',
    actions: [
      {
        action: setActiveModal({ type: 'login' }),
        nameKey: 'mainMenu.logIn',
        variant: 'primary',
      },
    ],
  });

/** The field a comment is written or edited in; Ctrl+Enter submits it. */
export function CommentComposer({
  value,
  onChange,
  onSubmit,
  onFocus,
  onRequireLogin,
  onCancel,
  submitLabel,
  disabled,
  autoFocus,
  className = 'mb-3',
  children,
}: ComposerProps): ReactElement {
  const m = useMessages();

  const loggedOut = onRequireLogin !== undefined;

  const empty = value.trim() === '';

  return (
    <Form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();

        if (loggedOut) {
          onRequireLogin();
        } else if (!empty) {
          onSubmit();
        }
      }}
    >
      <Form.Control
        as="textarea"
        rows={2}
        placeholder={m?.comments.placeholder}
        value={loggedOut ? '' : value}
        readOnly={loggedOut}
        onChange={(e) => onChange(e.currentTarget.value)}
        onFocus={(e: FocusEvent<HTMLTextAreaElement>) => {
          if (loggedOut) {
            e.currentTarget.blur();

            onRequireLogin();
          } else {
            onFocus?.();
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();

            e.currentTarget.form?.requestSubmit();
          } else if (e.key === 'Escape' && onCancel) {
            e.stopPropagation();

            onCancel();
          }
        }}
        maxLength={4096}
        disabled={disabled}
        autoFocus={autoFocus}
      />

      <div className="d-flex justify-content-end gap-2 mt-2">
        {onCancel && (
          <Button variant="dark" size="sm" onClick={onCancel}>
            {m?.general.cancel}
          </Button>
        )}

        <Button
          variant="secondary"
          size="sm"
          type="submit"
          disabled={disabled || (empty && !loggedOut)}
        >
          {submitLabel ?? m?.comments.add}
        </Button>
      </div>

      {children}
    </Form>
  );
}
