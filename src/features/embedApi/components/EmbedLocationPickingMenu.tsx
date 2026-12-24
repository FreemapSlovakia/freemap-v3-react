import { useEmbedMessages } from '@app/components/embedMapModal/translations/useEmbedMessages.js';
import { setEmbedPick } from '@app/store/actions.js';
import { PickingMenu } from '@shared/components/PickingMenu.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { ReactElement } from 'react';
import { FaMapMarkerAlt } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { pickEmbedLocation } from './EmbedLocationPicking.js';

/** The prompt while the embedding page waits for a location; a found place answers too. */
export default function EmbedLocationPickingMenu(): ReactElement {
  const dispatch = useDispatch();

  const m = useEmbedMessages();

  const prompt = useAppSelector((state) => state.main.embedPick?.prompt);

  return (
    <PickingMenu
      icon={<FaMapMarkerAlt />}
      prompt={prompt ?? m?.pickLocation}
      onCancel={() => dispatch(setEmbedPick(null))}
      cancelKbd="Esc"
      onPlace={(at) => dispatch(pickEmbedLocation(at))}
    />
  );
}
