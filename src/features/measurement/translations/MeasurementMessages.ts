import type { ElevationInfoBaseProps } from '@features/elevationChart/components/ElevationInfo.js';
import type { JSX } from 'react';

export type MeasurementMessages = {
  elevationFetchError: (props: { err: unknown }) => string;
  elevationInfo: (props: ElevationInfoBaseProps) => JSX.Element;
  areaInfo: (props: { index: number }) => JSX.Element;
};
