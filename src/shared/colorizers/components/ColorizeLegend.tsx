import { sunOptionsSelector } from '@features/routePlanner/model/routeSun.js';
import {
  LegendGradientBar,
  LegendShell,
  LegendSwatch,
  LegendSwatches,
  LegendTick,
} from '@shared/components/Legend.js';
import { formatDistance } from '@shared/distanceFormatter.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { Feature, LineString } from 'geojson';
import { type ReactNode, useMemo } from 'react';
import { FaPalette } from 'react-icons/fa';
import { paletteOf, rgbCss } from '../colorize.js';
import { useColorizeScale } from '../colorizeScale.js';
import type { ColorizingMode, ColorPalette } from '../index.js';
import { colorizers } from '../index.js';
import { useColorizerMessages } from '../translations/useColorizerMessages.js';

/** Render the colorizer palette as a left-to-right CSS gradient. */
function paletteGradient(palette: ColorPalette): string {
  return `linear-gradient(to right, ${palette
    .map((s) => `${rgbCss([s.r, s.g, s.b])} ${s.t * 100}%`)
    .join(', ')})`;
}

type Props = {
  mode: ColorizingMode;
  /**
   * The button reopening the tool this legend belongs to. A control rather than
   * a glyph because the legend outlives that tool's toolbar, so it is often the
   * only way back to it. Kept out of the label, which carries its own
   * long-press tooltip.
   */
  control: ReactNode;
  /** Features being colorized, used to derive real numeric labels (elevation, sensors). */
  features?: Feature<LineString>[];
  /** In place of the scale, where the mode lacks something to color by. */
  missing?: ReactNode;
  /** Hides the legend. It outlives its tool's toolbar, so it closes itself. */
  onClose: () => void;
};

/**
 * Toggleable legend for the route/track colorization, reusing the active mode's
 * palette as the gradient bar.
 */
export function ColorizeLegend({
  mode,
  control,
  features,
  missing,
  onClose,
}: Props) {
  const cm = useColorizerMessages();

  const language = useAppSelector((state) => state.l10n.language);

  const sunOptions = useAppSelector(sunOptionsSelector);

  const named = colorizers[mode].categories;

  // Walks the lines, so it is memoized like the scale below.
  const categories = useMemo(
    () => (named && features && cm ? named(features, cm) : []),
    [named, features, cm],
  );

  const { unit, ticks, valueAt, wide } = useColorizeScale(mode, features);

  // A mode outlives the result it was picked for — it is persisted, and only the
  // dropdown consults `isAvailable`. A scale still has itself to show; a list of
  // categories would be an empty box beside the label.
  if (!cm || (named && categories.length === 0)) {
    return null;
  }

  const background = paletteGradient(paletteOf(colorizers[mode], sunOptions));

  return (
    <LegendShell
      icon={<FaPalette />}
      label={cm.legend}
      unit={unit}
      control={control}
      onClose={onClose}
    >
      {missing ? (
        missing
      ) : named ? (
        <LegendSwatches>
          {categories.map(({ key, label, meters, color }) => (
            <LegendSwatch
              key={key}
              color={color}
              label={label}
              sub={formatDistance(meters, language)}
            />
          ))}
        </LegendSwatches>
      ) : (
        <LegendGradientBar
          background={background}
          valueAt={valueAt}
          wide={wide}
        >
          {ticks.map(({ t, label, inside }) => (
            <LegendTick key={t} t={t} inside={inside}>
              {label}
            </LegendTick>
          ))}
        </LegendGradientBar>
      )}
    </LegendShell>
  );
}
