import { Text } from '@features/l10n/Text.js';
import { PremiumGem } from '@features/premium/components/PremiumGem.js';
import { isPremium } from '@features/premium/premium.js';
import { usePremiumMessages } from '@features/premium/translations/usePremiumMessages.js';
import type { Toast } from '@features/toasts/model/actions.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { AttributionDef } from '@shared/mapDefinitions.js';
import type { ReactElement } from 'react';
import { Button } from 'react-bootstrap';
import {
  tooManyElevationSources,
  useShowElevationSources,
} from '../hooks/useElevationSources.js';
import { useElevationChartMessages } from '../translations/useElevationChartMessages.js';
import { ElevationSourcesInline } from './ElevationSources.js';

type Props = {
  sources: AttributionDef[];
  /** What invalidates the opened list, see {@link useShowElevationSources}. */
  cancel: Pick<Toast, 'cancelType' | 'stateChangePredicate'>;
};

/**
 * The terrain models a line's elevation was read from: written out, or their
 * count opening the list, with the premium offer of finer ones.
 */
export function ElevationSourcesCredit({
  sources,
  cancel,
}: Props): ReactElement {
  const m = useElevationChartMessages();

  const prm = usePremiumMessages();

  const premium = useAppSelector((state) => isPremium(state.auth.user));

  const showSources = useShowElevationSources(sources, cancel);

  return (
    <>
      {tooManyElevationSources(sources) ? (
        <Button
          variant="link"
          // `.btn` sets an absolute font size; inherit the surrounding text's.
          style={{ fontSize: 'inherit' }}
          className="d-inline p-0 align-baseline"
          onClick={showSources}
        >
          <Text m={m} k="showAllSources" /> ({sources.length})
        </Button>
      ) : (
        <ElevationSourcesInline sources={sources} />
      )}
      {/* The finer national models are premium's; say so where they'd
          otherwise just be missing from the list. */}
      {!premium && <PremiumGem hint={prm?.higherPrecisionElevation} />}
    </>
  );
}
