import { FitProvider, useFitScope } from '@shared/components/FitScope.js';
import clsx from 'clsx';
import { type ReactNode, useCallback } from 'react';
import { Card } from 'react-bootstrap';
import { useLeftMarginAdjuster } from '../hooks/useLeftMarginAdjuster.js';

type Props = { children: ReactNode; className?: string };

export function Toolbar({ children, className }: Props) {
  const marginRef = useLeftMarginAdjuster();

  const { contentRef, value } = useFitScope();

  const setRef = useCallback(
    (el: HTMLDivElement | null) => {
      contentRef(el);

      marginRef(el);
    },
    [contentRef, marginRef],
  );

  return (
    <Card ref={setRef} className={clsx('fm-toolbar', className)}>
      <FitProvider value={value}>{children}</FitProvider>
    </Card>
  );
}
