import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { canShape } from '../model/shaping.js';

/** What the waypoint is and can be; `inner` between two legs of a route in order. */
export function useShaping(index: number | undefined): {
  inner: boolean;
  shaping: boolean;
  shapeable: boolean;
} {
  const inner = useAppSelector(
    ({ routePlanner: { points, mode } }) =>
      index !== undefined &&
      index > 0 &&
      index < points.length - 1 &&
      mode === 'route',
  );

  const shaping = useAppSelector(
    ({ routePlanner: { points } }) =>
      inner && index !== undefined && Boolean(points[index]?.shaping),
  );

  const shapeable = useAppSelector(
    ({ routePlanner: { points, transportType } }) =>
      inner && index !== undefined && canShape(points, index, transportType),
  );

  return { inner, shaping, shapeable };
}
