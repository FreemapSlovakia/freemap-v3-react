import { UserChip } from '@shared/components/UserChip.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useDateTimeFormat } from '@shared/hooks/useDateTimeFormat.js';
import type { ReactElement } from 'react';
import { Alert, Form } from 'react-bootstrap';
import type { GalleryDuplicate } from '../model/actions.js';
import { useGalleryMessages } from '../translations/useGalleryMessages.js';
import classes from './GalleryDuplicates.module.css';

type Props = {
  itemId: number;
  duplicates: GalleryDuplicate[];
  allowed: boolean;
  disabled: boolean;
  onAllowedChange: (allowed: boolean) => void;
};

const photoHref = (id: number) => `#image=${id}`;

const photoLink = (id: number) => (text: string) => (
  <a
    href={photoHref(id)}
    target="_blank"
    rel="noreferrer"
    className="alert-link"
  >
    {text}
  </a>
);

export function GalleryDuplicates({
  itemId,
  duplicates,
  allowed,
  disabled,
  onAllowedChange,
}: Props): ReactElement {
  const gm = useGalleryMessages();

  const userId = useAppSelector((state) => state.auth.user?.id);

  const dateFormat = useDateTimeFormat({
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <Alert variant="warning">
      {duplicates.map(({ id, takenAt, user }) => (
        <div key={id} className="d-flex align-items-center gap-3 mb-3">
          <a href={photoHref(id)} target="_blank" rel="noreferrer">
            <img
              src={`${process.env['API_URL']}/gallery/pictures/${id}/thumbnail`}
              alt=""
              className={classes.thumbnail}
            />
          </a>

          <div>
            {user.id === userId
              ? gm?.uploadModal.duplicate.own(photoLink(id))
              : gm?.uploadModal.duplicate.others(
                  photoLink(id),
                  <UserChip user={user} newTab />,
                )}

            {takenAt && (
              <small className="d-block">{dateFormat.format(takenAt)}</small>
            )}
          </div>
        </div>
      ))}

      <Form.Check
        id={`chk-allow-duplicate-${itemId}`}
        type="checkbox"
        checked={allowed}
        disabled={disabled}
        onChange={(e) => onAllowedChange(e.currentTarget.checked)}
        label={gm?.uploadModal.duplicate.allow}
      />
    </Alert>
  );
}
