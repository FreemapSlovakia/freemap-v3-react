import type { Map as RawMap } from 'maplibre-gl';
import { byShape, labelAnchorOf } from './markerImages.js';

/** Fonts MapTiler serves too: with a vector map shown, its glyphs URL applies. */
export const LABEL_FONT = ['Noto Sans Regular'];

export const LABEL_FONT_BOLD = ['Noto Sans Bold'];

/** As Leaflet's tooltip, in CSS pixels. */
export const LABEL_SIZE = 12;

const PADDING = 6;

const RADIUS = 3;

const ARROW = 6;

// Room for the shadow around the box.
const MARGIN = 4;

const BODY_WIDTH = 30;

const BODY_HEIGHT = 2 * PADDING + 12;

const WIDTH = BODY_WIDTH + 2 * MARGIN;

const HEIGHT = BODY_HEIGHT + ARROW + 2 * MARGIN;

// Between two labels' boxes, arrows included.
const LABEL_GAP = 2;

/**
 * `icon-padding` cutting a label's collision box from the image to the box and
 * its arrow, without the shadow's margin, plus a gap.
 */
export const LABEL_ICON_PADDING = new Array(4).fill(LABEL_GAP - MARGIN);

export type LabelColors = { background: string; text: string };

/** Leaflet's tooltip takes the page's body colors, so dark mode carries over. */
export function labelColors(): LabelColors {
  const style = getComputedStyle(document.documentElement);

  return {
    background: style.getPropertyValue('--bs-body-bg').trim() || '#fff',
    text: style.getPropertyValue('--bs-body-color').trim() || '#222',
  };
}

export const labelBoxId = (colors: LabelColors) =>
  `fm-label-box:${colors.background}`;

/**
 * Adds the box a label's text is fitted into (`icon-text-fit`): a tooltip's
 * rounded body and its arrow, which the stretch zones keep centered.
 */
export function ensureLabelBox(map: RawMap, colors: LabelColors): string {
  const id = labelBoxId(colors);

  if (map.hasImage(id)) {
    return id;
  }

  const ratio = map.getPixelRatio();

  const canvas = document.createElement('canvas');

  canvas.width = Math.round(WIDTH * ratio);

  canvas.height = Math.round(HEIGHT * ratio);

  const ctx = canvas.getContext('2d')!;

  ctx.scale(ratio, ratio);

  const cx = MARGIN + BODY_WIDTH / 2;

  const bottom = MARGIN + BODY_HEIGHT;

  ctx.beginPath();

  ctx.roundRect(MARGIN, MARGIN, BODY_WIDTH, BODY_HEIGHT, RADIUS);

  ctx.moveTo(cx - ARROW, bottom);

  ctx.lineTo(cx, bottom + ARROW);

  ctx.lineTo(cx + ARROW, bottom);

  ctx.closePath();

  ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';

  ctx.shadowOffsetY = ratio;

  ctx.shadowBlur = 3 * ratio;

  ctx.fillStyle = colors.background;

  ctx.fill();

  const px = (value: number) => Math.round(value * ratio);

  map.addImage(id, ctx.getImageData(0, 0, canvas.width, canvas.height), {
    pixelRatio: ratio,
    // Within `content`: a zone reaching past it stretches there too, and the
    // box outgrows its text.
    stretchX: [
      [px(MARGIN + PADDING), px(cx - ARROW - 1)],
      [px(cx + ARROW + 1), px(MARGIN + BODY_WIDTH - PADDING)],
    ],
    stretchY: [[px(MARGIN + PADDING), px(bottom - PADDING)]],
    content: [
      px(MARGIN + PADDING),
      px(MARGIN + PADDING),
      px(MARGIN + BODY_WIDTH - PADDING),
      px(bottom - PADDING),
    ],
  });

  return id;
}

/** A style rebuilt whole drops the images added at runtime; this redraws the label box. */
export function restoreLabelBoxes(map: RawMap): () => void {
  const onMissing = ({ id }: { id: string }) => {
    const colors = labelColors();

    if (id === labelBoxId(colors)) {
      ensureLabelBox(map, colors);
    }
  };

  map.on('styleimagemissing', onMissing);

  return () => {
    map.off('styleimagemissing', onMissing);
  };
}

/**
 * `text-offset` in ems for `text-anchor: bottom`: the text's foot above the
 * point by the marker's label anchor, the arrow and the box's padding.
 */
export const labelTextOffset = byShape((name) => {
  const [x, y] = labelAnchorOf(name);

  return [x / LABEL_SIZE, (y - ARROW - PADDING) / LABEL_SIZE];
});
