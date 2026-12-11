import type { MarkerType } from '@features/objects/model/actions.js';
import { POI_ICON_KNOCKOUT_VAR, poiIcons } from '@osm/poiIcons.js';
import { poiIconGlyphRect } from '@shared/poiIconGlyph.js';
import {
  type CSSProperties,
  cloneElement,
  isValidElement,
  type ReactElement,
  type SVGProps,
} from 'react';
import { splitColorAlpha } from '../colorAlpha.js';
import {
  COLORS,
  GLYPH_INSET_LIGHT,
  glyphInsetColor,
  POI_ARTWORK_INK,
} from '../colors.js';
import { HALO_OPACITY } from '../halo.js';

// Fixed glyph box (in viewBox units) and font size, shared by all marker
// shapes so icon/text size is independent of the shape.
const GLYPH_SIZE = 160;

// The selection ring, in viewBox units: every shape is drawn 310 units wide
// into a 24 px icon, so this is a 6 px stroke on screen. It is stroked under
// the shape, whose fill covers the inner half — leaving a crisp 3 px ring
// outside, the same as a line's halo shows on each side.
const HALO_STROKE = (2 * 3 * 310) / 24;

/** A handle's drawn size in pixels, its own units: strokes as the ring's. */
const HANDLE_SIZE = 16;

/** Its box, wider for a finger to hit; the margin is transparent. */
const HANDLE_BOX = 24;

// The pin, shared by its fill and the ring stroked over it.
const PIN_PATH =
  'M 156.063 11.734 C 74.589 11.734 8.53 79.093 8.53 162.204 C 8.53 185.48 13.716 207.552 22.981 227.212 C 23.5 228.329 156.063 493.239 156.063 493.239 L 287.546 230.504 C 297.804 210.02 303.596 186.803 303.596 162.204 C 303.596 79.093 237.551 11.734 156.063 11.734 Z';

// The glyph takes the marker's own color on the inset, so shape and glyph read
// as one marker. Applies to every monochrome glyph kind — label text, Font
// Awesome paths, and the poi icons that carry no color of their own, whose
// drawing is inlined and so follows the fill like any other path.
const textStyle: CSSProperties = {
  fontSize: '150px',
  fontWeight: 'bold',
  whiteSpace: 'pre',
  fontFamily: 'Sans-Serif',
  textAnchor: 'middle',
};

interface BaseIconProps {
  color?: string;
  /** `handle`: a small ring with a dot, for a point that only shapes a line. */
  markerType?: MarkerType | 'handle';
  /**
   * Draws a ring of this color around the marker's shape — the halo a line
   * wears, for something that has no outline to widen.
   */
  halo?: string;
  /**
   * Color of the glyph on the white inset; defaults to the marker's own color.
   * Set it when the shape is drawn in a derived color (a paled selection) and
   * the glyph should keep the original one to stay readable.
   */
  glyphColor?: string;
}

// A Font Awesome icon described as a raw `{ width, height, path }`, embedded
// directly into the marker SVG so it scales and positions with the marker
// shape. `faIcon` (a ready-made react-icons `<svg>` element) is rendered the
// same way; both share the `GLYPH_SIZE` scale.
export interface IconSvg {
  width: number;
  height: number;
  path: string;
}

// Loose shape accepted by the low-level renderer, which receives the content
// props already destructured (and thus uncorrelated). Public callers use the
// mutually-exclusive `IconProps` below.
export interface MarkerIconProps extends BaseIconProps {
  label?: string | number;
  poi?: string;
  faIcon?: ReactElement;
  iconSvg?: IconSvg;
  poiOpacity?: number;
}

// `faIcon`, `iconSvg`, `poi` (+ `poiOpacity`) and `label` are mutually
// exclusive.
type IconContentProps =
  | {
      faIcon?: ReactElement;
      iconSvg?: never;
      poi?: never;
      poiOpacity?: never;
      label?: never;
    }
  | {
      iconSvg?: IconSvg;
      faIcon?: never;
      poi?: never;
      poiOpacity?: never;
      label?: never;
    }
  | {
      poi?: string;
      poiOpacity?: number;
      faIcon?: never;
      iconSvg?: never;
      label?: never;
    }
  | {
      label?: string | number;
      faIcon?: never;
      iconSvg?: never;
      poi?: never;
      poiOpacity?: never;
    };

export type IconProps = BaseIconProps & IconContentProps;

export const markerIconOptions = {
  iconSize: [24, 40] as [number, number],
  iconAnchor: [12, 37] as [number, number],
  popupAnchor: [0, -34] as [number, number],
};

/** A marker's box, the point in it that sits on the spot, and where its label hangs from that point, in CSS pixels. */
export type MarkerShape = {
  size: [number, number];
  anchor: [number, number];
  labelAnchor: [number, number];
};

export function markerShape(
  markerType: MarkerIconProps['markerType'],
): MarkerShape {
  if (markerType === 'handle') {
    return {
      size: [HANDLE_BOX, HANDLE_BOX],
      anchor: [HANDLE_BOX / 2, HANDLE_BOX / 2],
      labelAnchor: [0, -HANDLE_SIZE / 2],
    };
  }

  const round = markerType === 'ring' || markerType === 'square';

  return {
    size: markerIconOptions.iconSize,
    anchor: round ? [12, 12] : markerIconOptions.iconAnchor,
    labelAnchor: round ? [0, -10] : [0, -35],
  };
}

/**
 * What makes two markers' content the same, for sharing its markup; undefined
 * where it can't be told.
 */
export function markerIconKey({
  faIcon,
  ...props
}: MarkerIconProps): string | undefined {
  const fa = faIcon && elementKey(faIcon);

  return fa === null ? undefined : JSON.stringify([props, fa]);
}

const objectIds = new WeakMap<object, number>();

let objectCount = 0;

/** A function or component by identity, which JSON would drop. */
function idOf(value: object): number {
  if (!objectIds.has(value)) {
    objectIds.set(value, ++objectCount);
  }

  return objectIds.get(value)!;
}

/**
 * A glyph by its component and props — nested elements and functions by
 * identity; null where unserialisable.
 */
function elementKey(element: ReactElement): string | null {
  const { type } = element;

  // An intrinsic element (`<svg>`) is its tag; a WeakMap takes objects only.
  const id = typeof type === 'string' ? type : idOf(type);

  try {
    return `${id}:${JSON.stringify(element.props, (_, value: unknown) =>
      typeof value === 'function'
        ? `fn${idOf(value)}`
        : isValidElement(value)
          ? `el${elementKey(value)}`
          : value,
    )}`;
  } catch {
    return null;
  }
}

export function MarkerIcon({
  poi: poiName,
  poiOpacity,
  faIcon,
  iconSvg,
  color = COLORS.normal,
  glyphColor,
  halo,
  label,
  markerType,
}: MarkerIconProps): ReactElement {
  // Split any alpha off the color: the solid RGB paints the shape, while the
  // alpha is applied as a group `opacity` on the whole marker (shape + white
  // inset + glyph) so the entire marker fades uniformly rather than only its
  // background.
  const { color: fillColor, opacity } = splitColorAlpha(color);

  // The shape's own outline, stroked under the marker so only the half outside
  // it shows — a ring that leaks neither inward nor into a blur. That half
  // falls past the viewBox, which an SVG root clips by default — hence
  // `overflow`.
  const haloProps = halo
    ? ({
        fill: 'none',
        stroke: halo,
        strokeWidth: HALO_STROKE,
        // Divided out of the group `opacity` the ring is stroked inside, so it
        // lands at HALO_OPACITY whatever the marker's own alpha — the line
        // halos it matches take theirs from a pane, not from the feature.
        strokeOpacity: Math.min(1, HALO_OPACITY / opacity),
        // Round, or the default miter shoots a spike out of the pin's tip —
        // which is the marker's own anchor.
        strokeLinejoin: 'round',
      } as const)
    : undefined;

  const haloStyle: CSSProperties | undefined = halo
    ? { overflow: 'visible' }
    : undefined;

  const glyphFill = glyphColor ?? fillColor;

  const icon = poiName === undefined ? undefined : poiIcons[poiName];

  // A poi icon with colors of its own is artwork drawn for a light background,
  // so it keeps the white inset; everything else is painted in `glyphFill` and
  // gets whichever inset that reads on.
  const insetFill =
    icon && !icon.mono ? GLYPH_INSET_LIGHT : glyphInsetColor(glyphFill);

  // A glyph (label text, poi icon or Font Awesome icon) fills the inset; this
  // flag also drives whether the inset is drawn.
  const hasContent = Boolean(label || icon || faIcon || iconSvg);

  // The glyph is drawn at a fixed size centered on each shape's inset, so its
  // on-screen size does not depend on the marker shape.
  const renderGlyph = (cx: number, cy: number) => {
    // Scale the icon's longer side to GLYPH_SIZE and center it. Drawn as a plain
    // <path> (not a nested <svg>) to avoid the latter's overflow clipping.
    let iconTransform: string | undefined;

    // A `react-icons` element is a self-contained `<svg viewBox=…>`; clone it
    // into a GLYPH_SIZE box centered on the inset so it scales exactly like
    // `poi`/`iconSvg`. Its `fill="currentColor"` resolves to the wrapping
    // `<g>`'s color unless the element sets its own `color`.
    // Size via `size`, not `width`/`height`: react-icons' IconBase writes its
    // own `height`/`width` from `size` *after* spreading our props, so a cloned
    // `width`/`height` is overridden by the default `1em` (~1px glyph).
    const faGlyph =
      faIcon &&
      cloneElement(
        faIcon as ReactElement<SVGProps<SVGSVGElement> & { size?: number }>,
        {
          x: cx - GLYPH_SIZE / 2,
          y: cy - GLYPH_SIZE / 2,
          size: GLYPH_SIZE,
        },
      );

    if (iconSvg) {
      const scale = GLYPH_SIZE / Math.max(iconSvg.width, iconSvg.height);

      iconTransform =
        `translate(${cx - (iconSvg.width * scale) / 2} ` +
        `${cy - (iconSvg.height * scale) / 2}) scale(${scale})`;
    }

    // Scale+center the icon by its precomputed drawing bbox (see
    // poiIconGlyphRect), so icons keep the relative sizes the map renders
    // instead of each filling the box.
    const poiGlyph = icon && (
      <svg
        {...poiIconGlyphRect(icon, cx, cy, GLYPH_SIZE)}
        viewBox={icon.vb.join(' ')}
        opacity={poiOpacity}
        fill={icon.mono ? glyphFill : POI_ARTWORK_INK}
        style={
          {
            // `color` as well as `fill`: shapes that carry no paint of their own
            // inherit the fill, while the ones the drawing paints explicitly say
            // `currentColor`, which resolves against `color`.
            color: icon.mono ? glyphFill : POI_ARTWORK_INK,
            // Knockouts inside the drawing show the inset the glyph sits on.
            [POI_ICON_KNOCKOUT_VAR]: insetFill,
          } as CSSProperties
        }
        // Build-time markup from the generated icon table, never user input.
        dangerouslySetInnerHTML={{ __html: icon.body }}
      />
    );

    return (
      <>
        {label && (
          <text
            x={cx}
            y={cy}
            textAnchor="middle"
            dominantBaseline="central"
            style={{ ...textStyle, fill: glyphFill }}
          >
            {label}
          </text>
        )}

        {poiGlyph}

        {iconSvg && (
          <path
            d={iconSvg.path}
            style={{ fill: glyphFill }}
            transform={iconTransform}
          />
        )}

        {faGlyph && <g style={{ color: glyphFill }}>{faGlyph}</g>}
      </>
    );
  };

  return (
    <>
      {markerType === 'handle' ? (
        <svg
          viewBox={`0 0 ${HANDLE_BOX} ${HANDLE_BOX}`}
          xmlns="http://www.w3.org/2000/svg"
          opacity={opacity}
          style={haloStyle}
        >
          {haloProps && (
            <circle
              cx={HANDLE_BOX / 2}
              cy={HANDLE_BOX / 2}
              r={HANDLE_SIZE / 2 - 0.5}
              {...haloProps}
              strokeWidth={6}
            />
          )}

          <circle
            cx={HANDLE_BOX / 2}
            cy={HANDLE_BOX / 2}
            r={HANDLE_SIZE / 2 - 0.5}
            fill={fillColor}
          />

          {/* White always: the dot is a spot of color, not a glyph to read. */}
          <circle
            cx={HANDLE_BOX / 2}
            cy={HANDLE_BOX / 2}
            r={HANDLE_SIZE / 2 - 2.5}
            fill={GLYPH_INSET_LIGHT}
          />

          <circle
            cx={HANDLE_BOX / 2}
            cy={HANDLE_BOX / 2}
            r={2.5}
            fill={glyphFill}
          />
        </svg>
      ) : markerType === 'ring' ? (
        <svg
          x="0px"
          y="0px"
          viewBox="0 0 310 310"
          xmlns="http://www.w3.org/2000/svg"
          opacity={opacity}
          style={haloStyle}
        >
          {haloProps && (
            <ellipse cx={155} cy={155} rx={135} ry={135} {...haloProps} />
          )}

          <ellipse cx={155} cy={155} rx={135} ry={135} fill={fillColor} />

          {hasContent && (
            <ellipse cx={155} cy={155} rx={110} ry={110} fill={insetFill} />
          )}

          {renderGlyph(155, 155)}
        </svg>
      ) : markerType === 'square' ? (
        <svg
          x="0px"
          y="0px"
          viewBox="0 0 310 310"
          xmlns="http://www.w3.org/2000/svg"
          opacity={opacity}
          style={haloStyle}
        >
          {haloProps && (
            <rect
              x={30}
              y={30}
              width={240}
              height={240}
              rx={20}
              ry={20}
              {...haloProps}
            />
          )}

          <rect
            x={30}
            y={30}
            width={240}
            height={240}
            rx={20}
            ry={20}
            fill={fillColor}
          />

          {hasContent && (
            <rect
              x={50}
              y={50}
              width={200}
              height={200}
              rx={20}
              ry={20}
              fill={insetFill}
            />
          )}

          {renderGlyph(150, 150)}
        </svg>
      ) : (
        <svg
          x="0px"
          y="0px"
          viewBox="0 0 310 512"
          xmlns="http://www.w3.org/2000/svg"
          opacity={opacity}
          style={haloStyle}
        >
          {haloProps && <path d={PIN_PATH} {...haloProps} />}

          <path d={PIN_PATH} fill={fillColor} />

          {hasContent && (
            <ellipse
              cx={154.12}
              cy={163.702}
              rx={119.462}
              ry={119.462}
              fill={insetFill}
            />
          )}

          {renderGlyph(154, 164)}
        </svg>
      )}
    </>
  );
}
