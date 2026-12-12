import { Text } from '@features/l10n/Text.js';
import { useNumberFormat } from '@shared/hooks/useNumberFormat.js';
import type { ReactElement } from 'react';

/**
 * How high the eye stands, said the way every panel says it, for the
 * panorama's standing figure and the viewshed's eye alike.
 */
export function ViewpointElevation({
  elevation,
}: {
  elevation: number;
}): ReactElement {
  // Plain, not the `meter` unit style: `general.masl` follows it and says both
  // the unit and what it is measured from.
  const nf = useNumberFormat({ maximumFractionDigits: 0 });

  return (
    <>
      <Text k="general.viewpoint" />: {nf.format(elevation)}{' '}
      <Text k="general.masl" />
    </>
  );
}
