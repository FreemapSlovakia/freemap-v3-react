import { snappingSelector } from '@app/store/selectors.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import { Toolbar } from '@shared/components/Toolbar.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { isMac } from '@shared/platform.js';
import { trackMatomo } from '@shared/trackMatomo.js';
import type { ReactElement } from 'react';
import { Button } from 'react-bootstrap';
import { FaMagnet } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { drawingSetSnapping } from '../model/actions/drawingPointActions.js';
import { useDrawingMessages } from '../translations/useDrawingMessages.js';

/** Turns snapping of placed and dragged points on and off. */
export default function SnappingMenu(): ReactElement {
  const dm = useDrawingMessages();

  const dispatch = useDispatch();

  const snapping = useAppSelector(snappingSelector);

  return (
    <Toolbar className="mt-2">
      <LongPressTooltip
        label={dm?.snapping.label}
        hint={dm?.snapping.hint({ ctrl: isMac ? '⌘' : 'Ctrl' })}
      >
        {({ props }) => (
          <Button
            {...props}
            variant="secondary"
            active={snapping}
            onClick={() => {
              if (!snapping) {
                trackMatomo(['trackEvent', 'Drawing', 'snapping']);
              }

              dispatch(drawingSetSnapping(!snapping));
            }}
          >
            <FaMagnet />
          </Button>
        )}
      </LongPressTooltip>
    </Toolbar>
  );
}
