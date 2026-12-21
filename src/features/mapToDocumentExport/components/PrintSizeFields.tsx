import { Text } from '@features/l10n/Text.js';
import { PremiumGem } from '@features/premium/components/PremiumGem.js';
import { usePremiumMessages } from '@features/premium/translations/usePremiumMessages.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import { type CSSProperties, type ReactElement, useState } from 'react';
import { Alert, Button, Form, InputGroup } from 'react-bootstrap';
import { FaLock, FaLockOpen } from 'react-icons/fa';
import {
  type BackgroundZooms,
  type Bbox,
  backgroundZoomCap,
  mosaicFits,
  needsPremiumTiles,
  PRINT_FIELDS,
  type PrintField,
  type PrintInput,
  type PrintLimits,
  type PrintResult,
  type ResolvedPrint,
  rendererTileZoom,
} from '../model/printScale.js';
import { useMapToDocumentExportMessages } from '../translations/useMapToDocumentExportMessages.js';

/** Everything but the DPI, which lives in the persisted settings. */
export type PrintDraft = Omit<PrintInput, 'dpi'>;

type Props = {
  draft: PrintDraft;
  onDraftChange: (draft: PrintDraft) => void;
  dpi: string;
  onDpiChange: (dpi: string) => void;
  /** `null` while there is no area. */
  result: PrintResult | null;
  /** The area, `null` while there is none. */
  bbox: Bbox | null;
  limits: PrintLimits;
  /** The XYZ background, or `null` without one. */
  background: BackgroundZooms | null;
  premium: boolean;
  /** The map zoom from which the outdoor map needs premium. */
  mapPremiumFromZoom: number;
};

/**
 * The background's tiles as the renderer picks them for `print`: their zoom,
 * the power of two it snaps to, and how much they are stretched.
 */
function backgroundTiles(
  bbox: Bbox,
  print: ResolvedPrint,
  maxZoom: number,
  limits: PrintLimits,
  locked: readonly PrintField[],
) {
  const tileZoom = rendererTileZoom(bbox, print, maxZoom);

  const scale = print.px.width / print.mapPx.width;

  const density = Math.log2(scale);

  const stretch = scale / 2 ** (tileZoom - print.zoom);

  const kMax = Math.min(
    maxZoom - print.zoom,
    Math.floor(Math.log2(limits.maxPxPerMapPx)),
  );

  // A factor keeps tile pixels image pixels only at a zoom the renderer takes
  // as is, and a DPI left to follow must stay in its range; it follows from
  // the zoom's own scale unless the paper is locked.
  const fits = (k: number) => {
    if (!mosaicFits(bbox, print.zoom + k)) {
      return false;
    }

    if (locked.includes('dpi')) {
      return true;
    }

    const dpi =
      (96 * 2 ** k) / (locked.includes('paper') ? print.enlargement : 1);

    return dpi >= limits.minDpi && dpi <= limits.maxDpi;
  };

  // The factor nearest the current density, from tile zoom 0 up.
  const k = Array.from(
    { length: Math.max(0, kMax + print.zoom + 1) },
    (_, i) => i - print.zoom,
  )
    .filter(fits)
    .sort((a, b) => Math.abs(a - density) - Math.abs(b - density))[0];

  return {
    tileZoom,
    stretch,
    // Within the rounding of a width halved below 1×.
    exact:
      Math.abs(
        print.px.width - print.mapPx.width * 2 ** (tileZoom - print.zoom),
      ) < 1,
    // `null` where no power of two keeps a tile pixel an image pixel.
    snapPx: k === undefined ? null : Math.round(print.mapPx.width * 2 ** k),
  };
}

export function toNumber(text: string) {
  return text.trim() === '' ? NaN : Number(text);
}

/** Shows what is typed while focused, and the resolved value otherwise. */
function NumberField({
  value,
  onEdit,
  width,
  fill,
  invalid,
  disabled,
  min,
  max,
  step,
}: {
  value: string;
  onEdit: (text: string) => void;
  width: string;
  fill?: boolean;
  invalid: boolean;
  disabled?: boolean;
  min?: number;
  max?: number;
  step: number;
}) {
  const [text, setText] = useState<string | null>(null);

  // With `fill`, a minimum only: the input fills a group made wider by its label.
  const style: CSSProperties = fill
    ? { minWidth: width }
    : { minWidth: 0, width };

  return (
    <Form.Control
      type="number"
      value={text ?? value}
      min={min}
      max={max}
      step={step}
      style={style}
      isInvalid={invalid}
      disabled={disabled}
      onFocus={() => setText(value)}
      onBlur={() => setText(null)}
      onChange={(e) => {
        setText(e.currentTarget.value);

        onEdit(e.currentTarget.value);
      }}
    />
  );
}

function Lock({
  locked,
  label,
  hint,
  disabled,
  onClick,
}: {
  locked: boolean;
  label: string | undefined;
  hint?: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <LongPressTooltip label={label} hint={hint}>
      {({ props }) => (
        <Button
          variant="outline-primary"
          active={locked}
          disabled={disabled}
          onClick={onClick}
          {...props}
        >
          {locked ? <FaLock /> : <FaLockOpen />}
        </Button>
      )}
    </LongPressTooltip>
  );
}

export function PrintSizeFields({
  draft,
  onDraftChange,
  dpi,
  onDpiChange,
  result,
  bbox,
  limits,
  background,
  premium,
  mapPremiumFromZoom,
}: Props): ReactElement {
  const m = useMapToDocumentExportMessages();

  const prm = usePremiumMessages();

  const language = useAppSelector((state) => state.l10n.language);

  const print = result?.ok ? result.print : null;

  // Shown even when invalid, so the failing value is the one on display.
  const shown = result?.print ?? null;

  const invalid = result && !result.ok ? result.invalid : null;

  const { paper, locked } = draft;

  const nf = (digits: number) =>
    new Intl.NumberFormat(language, { maximumFractionDigits: digits });

  // Plain digits, as a number input takes them.
  const plain = (value: number, digits = 0) =>
    String(Number(value.toFixed(digits)));

  const isLocked = (field: PrintField) => locked.includes(field);

  // Fixed by the other two being locked.
  const isFixed = (field: PrintField) =>
    PRINT_FIELDS.every((f) => f === field || isLocked(f));

  // A typed value is never recomputed.
  const edit = (field: PrintField, patch: Partial<PrintDraft>) => {
    onDraftChange({
      ...draft,
      ...patch,
      locked: isLocked(field) ? locked : [...locked, field],
    });
  };

  const toggleLock = (field: PrintField) => {
    if (isLocked(field)) {
      // A computed DPI becomes the stored one, which the fields left resolve from.
      if (print && field !== 'dpi' && !isLocked('dpi')) {
        onDpiChange(String(print.dpi));
      }

      onDraftChange({
        ...draft,
        // An unlocked scale follows the zoom.
        ...(field === 'paper' ? { paper: null } : {}),
        locked: locked.filter((f) => f !== field),
      });

      return;
    }

    if (!print) {
      return;
    }

    // A derived value becomes a typed one, so it stays as shown.
    const patch: Partial<PrintDraft> =
      field === 'paper'
        ? { paper: { by: 'cm', value: print.cm.width } }
        : field === 'px'
          ? { px: print.px.width }
          : {};

    if (field === 'dpi') {
      onDpiChange(String(print.dpi));
    }

    edit(field, patch);
  };

  const lockProps = (field: PrintField) => ({
    locked: isLocked(field),
    label: isLocked(field) ? m?.unlock : m?.lock,
    disabled: !isLocked(field) && (isFixed(field) || !print),
    onClick: () => toggleLock(field),
  });

  const percent = print ? Math.round(print.enlargement * 100) : null;

  const tiles =
    bbox && print && background
      ? backgroundTiles(
          bbox,
          print,
          backgroundZoomCap(background, premium),
          limits,
          locked,
        )
      : null;

  // Held below the zoom it would take, for want of premium.
  const tilesCapped =
    !premium &&
    bbox &&
    print &&
    background &&
    needsPremiumTiles(bbox, print, background);

  const zoomNeedsPremium = !premium && draft.zoom >= mapPremiumFromZoom;

  const bothLocked = isLocked('paper') && isLocked('dpi');

  // Locking the image size leaves the scale or the DPI, whichever is not
  // locked, to follow.
  const snapToTiles = () => {
    if (!tiles?.snapPx) {
      return;
    }

    trackMatomo(['trackEvent', 'DocumentExport', 'pixelPerfectBackground']);

    edit('px', { px: tiles.snapPx });
  };

  return (
    <fieldset className="mt-3 border rounded p-3">
      <legend>
        <Text m={m} k="sizeTitle" />
      </legend>

      <div className="d-flex flex-wrap gap-3">
        <Form.Group controlId="mapZoom">
          <Form.Label className="d-block">
            <Text m={m} k="zoom" />
            {zoomNeedsPremium && (
              <>
                {' '}
                <PremiumGem hint={prm?.higherDetail} />
              </>
            )}
          </Form.Label>

          <NumberField
            value={Number.isNaN(draft.zoom) ? '' : String(draft.zoom)}
            min={limits.minZoom}
            max={limits.maxZoom}
            step={1}
            width="calc(2ch + 3rem)"
            fill
            invalid={invalid === 'zoom' || zoomNeedsPremium}
            onEdit={(text) =>
              // An unlocked scale follows the zoom.
              onDraftChange({
                ...draft,
                zoom: toNumber(text),
                paper: isLocked('paper') ? paper : null,
              })
            }
          />
        </Form.Group>

        <Form.Group controlId="printScale">
          <Form.Label className="d-block">
            <Text m={m} k="printScale" />
          </Form.Label>

          <InputGroup className="d-inline-flex w-auto flex-nowrap">
            <InputGroup.Text>1 :</InputGroup.Text>

            <NumberField
              value={
                shown
                  ? String(Number(shown.denominator.toPrecision(3)))
                  : paper?.by === 'scale'
                    ? String(paper.value)
                    : ''
              }
              min={0}
              step={1000}
              width="calc(7ch + 3rem)"
              invalid={invalid === 'paper'}
              disabled={isFixed('paper')}
              onEdit={(text) =>
                edit('paper', {
                  paper: { by: 'scale', value: toNumber(text) },
                })
              }
            />

            <Lock
              {...lockProps('paper')}
              hint={isLocked('paper') ? undefined : m?.scaleFollowsZoom}
            />
          </InputGroup>
        </Form.Group>

        <Form.Group controlId="printSize">
          <Form.Label className="d-block">
            <Text m={m} k="printSize" />
          </Form.Label>

          <InputGroup className="d-inline-flex w-auto flex-nowrap">
            <NumberField
              value={
                shown
                  ? plain(shown.cm.width, 1)
                  : paper?.by === 'cm'
                    ? String(paper.value)
                    : ''
              }
              min={0}
              step={1}
              width="calc(5ch + 3rem)"
              invalid={invalid === 'paper'}
              disabled={isFixed('paper')}
              onEdit={(text) =>
                edit('paper', { paper: { by: 'cm', value: toNumber(text) } })
              }
            />

            <InputGroup.Text>
              × {shown ? nf(1).format(shown.cm.height) : '…'} cm
            </InputGroup.Text>
          </InputGroup>
        </Form.Group>

        <Form.Group controlId="mapScale">
          <Form.Label className="d-block">
            <Text m={m} k="mapScale" />
          </Form.Label>

          <InputGroup className="d-inline-flex w-auto flex-nowrap">
            <NumberField
              value={shown ? plain(shown.dpi) : dpi}
              min={limits.minDpi}
              max={limits.maxDpi}
              step={10}
              width="calc(3ch + 3rem)"
              invalid={invalid === 'dpi'}
              disabled={isFixed('dpi')}
              onEdit={(text) => {
                onDpiChange(text);

                edit('dpi', {});
              }}
            />

            <InputGroup.Text>DPI</InputGroup.Text>

            <Lock {...lockProps('dpi')} />
          </InputGroup>
        </Form.Group>

        <Form.Group controlId="imageSize">
          <Form.Label className="d-block">
            <Text m={m} k="imageSize" />
          </Form.Label>

          <InputGroup className="d-inline-flex w-auto flex-nowrap">
            <NumberField
              value={
                shown
                  ? String(shown.px.width)
                  : draft.px !== null
                    ? String(draft.px)
                    : ''
              }
              min={0}
              step={100}
              width="calc(6ch + 3rem)"
              invalid={invalid === 'px'}
              disabled={isFixed('px')}
              onEdit={(text) => edit('px', { px: toNumber(text) })}
            />

            <InputGroup.Text>
              × {shown ? nf(0).format(shown.px.height) : '…'} px
            </InputGroup.Text>

            <Lock {...lockProps('px')} />
          </InputGroup>
        </Form.Group>
      </div>

      {percent !== null && percent !== 100 && (
        <Alert
          variant={percent < 50 || percent > 200 ? 'warning' : 'primary'}
          className="mt-3 mb-0"
        >
          <Text m={m}>{(m) => m.symbolSize({ percent })}</Text>
        </Alert>
      )}

      {tiles && (
        <Alert
          variant="primary"
          className="d-flex flex-wrap align-items-center gap-2 mt-3 mb-0"
        >
          <span className="me-auto">
            <Text m={m}>
              {(m) =>
                m.backgroundTiles({
                  zoom: tiles.tileZoom,
                  stretch: tiles.exact ? null : nf(2).format(tiles.stretch),
                  larger: tiles.stretch > 1,
                })
              }
            </Text>
            {tilesCapped && (
              <>
                {' '}
                <PremiumGem hint={prm?.higherDetail} />
              </>
            )}
          </span>

          {!tiles.exact && (
            <LongPressTooltip
              label={bothLocked ? m?.pixelPerfectLocked : m?.pixelPerfectHint}
            >
              {({ props }) => (
                <Button
                  variant="secondary"
                  // its padding and border overhang, so the alert keeps a text line's height
                  style={{ marginBlock: 'calc(-0.375rem - 1px)' }}
                  disabled={bothLocked || tiles.snapPx === null}
                  onClick={snapToTiles}
                  {...props}
                >
                  <Text m={m} k="pixelPerfect" />
                </Button>
              )}
            </LongPressTooltip>
          )}
        </Alert>
      )}
    </fieldset>
  );
}
