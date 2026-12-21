import { hasRole } from '@features/auth/model/types.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import { FmDropdownMenu } from '@shared/components/FmDropdownMenu.js';
import {
  FmFooterButton,
  FmModalFooter,
} from '@shared/components/FmModalFooter.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { Fragment, type ReactElement, useState } from 'react';
import { Dropdown, Form } from 'react-bootstrap';
import { FaPlus, FaSwatchbook, FaTrash } from 'react-icons/fa';
import type { ShadingComponentType } from '../model/Shading.js';
import {
  ARTISTIC_PRESETS,
  isOpaquePreset,
  MAP_PRESETS,
  SHADING_PRESETS,
  type ShadingPreset,
  shadingPreset,
} from '../model/shadingPresets.js';
import { renderSwatches, type Swatch } from '../renderer/presetSwatch.js';
import { useShadingMessages } from '../translations/useShadingMessages.js';
import classes from './ShadingControl.module.css';

const CHECKERBOARD =
  'repeating-conic-gradient(#c8c8c8 0 25%, #fff 0 50%) 50% / 0.5em 0.5em';

/** The Add menu: lighting, then elevation, then the form of the ground, then what is seen from it. */
const ADD_MENU_GROUPS = [
  ['hillshade-igor', 'hillshade-classic', 'slope-igor', 'slope-classic'],
  ['aspect', 'color-relief', 'contours'],
  ['surface-curvature', 'curvature', 'roughness'],
  ['sky-view', 'local-dominance'],
] as const satisfies readonly (readonly ShadingComponentType[])[];

// Every type must be in the menu.
true satisfies [
  Exclude<ShadingComponentType, (typeof ADD_MENU_GROUPS)[number][number]>,
] extends [never]
  ? true
  : false;

type Props = {
  canRemove: boolean;
  /** An overlay without a background can have one added. */
  canAddBackground: boolean;
  canAddComponent: boolean;
  onAdd: (type: string | null) => void;
  onRemove: () => void;
  /** `append` adds the preset's components rather than replacing the shading. */
  onPreset: (preset: ShadingPreset, append: boolean) => void;
  /** A preset keeps an optional background or gets a white one; ignored while appending. */
  withBackground: boolean;
  onWithBackgroundChange: (withBackground: boolean) => void;
};

export function ShadingToolbar({
  canRemove,
  canAddBackground,
  canAddComponent,
  onAdd,
  onRemove,
  onPreset,
  withBackground,
  onWithBackgroundChange,
}: Props): ReactElement {
  const m = useMessages();

  const sm = useShadingMessages();

  const language = useAppSelector((state) => state.l10n.language);

  const layerPreview = useAppSelector((state) =>
    hasRole(state.auth.user, 'layerPreview'),
  );

  const [append, setAppend] = useState(false);

  // Drawn when the menu first opens, not on every panel render.
  const [swatches, setSwatches] = useState<Map<string, Swatch> | null>();

  function loadSwatches(open: boolean) {
    if (!open || swatches !== undefined) {
      return;
    }

    const keys = SHADING_PRESETS.flatMap((preset) =>
      [false, true].map((bg) => ({ preset, bg })),
    );

    const drawn = renderSwatches(
      keys.map(({ preset, bg }) =>
        shadingPreset(preset, () => 0, undefined, bg),
      ),
    );

    setSwatches(
      drawn
        ? new Map(
            keys.map(({ preset, bg }, i) => [`${preset}:${bg}`, drawn[i]]),
          )
        : null,
    );
  }

  const presetItem = (preset: ShadingPreset) => {
    const alwaysOpaque = isOpaquePreset(preset);

    const bg = withBackground && !append;

    const opaque = alwaysOpaque || bg;

    const swatch = swatches?.get(`${preset}:${bg}`);

    // An overlay's colour as it lays over the map, yet never too faint to see.
    const color = swatch
      ? `rgb(${swatch.rgb.join(' ')} / ${opaque ? 1 : Math.max(swatch.alpha, 0.35)})`
      : 'var(--bs-secondary)';

    return (
      <Dropdown.Item
        as="button"
        key={preset}
        eventKey={preset}
        disabled={append && alwaysOpaque}
      >
        <span
          className={classes.presetSwatch}
          style={{
            // An overlay over a checkerboard, as transparency is shown.
            background: opaque
              ? color
              : `linear-gradient(${color}, ${color}), ${CHECKERBOARD}`,
          }}
        />
        <MenuLabel>
          <Text m={sm} k={`presetNames.${preset}`} />
        </MenuLabel>
      </Dropdown.Item>
    );
  };

  return (
    // One line: Remove's label gives way to its tooltip when room runs out.
    <FmModalFooter
      as="div"
      className="d-flex flex-nowrap gap-1 mt-2 text-nowrap"
    >
      <Dropdown onSelect={onAdd}>
        <Dropdown.Toggle id="add-shading-button" variant="success">
          <FaPlus />
          <Text m={sm} k="add" />
        </Dropdown.Toggle>

        {/* Fixed, so the panel's own scroller doesn't clip it. */}
        <FmDropdownMenu>
          {canAddBackground && (
            <>
              <Dropdown.Item as="button" eventKey="background">
                <MenuLabel>
                  <Text m={sm} k="background" />
                </MenuLabel>
              </Dropdown.Item>

              <Dropdown.Divider />
            </>
          )}

          {ADD_MENU_GROUPS.map((group, i) => (
            <Fragment key={group[0]}>
              {i > 0 && <Dropdown.Divider />}

              {group.map((st) => (
                <Dropdown.Item
                  as="button"
                  key={st}
                  eventKey={st}
                  disabled={!canAddComponent}
                >
                  <MenuLabel>
                    <Text m={sm} k={`types.${st}`} />
                  </MenuLabel>
                </Dropdown.Item>
              ))}
            </Fragment>
          ))}
        </FmDropdownMenu>
      </Dropdown>

      <FmFooterButton
        variant="danger"
        icon={<FaTrash />}
        label={m?.general.remove}
        disabled={!canRemove}
        onClick={onRemove}
      />

      <Dropdown
        className="ms-auto"
        onToggle={loadSwatches}
        onSelect={(key) =>
          key !== null && onPreset(key as ShadingPreset, append)
        }
      >
        <LongPressTooltip label={sm?.presets}>
          {({ props }) => (
            <Dropdown.Toggle variant="secondary" {...props}>
              <FaSwatchbook />
            </Dropdown.Toggle>
          )}
        </LongPressTooltip>

        <FmDropdownMenu>
          <Form.Check
            id="shading-preset-append"
            className="mx-3 my-1 text-nowrap"
            label={sm?.addToExisting}
            checked={append}
            onChange={(e) => setAppend(e.currentTarget.checked)}
          />

          <Form.Check
            id="shading-preset-with-background"
            className="mx-3 my-1 text-nowrap"
            label={sm?.withBackground}
            checked={withBackground && !append}
            disabled={append}
            onChange={(e) => onWithBackgroundChange(e.currentTarget.checked)}
          />

          <Dropdown.Divider />

          <Dropdown.Header>
            <Text m={sm} k="mapPresetsHeader" />
          </Dropdown.Header>

          {MAP_PRESETS.filter(
            (preset) => preset !== 'lidar' || layerPreview,
          ).map(presetItem)}

          <Dropdown.Divider />

          <Dropdown.Header>
            <Text m={sm} k="artisticPresetsHeader" />
          </Dropdown.Header>

          {ARTISTIC_PRESETS.toSorted((a, b) =>
            (sm?.presetNames[a] ?? a).localeCompare(
              sm?.presetNames[b] ?? b,
              language,
            ),
          ).map(presetItem)}
        </FmDropdownMenu>
      </Dropdown>
    </FmModalFooter>
  );
}
