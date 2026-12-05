import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import {
  mapCustomLayerDelete,
  mapPresetDelete,
} from '@features/map/model/actions.js';
import type { MapPreset } from '@features/map/model/mapPreset.js';
import { useMyMapsMessages } from '@features/myMaps/translations/useMyMapsMessages.js';
import { useConfirmDelete } from '@shared/components/ModalProvider.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { layerLabel } from '@shared/layerName.js';
import {
  isNamedMapDef,
  type StoredCustomLayerDef,
} from '@shared/mapDefinitions.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { useDispatch } from 'react-redux';
import { useMapSettingsMessages } from './translations/useMapSettingsMessages.js';

/** Deleting the user's own maps and presets; each asks, then resolves whether it deleted. */
export function useCustomMapActions() {
  const m = useMessages();

  const mm = useMyMapsMessages();

  const msm = useMapSettingsMessages();

  const customLayers = useAppSelector((state) => state.map.customLayers);

  const dispatch = useDispatch();

  const confirmDeleteOf = useConfirmDelete();

  const confirmDelete = (name: string, alsoNamed: string[] = []) =>
    confirmDeleteOf(
      mm?.deleteTitle,
      <>
        <Text m={mm}>{(mm) => mm.deleteConfirm(name)}</Text>
        {alsoNamed.length > 0 && (
          <p className="mt-2 mb-0">
            <Text m={msm}>
              {(msm) => msm.deleteAlsoNamed(alsoNamed.join(', '))}
            </Text>
          </p>
        )}
      </>,
    );

  const deleteCustomMap = async (def: StoredCustomLayerDef) => {
    // The reducer deletes them with it.
    const alsoNamed = customLayers
      .filter((named) => isNamedMapDef(named) && named.source === def.type)
      .map((named) => layerLabel(named, m));

    if (!(await confirmDelete(layerLabel(def, m), alsoNamed))) {
      return false;
    }

    trackMatomo(['trackEvent', 'MapSettings', 'delete', 'customMap']);

    dispatch(mapCustomLayerDelete({ type: def.type }));

    return true;
  };

  const deletePreset = async (preset: MapPreset) => {
    if (!(await confirmDelete(preset.name))) {
      return false;
    }

    trackMatomo(['trackEvent', 'MapSettings', 'delete', 'preset']);

    dispatch(mapPresetDelete({ id: preset.id }));

    return true;
  };

  return { deleteCustomMap, deletePreset };
}
