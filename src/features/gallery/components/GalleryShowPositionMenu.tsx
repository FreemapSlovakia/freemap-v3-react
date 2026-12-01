import { useMessages } from '@features/l10n/l10nInjector.js';
import { LongPressTooltip } from '@shared/components/LongPressTooltip.js';
import { Toolbar } from '@shared/components/Toolbar.js';
import { useEscapeKbd } from '@shared/hooks/useEscapeKbd.js';
import { useScrollClasses } from '@shared/hooks/useScrollClasses.js';
import type { ReactElement } from 'react';
import { Button } from 'react-bootstrap';
import { FaChevronLeft } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { galleryCancelShowOnTheMap } from '../model/actions.js';

export default function GalleryShowPositionMenu(): ReactElement | null {
  const m = useMessages();

  const dispatch = useDispatch();

  const close = () => {
    dispatch(galleryCancelShowOnTheMap());
  };

  const closeKbd = useEscapeKbd(galleryCancelShowOnTheMap());

  const sc = useScrollClasses('horizontal');

  return (
    <div className="fm-ib-scroller fm-ib-scroller-top" ref={sc}>
      <div />

      <Toolbar className="mt-2">
        <LongPressTooltip priority={5} label={m?.general.back} kbd={closeKbd}>
          {({ label, labelClassName, props }) => (
            <Button onClick={close} {...props}>
              <FaChevronLeft />
              <span className={labelClassName}> {label}</span>
            </Button>
          )}
        </LongPressTooltip>
      </Toolbar>
    </div>
  );
}
