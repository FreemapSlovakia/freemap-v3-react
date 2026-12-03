import { isNetworkError } from '@app/httpRequest.js';
import {
  clearMapFeatures,
  deleteFeature,
  selectFeature,
} from '@app/store/actions.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import { PremiumGem } from '@features/premium/components/PremiumGem.js';
import { isPremium } from '@features/premium/premium.js';
import { usePremiumMessages } from '@features/premium/translations/usePremiumMessages.js';
import { GlyphMarker } from '@shared/components/GlyphMarker.js';
import { OfflineBadge } from '@shared/components/OfflineBadge.js';
import { hasSubMeterPrecision } from '@shared/elevationSources.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useNumberFormat } from '@shared/hooks/useNumberFormat.js';
import type { AttributionDef } from '@shared/mapDefinitions.js';
import type { ReactElement } from 'react';
import { Spinner } from 'react-bootstrap';
import { FaExclamationTriangle, FaInfoCircle } from 'react-icons/fa';
import { addError } from '@/translations/messagesInterface.js';
import {
  elevationSourceNames,
  tooManyElevationSources,
  useElevationSources,
  useShowElevationSources,
} from '../hooks/useElevationSources.js';
import { useElevationChartMessages } from '../translations/useElevationChartMessages.js';

// The readout's credits belong to the selected feature, so the toast they open
// goes with the same things that take the readout's own toast away — otherwise
// it stands beside whatever is selected next.
const SOURCES_TOAST_CANCEL = {
  cancelType: [clearMapFeatures.type, selectFeature.type, deleteFeature.type],
};

/** One point's elevation as it travels from the API read to the readout. */
export type ElevationReading = {
  elevation: number | null | undefined;
  loading: boolean;
  /**
   * What the elevation API reported for this point: the source tokens, which
   * decide the precision, and the credits to display. Empty until the readout
   * arrives, or when the API names none.
   */
  sources: string[];
  attributions: AttributionDef[];
  /**
   * Why the read failed. Shown in place of the value, so a failure that the
   * rest of the toast survives (being offline, most of all) is answered here
   * instead of by a danger toast beside it.
   */
  error?: unknown;
  /**
   * Whether a national model answered, where the reader knows it; otherwise
   * told from the API's `sources`.
   */
  national?: boolean;
};

export type ElevationValueProps = ElevationReading & {
  label: string | undefined;
  className?: string;
  /** Whether premium would read it finer; not for a reading of a fixed point. */
  offer?: boolean;
};

/**
 * How a reading's number is written: a decimal only where a national LiDAR
 * model answered; off SRTM or GEDTM30 it would be noise.
 */
export function useElevationFormat({
  sources,
  national = hasSubMeterPrecision(sources),
}: Pick<ElevationReading, 'sources' | 'national'>): Intl.NumberFormat {
  return useNumberFormat({
    minimumFractionDigits: 0,
    maximumFractionDigits: national ? 1 : 0,
  });
}

/** Whether `ElevationValue` renders anything for the reading. */
export function hasElevationLine({
  loading,
  elevation,
  error,
}: Pick<ElevationReading, 'loading' | 'elevation' | 'error'>): boolean {
  return loading || elevation !== undefined || error !== undefined;
}

/**
 * The ⓘ naming the terrain models a value was read from. The tooltip is plain
 * text, so the credits' links live only in the toast it opens — which is why it
 * opens at any count, not just a long one.
 */
export function ElevationSourcesInfo({
  attributions,
}: {
  attributions: AttributionDef[];
}): ReactElement | null {
  const ecm = useElevationChartMessages();

  const sources = useElevationSources('terrain-model', attributions);

  const tooMany = tooManyElevationSources(sources);

  const showSources = useShowElevationSources(sources, SOURCES_TOAST_CANCEL);

  // Only the short form writes the names out; past the threshold the count does.
  const sourceNames = tooMany ? '' : elevationSourceNames(sources);

  const hint = !ecm
    ? undefined
    : tooMany
      ? `${ecm.elevationSource}: ${ecm.showAllSources} (${sources.length})`
      : sourceNames
        ? `${ecm.elevationSource}: ${sourceNames}`
        : undefined;

  return hint ? (
    <GlyphMarker
      hint={hint}
      color="body-secondary"
      className="ms-1"
      onClick={showSources}
    >
      <FaInfoCircle />
    </GlyphMarker>
  ) : null;
}

/**
 * The single-point elevation line: a spinner while it is read, a warning
 * carrying the reason where the read failed, an em dash where the API has no
 * data, otherwise the value with the terrain model behind it and the premium
 * offer of a finer one.
 */
export function ElevationValue({
  elevation,
  loading,
  sources: reportedSources,
  attributions,
  error,
  national = hasSubMeterPrecision(reportedSources),
  label,
  className,
  offer = true,
}: ElevationValueProps): ReactElement | null {
  const nfEle = useElevationFormat({ sources: reportedSources, national });

  const m = useMessages();

  const ecm = useElevationChartMessages();

  const prm = usePremiumMessages();

  const premium = useAppSelector((state) => isPremium(state.auth.user));

  const errorText =
    m && ecm ? addError(m, ecm.fetchError, error) : String(error ?? '');

  if (!hasElevationLine({ loading, elevation, error })) {
    return null;
  }

  return (
    <div className={className}>
      {label}:{' '}
      {loading ? (
        <Spinner animation="border" size="sm" />
      ) : error !== undefined ? (
        // A read that never reached the server wears the app's offline mark, so
        // it reads as the same thing everywhere; anything else is an error.
        isNetworkError(error) ? (
          <OfflineBadge offline hint={errorText} />
        ) : (
          <GlyphMarker hint={errorText} color="danger">
            <FaExclamationTriangle />
          </GlyphMarker>
        )
      ) : elevation == null ? (
        <span className="text-muted">—</span>
      ) : (
        <span className="text-nowrap">
          <b>{nfEle.format(elevation)}</b>&nbsp;
          <Text k="general.masl" />
          {/* Its own icon, not the gem's tooltip: what this reading came from,
              and what premium would read it from instead, are two things. */}
          <ElevationSourcesInfo attributions={attributions} />
          {/* Nothing finer to offer for a value already off a national model. */}
          {offer && (premium || !national) && (
            <PremiumGem
              hint={premium ? undefined : prm?.higherPrecisionElevation}
            />
          )}
        </span>
      )}
    </div>
  );
}
