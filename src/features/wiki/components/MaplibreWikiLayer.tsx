import { selectFeature } from '@app/store/actions.js';
import { selectingModeSelector } from '@app/store/selectors.js';
import { truncateLabel } from '@features/map/maplibre/overlays/labelBox.js';
import {
  BADGE_MARK,
  BADGE_SIZE,
} from '@features/map/maplibre/overlays/markerImages.js';
import {
  type PointCollection,
  PointsOverlay,
} from '@features/map/maplibre/overlays/PointsOverlay.js';
import { ensureSvgImage } from '@features/map/maplibre/overlays/rasterizeSvg.js';
import { HALO_OPACITY, HALO_WIDTH, SELECTION_COLOR } from '@shared/halo.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useBsTheme } from '@shared/hooks/useBsTheme.js';
import { useMap } from '@vis.gl/react-maplibre';
import {
  type ReactElement,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { FaWikipediaW } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import type { WikiPoint } from '../model/actions.js';
import { selectedWikiId } from '../model/selectors.js';

/**
 * FaWikipediaW's path and box, rendered off the page at load, as `flushSync`
 * can't run within a render or an effect.
 */
const GLYPH: { d: string; viewBox: string } = (() => {
  const holder = document.createElement('div');

  const root = createRoot(holder);

  flushSync(() => root.render(<FaWikipediaW />));

  const svg = holder.querySelector('svg');

  const glyph = {
    d: svg?.querySelector('path')?.getAttribute('d') ?? '',
    viewBox: svg?.getAttribute('viewBox') ?? '0 0 640 512',
  };

  root.unmount();

  return glyph;
})();

/** `WikiLayer`'s round mark, ringed when selected. */
function badgeSvg(selected: boolean, bg: string, fg: string): string {
  const c = BADGE_SIZE / 2;

  const r = BADGE_MARK / 2;

  const ring = selected
    ? `<circle cx="${c}" cy="${c}" r="${r + HALO_WIDTH / 4}" fill="none" stroke="${SELECTION_COLOR}" stroke-opacity="${HALO_OPACITY}" stroke-width="${HALO_WIDTH / 2}"/>`
    : '';

  const { d, viewBox } = GLYPH;

  // 12 px across, as the Leaflet badge's glyph at its 1em.
  const g = 12;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${BADGE_SIZE}" height="${BADGE_SIZE}">${ring}<circle cx="${c}" cy="${c}" r="${r - 0.5}" fill="${bg}" stroke="${fg}"/><svg x="${c - g / 2}" y="${c - g / 2}" width="${g}" height="${g}" viewBox="${viewBox}"><path fill="${fg}" d="${d}"/></svg></svg>`;
}

/** The wiki points as `WikiLayer` draws them, for `PointsOverlay`. */
export function wikiFeatures(
  points: WikiPoint[],
  selectedId: string | null,
  images: { plain: string; selected: string },
): PointCollection {
  return {
    type: 'FeatureCollection',
    // Listed largest first (`wikiLayerProcessor`), so placed first too.
    features: points.map(({ id, lat, lon, name, wikipedia }, i) => {
      const selected = wikipedia === selectedId;

      const label = wikipedia.replace(/^[a-z]+:/, '') || name;

      return {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [lon, lat] },
        properties: {
          id,
          icon: selected ? images.selected : images.plain,
          shape: 'badge',
          ...(selected && { selected }),
          ...(label && {
            labelMode: 'permanent' as const,
            labelPriority: points.length - i,
            labelText: truncateLabel(label, 24),
          }),
        },
      };
    }),
  };
}

/** `WikiLayer` on the MapLibre map. */
export function MaplibreWikiLayer(): ReactElement | null {
  const map = useMap().current?.getMap();

  const points = useAppSelector((state) => state.wiki.points);

  const selectedId = useAppSelector(selectedWikiId);

  const interactive = useAppSelector(selectingModeSelector);

  const theme = useBsTheme();

  const dispatch = useDispatch();

  const [images, setImages] = useState<{ plain: string; selected: string }>();

  // The badge in the page's colours, as `WikiLayer.module.css` paints it.
  useEffect(() => {
    if (!map) {
      return;
    }

    const style = getComputedStyle(document.body);

    const bg = style.getPropertyValue('--bs-body-bg').trim() || '#fff';

    const fg = style.getPropertyValue('--bs-body-color').trim() || '#212529';

    const plain = `fm-wiki:${theme}`;

    const selected = `fm-wiki-selected:${theme}`;

    let current = true;

    void Promise.all([
      ensureSvgImage(
        map,
        plain,
        badgeSvg(false, bg, fg),
        BADGE_SIZE,
        BADGE_SIZE,
      ),
      ensureSvgImage(
        map,
        selected,
        badgeSvg(true, bg, fg),
        BADGE_SIZE,
        BADGE_SIZE,
      ),
    ]).then(() => {
      if (current) {
        setImages({ plain, selected });
      }
    });

    return () => {
      current = false;
    };
  }, [map, theme]);

  const data = useMemo(
    () => images && wikiFeatures(points, selectedId, images),
    [points, selectedId, images],
  );

  const handleClick = useCallback(
    (id: string) => {
      const point = points.find((p) => p.id === id);

      if (point) {
        dispatch(selectFeature({ type: 'wiki', id: point.wikipedia }));
      }
    },
    [points, dispatch],
  );

  return data ? (
    <PointsOverlay
      id="fm-wiki"
      data={data}
      interactive={interactive}
      onClick={handleClick}
    />
  ) : null;
}
