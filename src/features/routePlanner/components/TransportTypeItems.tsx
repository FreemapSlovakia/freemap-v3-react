import { Text } from '@features/l10n/Text.js';
import { PremiumGem } from '@features/premium/components/PremiumGem.js';
import { useBecomePremium } from '@features/premium/hooks/useBecomePremium.js';
import { ClickKbd } from '@shared/components/ClickKbd.js';
import { ExperimentalFunction } from '@shared/components/ExperimentalFunction.js';
import { ExternalService } from '@shared/components/ExternalService.js';
import { MenuGutter } from '@shared/components/MenuGutter.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import {
  type TransportType,
  transportTypeDefs,
} from '@shared/transportTypeDefs.js';
import { Fragment, type ReactElement } from 'react';
import { Dropdown } from 'react-bootstrap';
import { FaMoneyBill } from 'react-icons/fa';
import { useRoutePlannerMessages } from '../translations/useRoutePlannerMessages.js';

type Props = {
  /** The current one, if there is a single one. */
  value: TransportType | undefined;
  onPick: (value: TransportType) => void;
  /** Premium only: the choices are shown, but lead to the premium offer. */
  premiumOnly?: boolean;
  /** Shift+click on the map adds a direct-line leg. */
  shiftForManual?: boolean;
};

/** The transports to pick from, as dropdown items under their engines. */
export function TransportTypeItems({
  value,
  onPick,
  premiumOnly = false,
  shiftForManual = false,
}: Props): ReactElement {
  const rpm = useRoutePlannerMessages();

  const becomePremium = useBecomePremium();

  return (
    <>
      {(['manual', 'gh', 'osrm'] as const).map((api) => (
        <Fragment key={api}>
          {api !== 'manual' && (
            <Dropdown.Header>
              {api === 'osrm' ? 'OSRM' : 'GraphHopper '}
            </Dropdown.Header>
          )}

          {Object.entries(transportTypeDefs)
            .filter(([, def]) => !def.hidden && def.api === api)
            .map(([type, { icon, msgKey: key, experimental }]) => (
              <Dropdown.Item
                as="button"
                onClick={() => onPick(type as TransportType)}
                key={type}
                title={rpm?.transportType[key]}
                active={value === type}
                disabled={premiumOnly && Boolean(becomePremium)}
              >
                {icon}
                {['car', 'car-toll', 'bikesharing'].includes(type) && (
                  <FaMoneyBill />
                )}
                <MenuLabel>
                  <Text m={rpm} k={`transportType.${key}`} />
                </MenuLabel>
                {(experimental ||
                  premiumOnly ||
                  api === 'osrm' ||
                  (shiftForManual && api === 'manual')) && (
                  <MenuGutter>
                    {shiftForManual && api === 'manual' && <ClickKbd shift />}
                    {experimental && <ExperimentalFunction />}
                    {api === 'osrm' && <ExternalService />}
                    {premiumOnly && <PremiumGem nested />}
                  </MenuGutter>
                )}
              </Dropdown.Item>
            ))}
        </Fragment>
      ))}
    </>
  );
}
