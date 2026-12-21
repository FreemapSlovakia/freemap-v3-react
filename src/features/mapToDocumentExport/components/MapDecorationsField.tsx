import { Text } from '@features/l10n/Text.js';
import type { ReactElement } from 'react';
import { Form, ToggleButton } from 'react-bootstrap';
import { FaCompass, FaCopyright, FaRulerHorizontal } from 'react-icons/fa';
import { TbMapQuestion } from 'react-icons/tb';
import { useMapToDocumentExportMessages } from '../translations/useMapToDocumentExportMessages.js';

export type Decoration = 'scaleBar' | 'northArrow' | 'attribution' | 'legend';

const DECORATIONS: [Decoration, string, ReactElement][] = [
  ['scaleBar', 'exportScaleBar', <FaRulerHorizontal key="i" />],
  ['northArrow', 'exportNorthArrow', <FaCompass key="i" />],
  ['attribution', 'exportAttribution', <FaCopyright key="i" />],
  ['legend', 'exportLegend', <TbMapQuestion key="i" />],
];

type Props = {
  scaleBar: boolean;
  northArrow: boolean;
  attribution: boolean;
  legend: boolean;
  onChange: (values: Decoration[]) => void;
};

export function MapDecorationsField({
  scaleBar,
  northArrow,
  attribution,
  legend,
  onChange,
}: Props): ReactElement {
  const m = useMapToDocumentExportMessages();

  const on: Record<Decoration, boolean> = {
    scaleBar,
    northArrow,
    attribution,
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
