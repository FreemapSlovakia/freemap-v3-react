import { Text } from '@features/l10n/Text.js';
import {
  mapLayerSetupChange,
  mapSetShadingDraft,
  mapSetShadingRenderer,
  type SetupTarget,
} from '@features/map/model/actions.js';
import {
  DEFAULT_SHADING,
  type ElevationModel,
  setupKey,
} from '@features/map/model/layerSetup.js';
import {
  useTargetDef,
  useTargetSetup,
} from '@features/mapSettings/layerTarget.js';
import { FitButtonGroup } from '@shared/components/FitButtonGroup.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { SHADING_SOURCE } from '@shared/mapDefinitions.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { produce } from 'immer';
import { type ReactElement, useState } from 'react';
import { ToggleButton } from 'react-bootstrap';
import { FaCloud, FaDesktop } from 'react-icons/fa';
import { GoArrowDownRight } from 'react-icons/go';
import { useDispatch } from 'react-redux';
import { colorReliefMaxElevation } from '../model/colorReliefMaxElevation.js';
import { createDefaultShadingComponent } from '../model/createShadingComponent.js';
import {
  hasBackground,
  MAX_SHADING_COMPONENTS,
  type Shading,
  type ShadingComponentType,
} from '../model/Shading.js';
import {
  isParameterized,
  type ParameterizedPreset,
  type PresetParams,
  type ShadingPreset,
  shadingPreset,
} from '../model/shadingPresets.js';
import { useShadingSupported } from '../renderer/shadingSupport.js';
import { useShadingMessages } from '../translations/useShadingMessages.js';
import { useShadingOnServer } from '../useShadingOnServer.js';
import { ParameterizedShadingModal } from './ParameterizedShadingModal.js';
import { ShadingColorPicker } from './ShadingColorPicker.js';
import {
  MANAGEABLE_TYPES,
  ShadingComponentControl,
} from './ShadingComponentControl.js';
import { ShadingComponentList } from './ShadingComponentList.js';
import { ShadingComponentParams } from './ShadingComponentParams.js';
import { ShadingToolbar } from './ShadingToolbar.js';

// Out of the component, where the compiler takes it for a call during render.
const newComponentId = () => Math.random();

type Props = {
  /** The shading map whose setup this edits: its own, or a preset's copy. */
  target: SetupTarget;
};

/** The shading editor, for a shading map's setup. */
export default function ShadingSection({ target }: Props): ReactElement {
  const sm = useShadingMessages();

  const targetSetup = useTargetSetup(target);

  const applied = targetSetup?.shading ?? DEFAULT_SHADING;

  const elevationModel = targetSetup?.elevationModel;

  // Offered where the view has Slovakia (or isn't known), and kept while a
  // surface model is chosen, which then shows where it applies.
  const showsModels = useAppSelector(
    (state) =>
      elevationModel !== undefined ||
      !state.map.countries ||
      state.map.countries.includes('sk'),
  );

  // The map's own, whichever drawing of it is edited.
  const draft = useAppSelector((state) => state.map.shadingDrafts[target.type]);

  // Unique among the panel's controls.
  const type = setupKey(target);

  const onServer = useShadingOnServer();

  const canShadeInBrowser = useShadingSupported();

  const shading = draft ?? applied;

  const showsBackground = hasBackground(shading);

  const isBase = useTargetDef(target)?.layer === 'base';

  // Whether a preset keeps an optional background, or gets a white one; a base
  // map's would otherwise show the map background through.
  // A choice holds only for the kind it was made for.
  const [backgroundChoice, setBackgroundChoice] = useState<{
    isBase: boolean;
    value: boolean;
  }>();

  const withBackground =
    backgroundChoice?.isBase === isBase ? backgroundChoice.value : isBase;

  const setWithBackground = (value: boolean) =>
    setBackgroundChoice({ isBase, value });

  // Every shading map draws the terrain of the one built-in source.
  const colorReliefMax = colorReliefMaxElevation([SHADING_SOURCE]);

  const dispatch = useDispatch();

  function setElevationModel(value: ElevationModel | 'dtm') {
    trackMatomo(['trackEvent', 'MapShading', 'elevationModel', value]);

    dispatch(
      mapLayerSetupChange({
        ...target,
        setup: { elevationModel: value === 'dtm' ? undefined : value },
      }),
    );
  }

  const apply = (next: Shading) =>
    dispatch(mapLayerSetupChange({ ...target, setup: { shading: next } }));

  // Rendered on the server, edits wait for Apply; in the browser they show as made.
  function setShading(next: Shading) {
    if (onServer) {
      dispatch(mapSetShadingDraft({ ...target, shading: next }));
    } else {
      apply(next);
    }
  }

  const [pickedId, setId] = useState<number>();

  // Only while the shading being edited has it: a revert can drop it.
  const selectedComponent = shading.components.find(
    (component) => component.id === pickedId,
  );

  const id = selectedComponent?.id;

  // The preset whose values the modal is asking for.
  const [pending, setPending] = useState<{
    preset: ParameterizedPreset;
    append: boolean;
  } | null>(null);

  function handleAdd(type0: string | null) {
    trackMatomo(['trackEvent', 'MapShading', 'add', type0 ?? undefined]);

    if (type0 === 'background') {
      setShading({ ...shading, backgroundColor: [255, 255, 255, 1] });

      setId(undefined);

      return;
    }

    const newId = newComponentId();

    setShading(
      produce(shading, (draft) => {
        draft.components.push(
          createDefaultShadingComponent(
            type0 as ShadingComponentType,
            newId,
            colorReliefMax,
          ),
        );
      }),
    );

    setId(newId);
  }

  function handleRemove() {
    const [r, g, b] = shading.backgroundColor;

    // With no component picked it is the background that is selected; a
    // transparent one stands for none.
    setShading(
      id === undefined
        ? { ...shading, backgroundColor: [r, g, b, 0] }
        : produce(shading, (draft) => {
            draft.components = draft.components.filter(
              (component) => component.id !== id,
            );
          }),
    );

    setId(undefined);
  }

  function handlePreset(preset: ShadingPreset, append: boolean) {
    trackMatomo([
      'trackEvent',
      'MapShading',
      append ? 'preset-append' : 'preset',
      preset,
    ]);

    if (isParameterized(preset)) {
      setPending({ preset, append });
    } else {
      applyPreset(preset, append);
    }
  }

  function applyPreset(
    preset: ShadingPreset,
    append: boolean,
    params?: PresetParams,
  ) {
    const next = shadingPreset(preset, newComponentId, params, withBackground);

    if (append) {
      // An edit like Add, so it waits for Apply where edits do.
      setShading({
        ...shading,
        components: [...shading.components, ...next.components],
      });
    } else {
      // Applied at once, even where edits otherwise wait for Apply.
      apply(next);
    }

    setId(undefined);
  }

  return (
    <>
      <FitButtonGroup className="d-flex">
        {(
          [
            [true, 'onServer', 'onServerHint', <FaCloud key="icon" />],
            [false, 'inBrowser', 'inBrowserHint', <FaDesktop key="icon" />],
          ] as const
        ).map(([server, label, hint, icon]) => (
          <LongPressTooltip key={label} label={sm?.[hint]}>
            {({ props }) => (
              <ToggleButton
                id={`shading-renderer-${label}-${type}`}
                type="radio"
                name={`shading-renderer-${type}`}
                variant="outline-primary"
                className="flex-grow-1 text-nowrap"
                value={label}
                checked={onServer === server}
                disabled={!server && !canShadeInBrowser}
                onChange={() =>
                  dispatch(mapSetShadingRenderer(server ? 'server' : 'browser'))
                }
                {...props}
              >
                {icon}
                <Text m={sm} k={label} />
              </ToggleButton>
            )}
          </LongPressTooltip>
        ))}
      </FitButtonGroup>

      {showsModels && (
        <>
          <div className="mt-2 mb-1">
            <Text m={sm} k="model" />
          </div>

          <FitButtonGroup className="d-flex">
            {(
              [
                ['dtm', 'modelTerrainHint'],
                ['dsm', 'modelSurfaceHint'],
                ['dsm-dtm', 'modelSurfaceTerrainHint'],
              ] as const
            ).map(([value, hint]) => (
              <LongPressTooltip key={value} label={sm?.[hint]}>
                {({ props }) => (
                  <ToggleButton
                    id={`shading-model-${value}-${type}`}
                    type="radio"
                    name={`shading-model-${type}`}
                    variant="outline-primary"
                    className="flex-grow-1 text-nowrap"
                    value={value}
                    checked={(elevationModel ?? 'dtm') === value}
                    onChange={() => setElevationModel(value)}
                    {...props}
                  >
                    {value === 'dtm' ? (
                      <Text m={sm} k="modelTerrain" />
                    ) : (
                      <Text m={sm} k="modelSurface" />
                    )}
                    {value === 'dsm-dtm' && (
                      <>
                        <GoArrowDownRight />
                        <Text m={sm} k="modelTerrain" />
                      </>
                    )}
                  </ToggleButton>
                )}
              </LongPressTooltip>
            ))}
          </FitButtonGroup>
        </>
      )}

      <hr />

      <ShadingComponentList
        shading={shading}
        showBackground={showsBackground}
        selectedId={id}
        onSelect={setId}
      />

      <ShadingToolbar
        canRemove={id !== undefined || showsBackground}
        canAddBackground={!showsBackground}
        canAddComponent={
          onServer || shading.components.length < MAX_SHADING_COMPONENTS
        }
        onAdd={handleAdd}
        onRemove={handleRemove}
        onPreset={handlePreset}
        withBackground={withBackground}
        onWithBackgroundChange={setWithBackground}
      />

      <hr />

      {shading.components.some(
        (component) => MANAGEABLE_TYPES[component.type],
      ) && (
        <div className="d-flex justify-content-center">
          <ShadingComponentControl
            components={shading.components}
            background={showsBackground ? shading.backgroundColor : undefined}
            onChange={(components) => setShading({ ...shading, components })}
            selectedId={id}
            onSelect={setId}
          />
        </div>
      )}

      {selectedComponent && (
        <ShadingComponentParams
          shading={shading}
          component={selectedComponent}
          onChange={setShading}
        />
      )}

      {(selectedComponent || showsBackground) && (
        <ShadingColorPicker
          // Fresh per layer: the picker remembers its last colour and gradient.
          key={id ?? 'background'}
          shading={shading}
          selectedId={id}
          component={selectedComponent}
          colorReliefMax={colorReliefMax}
          onChange={setShading}
        />
      )}

      <ParameterizedShadingModal
        kind={pending?.preset ?? null}
        colorReliefMax={colorReliefMax}
        onClose={() => setPending(null)}
        onApply={(params) => {
          if (pending) {
            applyPreset(pending.preset, pending.append, params);
          }

          setPending(null);
        }}
      />
    </>
  );
}
