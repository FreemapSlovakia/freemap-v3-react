import { Text } from '@features/l10n/Text.js';
import { FitToggleButtonGroup } from '@shared/components/FitButtonGroup.js';
import { FmDropdownMenu } from '@shared/components/FmDropdownMenu.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import {
  type TransportType,
  transportTypeDefs,
} from '@shared/transportTypeDefs.js';
import { type ReactElement, type ReactNode, useId, useState } from 'react';
import { Dropdown, ToggleButton } from 'react-bootstrap';
import { FaHistory, FaMoneyBill } from 'react-icons/fa';
import { useRoutePlannerMessages } from '../translations/useRoutePlannerMessages.js';
import { TransportTypeItems } from './TransportTypeItems.js';

type Props<S extends string> = {
  value: TransportType;
  onChange: (value: TransportType, scope: S | undefined) => void;
  /** Which legs the choice applies to; offered when there are two or more. */
  scopes?: readonly (readonly [scope: S, label: ReactNode])[];
  /** The scope preselected each time the menu opens. */
  defaultScope?: S;
  /** Premium only: the choices are shown, but lead to the premium offer. */
  premiumOnly?: boolean;
  /** Shift+click on the map adds a direct-line leg. */
  shiftForManual?: boolean;
};

export function RoutePlannerTransportType<S extends string>({
  value,
  onChange,
  scopes,
  defaultScope,
  premiumOnly = false,
  shiftForManual = false,
}: Props<S>): ReactElement {
  const rpm = useRoutePlannerMessages();

  const activeTTDef = transportTypeDefs[value];

  const [pickedScope, setPickedScope] = useState<S>();

  // The toolbar's and a selected leg's menus can both be mounted.
  const scopeId = useId();

  const offeredScopes = scopes && scopes.length > 1 ? scopes : undefined;

  // The options change with the route, so a pick they no longer hold falls back.
  const scope = offeredScopes?.some(([s]) => s === pickedScope)
    ? pickedScope
    : defaultScope;

  return (
    <Dropdown
      id="transport-type"
      onToggle={() => {
        setPickedScope(undefined);
      }}
    >
      <LongPressTooltip
        priority={4}
        name={rpm?.transportTypeLabel}
        label={<Text m={rpm} k={`transportType.${activeTTDef.msgKey}`} />}
        // The engine only in the tooltip; OSRM keeps the menu marker's glyph.
        hint={
          activeTTDef.api === 'osrm' ? (
            <>
              <FaHistory /> OSRM – <Text k="general.externalService" />
            </>
          ) : activeTTDef.api === 'gh' ? (
            'GraphHopper'
          ) : undefined
        }
      >
        {({ label, labelClassName, props }) => (
          <Dropdown.Toggle variant="secondary" {...props}>
            {activeTTDef.icon}
            {['car', 'car-toll', 'bikesharing'].includes(value) && (
              <FaMoneyBill />
            )}
            <span className={labelClassName}>
              {label}
              {activeTTDef.api === 'osrm' && (
                <>
                  {' '}
                  <FaHistory />
                </>
              )}
            </span>
          </Dropdown.Toggle>
        )}
      </LongPressTooltip>

      <FmDropdownMenu>
        {offeredScopes && (
          <>
            <Dropdown.Header>
              <Text m={rpm} k="transportScope.title" />
            </Dropdown.Header>

            <div className="px-3 pb-2">
              <FitToggleButtonGroup
                className="d-flex"
                type="radio"
                name={scopeId}
                value={scope}
                onChange={setPickedScope}
              >
                {offeredScopes.map(([optionValue, label]) => (
                  <ToggleButton
                    key={optionValue}
                    id={`${scopeId}-${optionValue}`}
                    value={optionValue}
                    variant="outline-primary"
                    size="sm"
                  >
                    {label}
                  </ToggleButton>
                ))}
              </FitToggleButtonGroup>
            </div>

            <Dropdown.Divider />
          </>
        )}

        <TransportTypeItems
          value={value}
          onPick={(type) => onChange(type, offeredScopes && scope)}
          premiumOnly={premiumOnly}
          shiftForManual={shiftForManual}
        />
      </FmDropdownMenu>
    </Dropdown>
  );
}
