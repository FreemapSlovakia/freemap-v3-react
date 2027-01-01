import type { SelectDropdownOption } from '@shared/components/SelectDropdown.js';
import type { ComponentType, ReactNode } from 'react';
import { SteepnessScaleSlider } from './components/SteepnessScaleSlider.js';
import { SunHeightSetting, SunSidesSetting } from './components/SunSettings.js';
import { type ColorizingMode, colorizingModeGroup } from './index.js';
import type { ColorizerMessages } from './translations/ColorizerMessages.js';

/** What a mode lets one set, under its row while it is the active one. */
const modeSettings: Partial<Record<ColorizingMode, ComponentType>> = {
  steepness: SteepnessScaleSlider,
  sunHeight: SunHeightSetting,
  sunDirection: SunSidesSetting,
};

/**
 * The "Colorize by" options: the off row, then the given modes with a divider
 * wherever the group changes. The dividers are placed after filtering, so a
 * caller that leaves modes out gets no stray or doubled ones.
 */
export function colorizeModeOptions({
  modes,
  labels,
  activeMode,
  premiumColorize,
  isAvailable,
  asksFirst,
}: {
  modes: readonly ColorizingMode[];
  labels: ColorizerMessages['mode'] | undefined;
  activeMode: ColorizingMode | null | undefined;
  premiumColorize: (mode: ColorizingMode | undefined) => {
    locked: boolean;
    gem: ReactNode;
  };
  isAvailable?: (mode: ColorizingMode) => boolean;
  /** Whether picking the mode opens a dialog, which the menu must not cover. */
  asksFirst?: (mode: ColorizingMode) => boolean;
}): SelectDropdownOption[] {
  return [undefined, ...modes].map((mode, i) => {
    const { locked, gem } = premiumColorize(mode);

    const Setting = mode && modeSettings[mode];

    return {
      value: mode ?? 'none',
      label: labels?.[mode ?? 'none'],
      disabled: locked || (mode !== undefined && isAvailable?.(mode) === false),
      extra: gem,
      after: Setting && mode === activeMode && <Setting />,
      keepOpen: Boolean(Setting) && !(mode && asksFirst?.(mode)),
      divider:
        mode === undefined ||
        (i < modes.length &&
          colorizingModeGroup(modes[i]) !== colorizingModeGroup(mode)),
    };
  });
}
