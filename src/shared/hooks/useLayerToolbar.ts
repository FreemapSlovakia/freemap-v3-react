import { layerToolbarsSelector } from '@app/store/embedPolicy.js';
import { useAppSelector } from './useAppSelector.js';
import { usePersistentBoolean } from './usePersistentBoolean.js';

/**
 * A layer's toolbar as the embed allows it. `hidden` is its collapsed state;
 * `collapsible` whether the visitor may toggle that; `closable` whether × turns
 * the layer off, which an embed couldn't undo.
 */
export function useLayerToolbar(storageKey: string) {
  const mode = useAppSelector(layerToolbarsSelector);

  const [collapsed, setHidden] = usePersistentBoolean(storageKey);

  return {
    shown: mode !== 'none',
    hidden: mode === 'minimal' || collapsed,
    setHidden,
    collapsible: mode !== 'minimal',
    closable: !window.fmEmbedded,
  };
}
