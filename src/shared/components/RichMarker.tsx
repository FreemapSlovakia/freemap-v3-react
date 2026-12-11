import type Leaflet from 'leaflet';
import { type BaseIconOptions, DomUtil, Icon } from 'leaflet';
import { type ReactElement, useEffect, useMemo, useRef } from 'react';
import { Marker, type MarkerProps } from 'react-leaflet';
import { shallowEqual } from 'react-redux';
import { markerIconMarkup } from '../markerIconMarkup.js';
import {
  type IconProps,
  MarkerIcon,
  type MarkerIconProps,
  markerIconKey,
  markerShape,
} from './MarkerIcon.js';

type Props = MarkerProps &
  IconProps & {
    autoOpenPopup?: boolean;
  };

/**
 * Applies `interactive` to a marker already on the map. react-leaflet doesn't
 * diff it (react-leaflet#843), and remounting would rebuild the icon — a blink
 * whenever e.g. `state.main.mapTool` changes. `draggable` is re-applied too:
 * Leaflet makes the drag handler only for an interactive marker.
 */
function setMarkerInteractive(
  marker: Leaflet.Marker,
  interactive: boolean,
  draggable: boolean,
): void {
  const internal = marker as Leaflet.Marker & {
    _icon?: HTMLElement;
    _initInteraction(): void;
  };

  const icon = internal._icon;

  if (!icon) {
    return;
  }

  if (Boolean(marker.options.interactive) !== interactive) {
    marker.options.interactive = interactive;

    if (interactive) {
      internal._initInteraction();
    } else {
      DomUtil.removeClass(icon, 'leaflet-interactive');

      marker.removeInteractiveTarget(icon);
    }
  }

  if (marker.dragging) {
    if (interactive && draggable) {
      marker.dragging.enable();
    } else {
      marker.dragging.disable();
    }
  }
}

/**
 * Whether two elements would render the same thing — same component, same
 * props. Shallow, which is all a `react-icons` glyph ever needs.
 */
function sameElement(a?: ReactElement, b?: ReactElement): boolean {
  return (
    a === b ||
    (a !== undefined &&
      b !== undefined &&
      a.type === b.type &&
      shallowEqual(a.props, b.props))
  );
}

export function RichMarker({
  autoOpenPopup,
  markerType = 'pin',
  color,
  glyphColor,
  halo,
  faIcon,
  iconSvg,
  poi: poiName,
  poiOpacity,
  label,
  ...restProps
}: Props): ReactElement {
  const markerRef = useRef<Leaflet.Marker | null>(null);

  // `faIcon` is written inline at the call site, so it is a fresh object every
  // render — and rebuilding the icon from it reaches Leaflet's `setIcon`, whose
  // `_initInteraction` **replaces the marker's drag handler**. A marker that
  // re-renders often is then undraggable: the gesture dies under the finger.
  // Keep the previous element wherever it says the same thing.
  const faIconRef = useRef(faIcon);

  if (!sameElement(faIconRef.current, faIcon)) {
    faIconRef.current = faIcon;
  }

  const stableFaIcon = faIconRef.current;

  useEffect(() => {
    if (autoOpenPopup && markerRef.current) {
      markerRef.current.openPopup();
    }
  }, [autoOpenPopup]);

  // Normalized once and handed to `<Marker>` below as well, so the options the
  // marker is built with and the ones the effect asserts can't disagree: an
  // explicit `interactive={undefined}` would otherwise reach Leaflet's
  // `setOptions` and shadow its `interactive: true` default, making the marker
  // start out non-interactive while the effect believes it is interactive.
  const interactive = restProps.interactive ?? true;

  const draggable = restProps.draggable ?? false;

  useEffect(() => {
    if (markerRef.current) {
      setMarkerInteractive(markerRef.current, interactive, draggable);
    }
  }, [interactive, draggable]);

  const icon = useMemo(() => {
    const iconProps: MarkerIconProps = {
      color,
      glyphColor,
      halo,
      faIcon: stableFaIcon,
      iconSvg,
      poi: poiName,
      poiOpacity,
      label,
      markerType,
    };

    const shape = markerShape(markerType);

    return new MarkerLeafletIcon({
      iconSize: shape.size,
      iconAnchor: shape.anchor,
      tooltipAnchor: shape.labelAnchor,
      icon: <MarkerIcon {...iconProps} />,
      iconKey: markerIconKey(iconProps),
    });
  }, [
    color,
    glyphColor,
    halo,
    stableFaIcon,
    iconSvg,
    poiName,
    poiOpacity,
    label,
    markerType,
  ]);

  return (
    <Marker
      {...restProps}
      interactive={interactive}
      draggable={draggable}
      icon={icon}
      key={markerType}
      ref={markerRef}
    />
  );
}

/** The look a marker's element shows, so a late markup can tell it is stale. */
type IconDiv = HTMLElement & { _fmIconToken?: object };

function showIcon(div: IconDiv, key: string | undefined, icon: ReactElement) {
  const token = {};

  div._fmIconToken = token;

  // Blank until it arrives: the old look at a new anchor would jump.
  div.replaceChildren();

  markerIconMarkup(key, icon, (html) => {
    // Not if the marker was given another look meanwhile.
    if (div._fmIconToken === token) {
      div.innerHTML = html;
    }
  });
}

export class MarkerLeafletIcon extends Icon<
  BaseIconOptions & {
    icon: ReactElement;
    /** Shared by icons rendering alike (`markerIconKey`); unset, a look of its own. */
    iconKey?: string;
  }
> {
  createIcon(oldIcon?: HTMLElement): HTMLElement {
    const reuse = oldIcon?.tagName === 'DIV';

    const div: IconDiv = reuse ? oldIcon : document.createElement('div');

    // On a reused element too: a new icon may have another anchor (pin → ring).
    // Leaflet's Icon._setIconStyles is an untyped internal method.
    (this as any)._setIconStyles(div, 'icon');

    showIcon(div, this.options.iconKey, this.options.icon);

    return div;
  }

  createShadow(oldIcon?: HTMLElement): HTMLElement {
    return oldIcon ?? document.createElement('div');
  }
}
