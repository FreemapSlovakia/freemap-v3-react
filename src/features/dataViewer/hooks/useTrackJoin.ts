import { lineSegments, positionsEqual } from '@shared/geoutils.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { Position } from 'geojson';
import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { canJoinTracks, type LineEnd } from '../joinTracks.js';
import { dataViewerJoinTracks } from '../model/actions.js';
import { isTrackLine } from '../trackSelection.js';
import { useConfirmJoin } from './useConfirmJoin.js';

/** An end of a line to join with; `end` unset for a loop's one spot. */
export type JoinEnd = {
  featureIndex: number;
  end: LineEnd | undefined;
  position: Position;
};

/**
 * The armed join: while it is on, every line but the armed one offers itself as
 * what to join with, and a click there joins them.
 */
export function useTrackJoin() {
  const dispatch = useDispatch();

  const confirmJoin = useConfirmJoin();

  const joinWith = useAppSelector((state) => state.trackViewer.joinWith);

  const trackGeojson = useAppSelector(
    (state) => state.trackViewer.trackGeojson,
  );

  const [hovered, setHovered] = useState<number | null>(null);

  useEffect(() => {
    if (!joinWith) {
      setHovered(null);
    }
  }, [joinWith]);

  /** Whether this feature is a line the armed track can be joined with. */
  const isCandidate = (featureIndex: number) =>
    joinWith !== null &&
    canJoinTracks(
      trackGeojson?.features ?? [],
      joinWith.featureIndex,
      featureIndex,
    );

  const joinTo = (other: number, end?: LineEnd) => {
    if (joinWith) {
      confirmJoin(
        {
          target: joinWith.featureIndex,
          other,
          mode: joinWith.mode,
          ends: { a: joinWith.end, b: end },
        },
        () => dispatch(dataViewerJoinTracks(other, end)),
      );
    }
  };

  return {
    armed: joinWith !== null,

    /** The candidate under the pointer, drawn apart so the pair is visible. */
    hovered: joinWith && hovered !== null ? hovered : null,

    /** The pointer is over this feature, or over none. */
    handleMove(featureIndex: number | null) {
      setHovered(
        featureIndex !== null && isCandidate(featureIndex)
          ? featureIndex
          : null,
      );
    },

    /**
     * True when the join answered the click, so the caller does not also select
     * — which would take the armed mode with it. The armed track answers its
     * own click with nothing rather than letting it deselect.
     */
    handleClick(featureIndex: number): boolean {
      if (!joinWith) {
        return false;
      }

      if (isCandidate(featureIndex)) {
        joinTo(featureIndex);

        return true;
      }

      return featureIndex === joinWith.featureIndex;
    },

    /**
     * Armed from an end vertex, the ends of the other lines, each to be picked
     * as the one that meets it.
     */
    ends:
      joinWith?.end === undefined
        ? []
        : (trackGeojson?.features ?? []).flatMap(
            (feature, featureIndex): JoinEnd[] => {
              if (!isCandidate(featureIndex) || !isTrackLine(feature)) {
                return [];
              }

              const segments = lineSegments(feature.geometry);

              const first = segments[0]?.[0];

              const last = segments.at(-1)?.at(-1);

              if (!first || !last) {
                return [];
              }

              // A loop's ends are one spot: either may meet it, and the join
              // takes the one that turns nothing round.
              return positionsEqual(first, last)
                ? [{ featureIndex, end: undefined, position: first }]
                : [
                    { featureIndex, end: 'start', position: first },
                    { featureIndex, end: 'end', position: last },
                  ];
            },
          ),

    handleEnd(featureIndex: number, end: LineEnd | undefined) {
      if (isCandidate(featureIndex)) {
        joinTo(featureIndex, end);
      }
    },
  };
}
