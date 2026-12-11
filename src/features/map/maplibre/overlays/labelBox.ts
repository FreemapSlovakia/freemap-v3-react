import type { Map as RawMap } from 'maplibre-gl';
import { byShape, labelAnchorOf } from './markerImages.js';

/** Fonts MapTiler serves too: with a vector map shown, its glyphs URL applies. */
export const LABEL_FONT = ['Noto Sans Regular'];

export const LABEL_FONT_BOLD = ['Noto Sans Bold'];

/** As Leaflet's tooltip, in CSS pixels. */
export const LABEL_SIZE = 12;

// About Leaflet's compact tooltip. Less above than below, as the line box has
// room above the capitals: `Í` and `y` sit as far from the edges.
const PADDING_X = 3;

const PADDING_TOP = 1;

const PADDING_BOTTOM = 3;

const RADIUS = 2;

const ARROW = 6;

// Room for the shadow around the box.
const MARGIN = 4;

const BODY_WIDTH = 30;

const BODY_HEIGHT = PADDING_TOP + PADDING_BOTTOM + 12;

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

  const px = (value: number) => Math.round(value * ratio);

  // In device pixels, mirrored around a whole one: stretch zones of unequal
  // width would shift the arrow off the marker as a long label widens the box.
  const center = px(MARGIN + BODY_WIDTH / 2);

  const left = px(MARGIN + PADDING_X);

  const right = 2 * center - left;

  const arrow = px(ARROW + 1);

  const cx = center / ratio;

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

  map.addImage(id, ctx.getImageData(0, 0, canvas.width, canvas.height), {
    pixelRatio: ratio,
    // Within `content`: a zone reaching past it stretches there too, and the
    // box outgrows its text.
    stretchX: [
      [left, center - arrow],
      [center + arrow, right],
    ],
    // Clear of the rounded corners, which would stretch out of shape.
    stretchY: [
      [
        px(MARGIN + Math.max(PADDING_TOP, RADIUS)),
        px(bottom - Math.max(PADDING_BOTTOM, RADIUS)),
      ],
    ],
    content: [
      left,
      px(MARGIN + PADDING_TOP),
      right,
      px(bottom - PADDING_BOTTOM),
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

  return [x / LABEL_SIZE, (y - ARROW - PADDING_BOTTOM) / LABEL_SIZE];
});

/**
 * A label's text on one line, cut to `max` characters, as Leaflet's tooltips
 * cut theirs to a width with an ellipsis: map text can't be cut to a width.
 */
export function truncateLabel(text: string, max: number): string {
  const line = text.replace(/\s+/g, ' ').trim();

  return line.length > max ? `${line.slice(0, max - 1).trimEnd()}…` : line;
}
