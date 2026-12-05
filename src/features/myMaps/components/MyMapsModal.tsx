import { useDocumentTitle } from '@app/hooks/useDocumentTitle.js';
import { setActiveModal } from '@app/store/actions.js';
import { ManualHeaderButton } from '@features/documents/components/ManualHeaderButton.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Modal } from '@shared/components/Modal.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { type ReactElement, useEffect, useState } from 'react';
import { FaRegMap } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import type { MapListItem } from '../model/actions.js';
import { useMyMapsMessages } from '../translations/useMyMapsMessages.js';
import { MyMapsModalForm } from './MyMapsModalForm.js';
import { MyMapsModalList, type TagPick } from './MyMapsModalList.js';

type Props = { show: boolean };

export default function MyMapsModal({ show }: Props): ReactElement {
  const dispatch = useDispatch();

  const close = () => {
    dispatch(setActiveModal(null));
  };

  const m = useMessages();

  const mm = useMyMapsMessages();

  // Opened with `add` (e.g. "Save to my maps" on a track) jumps straight to the
  // new-map form instead of the list.
  const startInAddForm = useAppSelector(
    (state) =>
      state.main.activeModal?.type === 'my-maps' && state.main.activeModal.add,
  );

  const [editTarget, setEditTarget] = useState<MapListItem | 'new' | null>(
    startInAddForm ? 'new' : null,
  );

  // The modal instance can outlive a close (fade-out), so reset the view on each
  // open to match how it was opened rather than a stale earlier session.
  useEffect(() => {
    if (show) {
      setEditTarget(startInAddForm ? 'new' : null);
    }
  }, [show, startInAddForm]);

  // Here rather than in the list, so it survives a trip to the form.
  const [tagPick, setTagPick] = useState<TagPick>({ tags: [], mode: 'any' });

  useDocumentTitle(show ? m?.tools.myMaps : undefined);

  return (
    <Modal
      scrollable
      view={editTarget === null ? 'list' : 'form'}
      show={show}
      onHide={close}
      size="lg"
      contentClassName="bg-body-tertiary"
    >
      <Modal.Header closeButton>
        <Modal.Title>
          <FaRegMap />{' '}
          {editTarget === 'new'
            ? mm?.newMapTitle
            : editTarget
              ? mm?.modifyMapTitle(editTarget.name)
              : m?.tools.myMaps}
        </Modal.Title>
        <ManualHeaderButton chapter="my-maps" />
      </Modal.Header>

      {editTarget !== null ? (
        <MyMapsModalForm
          // A fresh form per map, seeded from it.
          key={editTarget === 'new' ? '' : editTarget.id}
          target={editTarget === 'new' ? undefined : editTarget}
          onDone={() => setEditTarget(null)}
        />
      ) : (
        <MyMapsModalList
          tagPick={tagPick}
          onTagPickChange={setTagPick}
          onAdd={() => setEditTarget('new')}
          onEdit={(map) => setEditTarget(map)}
        />
      )}
    </Modal>
  );
}
