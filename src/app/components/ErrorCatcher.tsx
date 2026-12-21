import { sendError } from '@app/store/middleware/globalErrorHandler.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from 'react-bootstrap';
import { FaExclamationTriangle, FaHome, FaRedo, FaTrash } from 'react-icons/fa';

interface State {
  error?: Error;
}

function TheError() {
  const m = useMessages();

  const errorTicketId = useAppSelector((state) => state.main.errorTicketId);

  return (
    <div className="container py-4" style={{ maxWidth: '40rem' }}>
      {/* the h1 is inside the translated markup; .h1 puts this on its line */}
      <span className="h1 float-start me-2 mb-0 text-warning">
        <FaExclamationTriangle />
      </span>

      <div
        dangerouslySetInnerHTML={{
          // the error can come before any translation has loaded
          __html: m
            ? m.errorCatcher.html(errorTicketId)
            : `<h1>Application error</h1><p>Ticket ID: ${errorTicketId ?? '-'}</p>`,
        }}
      />

      <div className="d-flex flex-column flex-sm-row flex-wrap gap-2 mt-4">
        <Button variant="primary" onClick={() => window.location.reload()}>
          <FaRedo />
          {m?.errorCatcher.reload ?? 'Reload'}
        </Button>

        {m && (
          <>
            <Button
              variant="secondary"
              onClick={() => window.location.assign('/')}
            >
              <FaHome />
              {m.errorCatcher.loadInitialPage}
            </Button>

            <Button
              variant="danger"
              // Cleared at startup: clearing here races pagehide's writes.
              // A query, unlike a hash, forces a real navigation.
              onClick={() => window.location.assign('/?reset-local-storage')}
            >
              <FaTrash />
              {m.errorCatcher.resetLocalData}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

type Props = {
  children: ReactNode;
};

export class ErrorCatcher extends Component<Props, State> {
  state: State = {};

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(info.componentStack);

    // React reports an error a boundary caught to the console only.
    sendError({ kind: 'render', error });

    this.setState({ error });
  }

  render(): ReactNode {
    return this.state.error ? <TheError /> : this.props.children;
  }
}
