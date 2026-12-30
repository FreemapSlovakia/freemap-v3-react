import {
  openInExternalApp,
  openTool,
  selectFeature,
} from '@app/store/actions.js';
import { embedShowsSelector } from '@app/store/embedPolicy.js';
import { activeMapToolSelector } from '@app/store/selectors.js';
import type { RootState } from '@app/store/store.js';
import { pointToFeature } from '@features/dataViewer/drawingWire.js';
import {
  dataViewerAddFeatures,
  dataViewerDrawStart,
} from '@features/dataViewer/model/actions.js';
import { drawingMeasure } from '@features/drawing/model/actions/drawingPointActions.js';
import { galleryRequestImages } from '@features/gallery/model/actions.js';
import { Text } from '@features/l10n/Text.js';
import { getMapController } from '@features/map/mapController.js';
import { mapRefocus } from '@features/map/model/actions.js';
import { useOpenInExternalAppMessages } from '@features/openInExternalApp/translations/useOpenInExternalAppMessages.js';
import { searchSetQuery } from '@features/search/model/actions.js';
import { weatherPointId } from '@features/weatherForecast/model/pointId.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { OnlineOnlyItem } from '@shared/components/OnlineOnlyItem.js';
import { RouteEndpointItems } from '@shared/components/RouteEndpointItems.js';
import {
  type ViewFromHere,
  ViewFromHereItems,
} from '@shared/components/ViewFromHereItems.js';
import { nearLon } from '@shared/geoutils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { lineStyleToProperties } from '@shared/styleFromProperties.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { LatLon } from '@shared/types/common.js';
import type { ReactElement } from 'react';
import { Dropdown } from 'react-bootstrap';
import {
  FaCamera,
  FaCloudSun,
  FaDrawPolygon,
  FaLink,
  FaMapMarkerAlt,
  FaRegDotCircle,
  FaRuler,
} from 'react-icons/fa';
import { MdTimeline } from 'react-icons/md';
import { TbMapSearch } from 'react-icons/tb';
import { useDispatch, useStore } from 'react-redux';

type Props = LatLon & {
  /** Run after any of them — a menu or a panel over the map closes itself here. */
  onAct?: () => void;
  /** Views this place is already the subject of; see {@link ViewFromHereItems}. */
  omit?: readonly ViewFromHere[];
  /** What the place is called, for the share sheet. */
  pointTitle?: string;
  pointDescription?: string;
  /** The page "Share location" hands on; without one it shares the page in view. */
  url?: string;
  /** Only what tells about the place, leaving a drawing or a planned route be. */
  brief?: boolean;
};

/**
 * Everything the map can do with a place: ask what is around it, name it,
 * centre on it, draw at it, route from or to it, take a view from it. Dropdown
 * items, so every menu that knows a position carries the same flat list.
 */
export function LocationActionItems({
  lat,
  lon,
  onAct,
  omit,
  pointTitle,
  pointDescription,
  url,
  brief = false,
}: Props): ReactElement {
  const oeam = useOpenInExternalAppMessages();

  const dispatch = useDispatch();

  const searchShown = useAppSelector(embedShowsSelector('search'));

  const mapSwitchShown = useAppSelector(embedShowsSelector('mapSwitch'));

  const area = useAppSelector(
    (state) => activeMapToolSelector(state) === 'draw-polygons',
  );

  // Read as the click comes: the drawing style and how much is already drawn
  // are nothing a menu carrying these should re-render for.
  const store = useStore<RootState>();

  return (
    <>
      {searchShown && (
        <OnlineOnlyItem
          as="button"
          onClick={() => {
            dispatch(
              searchSetQuery({
                query: `@${lat.toFixed(6)},${lon.toFixed(6)}`,
              }),
            );

            onAct?.();
          }}
        >
          <TbMapSearch />
          <MenuLabel>
            <Text k="mapCtxMenu.queryFeatures" />
          </MenuLabel>
        </OnlineOnlyItem>
      )}

      <Dropdown.Item
        as="button"
        onClick={() => {
          dispatch(drawingMeasure({ position: { lat, lon } }));

          onAct?.();
        }}
      >
        <FaRuler />
        <MenuLabel>
          <Text k="mapCtxMenu.measurePosition" />
        </MenuLabel>
      </Dropdown.Item>

      {mapSwitchShown && (
        <OnlineOnlyItem
          as="button"
          onClick={() => {
            dispatch(galleryRequestImages({ lat, lon }));

            onAct?.();
          }}
        >
          <FaCamera />
          <MenuLabel>
            <Text k="mapCtxMenu.showPhotos" />
          </MenuLabel>
        </OnlineOnlyItem>
      )}

      {!brief && !window.fmEmbedded && (
        <OnlineOnlyItem
          as="button"
          onClick={() => {
            trackMatomo(['trackEvent', 'Weather', 'forecast']);

            dispatch(
              selectFeature({
                type: 'weather',
                id: weatherPointId({ lat, lon }),
                label: pointTitle,
              }),
            );

            onAct?.();
          }}
        >
          <FaCloudSun />
          <MenuLabel>
            <Text k="mapCtxMenu.weatherForecast" />
          </MenuLabel>
        </OnlineOnlyItem>
      )}

      {!brief && (
        <Dropdown.Item
          as="button"
          onClick={() => {
            dispatch(mapRefocus({ lat, lon }));

            onAct?.();
          }}
        >
          <FaRegDotCircle />
          <MenuLabel>
            <Text k="mapCtxMenu.centerMap" />
          </MenuLabel>
        </Dropdown.Item>
      )}

      {!brief && !window.fmEmbedded && (
        <>
          <Dropdown.Divider />

          <Dropdown.Item
            as="button"
            onClick={() => {
              const { color, markerType } =
                store.getState().drawingSettings.style;

              dispatch(
                dataViewerAddFeatures({
                  features: [
                    pointToFeature({ coords: { lat, lon }, color, markerType }),
                  ],
                  select: true,
                }),
              );

              dispatch(drawingMeasure({}));

              onAct?.();
            }}
          >
            <FaMapMarkerAlt />
            <MenuLabel>
              <Text k="mapCtxMenu.addPoint" />
            </MenuLabel>
          </Dropdown.Item>

          <Dropdown.Item
            as="button"
            onClick={() => {
              const type = area ? 'polygon' : 'line';

              dispatch(openTool(area ? 'draw-polygons' : 'draw-lines'));

              // After the tool opens, which ends a drawing and can drop its line.
              const { drawingSettings, trackViewer } = store.getState();

              const controller = getMapController();

              // On the world copy in view, as the next vertices clicked are.
              const { x, y } = controller?.size() ?? { x: 0, y: 0 };

              const center = controller?.toLatLon({ x: x / 2, y: y / 2 });

              dispatch(
                dataViewerDrawStart({
                  type,
                  position: [nearLon(lon, center?.lon ?? lon), lat],
                  index: trackViewer.trackGeojson?.features.length ?? 0,
                  properties: lineStyleToProperties(
                    {},
                    { ...drawingSettings.style, type },
                  ),
                }),
              );

              onAct?.();
            }}
          >
            {area ? <FaDrawPolygon /> : <MdTimeline />}
            <MenuLabel>
              <Text
                k={area ? 'mapCtxMenu.startArea' : 'mapCtxMenu.startLine'}
              />
            </MenuLabel>
          </Dropdown.Item>

          <RouteEndpointItems divider lat={lat} lon={lon} onAct={onAct} />

          <ViewFromHereItems
            divider
            lat={lat}
            lon={lon}
            omit={omit}
            onAct={onAct}
          />
        </>
      )}

      {!brief && 'share' in window.navigator && (
        <>
          <Dropdown.Divider />

          <Dropdown.Item
            as="button"
            onClick={() => {
              dispatch(
                openInExternalApp({
                  where: 'url',
                  lat,
                  lon,
                  zoom: store.getState().map.zoom,
                  includePoint: true,
                  pointTitle,
                  pointDescription,
                  url,
                }),
              );

              onAct?.();
            }}
          >
            <FaLink />
            <MenuLabel>
              <Text m={oeam} k="url" />
            </MenuLabel>
          </Dropdown.Item>
        </>
      )}
    </>
  );
}
