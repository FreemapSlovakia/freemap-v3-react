import type { DrawingStyle } from '@features/drawing/model/reducers/drawingSettingsReducer.js';
import { joinColorAlpha, splitColorAlpha } from '@shared/colorAlpha.js';
import type { HeadlessPathStyle } from '@shared/types/common.js';

/** Any CSS color at `opacity`, as RGBA hex. */
function withOpacity(color: string, opacity: number): string {
  const split = splitColorAlpha(color);

  return joinColorAlpha(split.color, split.opacity * opacity);
}

/**
 * The result style the headless renderer asks for, over `base` for what path
 * options can't say (the marker). Unset options default to `#3388ff`, weight 3
 * and 0.2 fill opacity.
 */
export function headlessDrawingStyle(
  headless: HeadlessPathStyle,
  base: DrawingStyle,
): DrawingStyle {
  const color = headless.color ?? '#3388ff';

  const { dashArray } = headless;

  return {
    ...base,
    color: withOpacity(
      color,
      headless.stroke === false ? 0 : (headless.opacity ?? 1),
    ),
    width: headless.weight ?? 3,
    fillColor: withOpacity(
      headless.fillColor ?? color,
      headless.fill === false ? 0 : (headless.fillOpacity ?? 0.2),
    ),
    dashArray: (typeof dashArray === 'string'
      ? dashArray
          .split(/[\s,]+/)
          .filter(Boolean)
          .map(Number)
      : (dashArray ?? [])
    ).filter((n) => Number.isFinite(n)),
    lineCap: headless.lineCap ?? 'round',
    lineJoin: headless.lineJoin ?? 'round',
  };
}
