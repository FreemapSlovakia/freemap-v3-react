import { Text } from '@features/l10n/Text.js';
import type { ReactElement } from 'react';
import { Form, ToggleButton } from 'react-bootstrap';
import { FaCompass, FaCopyright, FaRulerHorizontal } from 'react-icons/fa';
import { IoFlower } from 'react-icons/io5';
import { TbMapQuestion } from 'react-icons/tb';
import { useMapToDocumentExportMessages } from '../translations/useMapToDocumentExportMessages.js';

export type Decoration =
  'scaleBar' | 'northArrow' | 'attribution' | 'logo' | 'legend';

// The on-map ones in the reading order of the corners they take.
const DECORATIONS: [Decoration, string, ReactElement][] = [
  ['logo', 'exportLogo', <IoFlower key="i" />],
  ['northArrow', 'exportNorthArrow', <FaCompass key="i" />],
  ['scaleBar', 'exportScaleBar', <FaRulerHorizontal key="i" />],
  ['attribution', 'exportAttribution', <FaCopyright key="i" />],
  ['legend', 'exportLegend', <TbMapQuestion key="i" />],
];

type Props = {
  scaleBar: boolean;
  northArrow: boolean;
  attribution: boolean;
  logo: boolean;
  legend: boolean;
  onChange: (values: Decoration[]) => void;
};

export function MapDecorationsField({
  scaleBar,
  northArrow,
  attribution,
  logo,
  legend,
  onChange,
}: Props): ReactElement {
  const m = useMapToDocumentExportMessages();

  const on: Record<Decoration, boolean> = {
    scaleBar,
    northArrow,
    attribution,
    logo,
    legend,
  };

  return (
    <Form.Group className="mt-3">
      <Form.Label className="d-block">
        <Text m={m} k="decorations" />
      </Form.Label>

      <div className="d-flex flex-wrap gap-2">
        {DECORATIONS.map(([d, id, icon]) => (
          <ToggleButton
            key={d}
            id={id}
            type="checkbox"
            value={d}
            variant="outline-primary"
            checked={on[d]}
            onChange={(e) =>
              onChange(
                DECORATIONS.map(([x]) => x).filter((x) =>
                  x === d ? e.currentTarget.checked : on[x],
                ),
              )
            }
          >
            {icon}
            <Text m={m} k={d} />
          </ToggleButton>
        ))}
      </div>

      {legend && (
        <Form.Text>
          <Text m={m} k="legendWidens" />
        </Form.Text>
      )}
    </Form.Group>
  );
}
