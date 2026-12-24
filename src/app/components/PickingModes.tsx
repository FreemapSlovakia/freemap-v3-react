import { GalleryPositionPicking } from '@features/gallery/components/GalleryPositionPicking.js';
import { HomeLocationPickingResult } from '@features/homeLocation/components/HomeLocationPickingResult.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { ReactElement } from 'react';
import { pickingModeSelector } from '../store/selectors.js';
import { AsyncComponent } from './AsyncComponent.js';

const viewshedViewpointPickingFactory = () =>
  import(
    /* webpackChunkName: "viewshed-viewpoint-picking" */
    '@features/viewshed/components/ViewshedViewpointPicking.js'
  );

const weatherPickingFactory = () =>
  import(
    /* webpackChunkName: "weather-picking" */
    '@features/weatherForecast/components/WeatherPicking.js'
  );

const eventStartPickingFactory = () =>
  import(
    /* webpackChunkName: "event-start-picking" */
    '@features/events/components/EventStartPicking.js'
  );

const toposcopeCenterPickingFactory = () =>
  import(
    /* webpackChunkName: "toposcope-center-picking" */
    '@features/toposcope/components/ToposcopeCenterPicking.js'
  );

const panoramaPickingFactory = () =>
  import(
    /* webpackChunkName: "panorama-picking" */
    '@features/panorama/components/PanoramaPicking.js'
  );

const embedLocationPickingFactory = () =>
  import(
    /* webpackChunkName: "embed-location-picking" */
    '@features/embedApi/components/EmbedLocationPicking.js'
  );

/** What a picking mode puts on the map and the clicks it takes. */
export function PickingModes(): ReactElement | null {
  const pickingMode = useAppSelector(pickingModeSelector);

  switch (pickingMode) {
    case 'home-location':
      return <HomeLocationPickingResult />;
    case 'toposcope-center':
      return <AsyncComponent factory={toposcopeCenterPickingFactory} />;
    case 'panorama':
      return <AsyncComponent factory={panoramaPickingFactory} />;
    case 'viewshed-viewpoint':
      return <AsyncComponent factory={viewshedViewpointPickingFactory} />;
    case 'weather-forecast':
      return <AsyncComponent factory={weatherPickingFactory} />;
    case 'event-start':
      return <AsyncComponent factory={eventStartPickingFactory} />;
    case 'gallery-position':
      return <GalleryPositionPicking />;
    case 'embed-location':
      return <AsyncComponent factory={embedLocationPickingFactory} />;
    default:
      return null;
  }
}
