import { authInit } from '@features/auth/model/actions.js';
import {
  type Purchase,
  type PurchasesResponse,
  PurchasesResponseSchema,
} from '@features/auth/model/types.js';
import { CreditsAlert } from '@features/credits/components/CredistAlert.js';
import { Text } from '@features/l10n/Text.js';
import { useBecomePremium } from '@features/premium/hooks/useBecomePremium.js';
import { subscriptionAutoRenews } from '@features/premium/premium.js';
import { usePremiumMessages } from '@features/premium/translations/usePremiumMessages.js';
import { usePurchasesMessages } from '@features/purchases/translations/usePurchasesMessages.js';
import { toastsAdd } from '@features/toasts/model/actions.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useDateTimeFormat } from '@shared/hooks/useDateTimeFormat.js';
import { useOnline } from '@shared/hooks/useOnline.js';
import {
  type JSX,
  type ReactElement,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Alert, Button, Spinner, Table } from 'react-bootstrap';
import {
  FaExclamationTriangle,
  FaExternalLinkAlt,
  FaGem,
  FaShoppingBasket,
} from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import z from 'zod';

export function PurchasesSection(): ReactElement | null {
  const user = useAppSelector((state) => state.auth.user);

  const dispatch = useDispatch();

  const online = useOnline();

  const prm = usePremiumMessages();

  const pm = usePurchasesMessages();

  const becomePremium = useBecomePremium();

  const dateFormat = useDateTimeFormat({
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const authToken = user?.authToken;

  const [state, setState] = useState<
    | { type: 'error'; error: unknown }
    | { type: 'fetching' }
    | { type: 'success'; result: PurchasesResponse }
  >({ type: 'fetching' });

  // Bumped to re-run the fetch below when something outside this component (the
  // Polar customer portal) may have changed what it shows.
  const [reload, setReload] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: reload is an intentional refetch key
  useEffect(() => {
    const ac = new AbortController();

    (async () => {
      const res = await fetch(`${process.env['API_URL']}/auth/purchases`, {
        signal: ac.signal,
        headers: {
          accept: 'application/json',
          ...(authToken ? { authorization: `Bearer ${authToken}` } : {}),
        },
      });

      if (!res.ok) {
        throw new Error();
      }

      setState({
        type: 'success',
        result: PurchasesResponseSchema.parse(await res.json()),
      });
    })().catch((error) => {
      if (ac.signal.aborted) {
        return;
      }

      setState({ type: 'error', error });
    });

    return () => {
      ac.abort();
    };
  }, [authToken, reload]);

  const [openingPortal, setOpeningPortal] = useState(false);

  // Drops the return-from-portal listener below when this section goes away, so
  // it can't outlive the component that its refresh is for.
  const portalReturnRef = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      portalReturnRef.current?.abort();
    },
    [],
  );

  // The portal URL carries a short-lived session token, so it has to be minted
  // on click rather than rendered as an href. The tab is opened synchronously
  // (before the await) or a popup blocker would swallow it, then pointed at the
  // URL once it arrives.
  //
  // `noopener`/`noreferrer` must NOT be passed here: they make `window.open`
  // return null, leaving a blank tab nothing can navigate. Severing `opener` by
  // hand gives the same protection while keeping the handle.
  function openPortal() {
    const tab = window.open('', '_blank');

    if (tab) {
      tab.opener = null;
    }

    setOpeningPortal(true);

    // Cancelling (or un-cancelling) in the portal changes the subscription
    // status and the purchase list, and nothing tells this tab about it — so
    // both are re-read once the user comes back here. Listening from here
    // rather than after the await, which the user can beat by switching back
    // while the URL is still being minted.
    portalReturnRef.current?.abort();

    const returnAc = new AbortController();

    portalReturnRef.current = returnAc;

    window.addEventListener(
      'focus',
      () => {
        dispatch(authInit());

        setReload((reload) => reload + 1);
      },
      { once: true, signal: returnAc.signal },
    );

    (async () => {
      const res = await fetch(`${process.env['API_URL']}/auth/polar/portal`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(authToken ? { authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({ returnUrl: location.origin }),
      });

      if (!res.ok) {
        throw new Error(String(res.status));
      }

      const { portalUrl } = z
        .object({ portalUrl: z.string() })
        .parse(await res.json());

      if (tab) {
        // `replace` so the blank placeholder doesn't become a history entry
        // the portal's back button would land on.
        tab.location.replace(portalUrl);
      } else {
        // Popup blocked despite the synchronous open — use this tab instead.
        location.href = portalUrl;
      }
    })()
      .catch((error) => {
        tab?.close();

        // Focus comes back to a section that shows what it already showed.
        returnAc.abort();

        dispatch(
          toastsAdd({
            style: 'danger',
            messageKey: 'general.operationError',
            messageParams: { err: error },
          }),
        );
      })
      .finally(() => setOpeningPortal(false));
  }

  const showAwaitingBankPayment = Boolean(
    state.type === 'success' &&
      state.result.intents?.some(
        (intent) => intent.status === 'awaiting_payment',
      ),
  );

  const showBankPaymentFailed = Boolean(
    state.type === 'success' &&
      state.result.intents?.some((intent) => intent.status === 'rejected'),
  );

  const t = pm?.bankIntentStatus;

  const bankStatusMessages = useMemo(() => {
    if (!t || state.type !== 'success') {
      return [];
    }

    const statuses = new Set<string>(
      state.result.intents
        .map((intnet) => intnet.bankIntentStatus)
        .filter((bankIntentStatus) => bankIntentStatus !== null),
    );

    const out: string[] = [];

    const push = (status: string, text: string) => {
      if (statuses.has(status)) {
        out.push(text);
      }
    };

    push('pending_settlement', t.pending_settlement);
    push('manual_review', t.manual_review);
    push('paid', t.paid);
    push('expired', t.expired);
    push('failed', t.failed);
    push('rejected', t.rejected);
    push('created', t.created);

    for (const status of statuses) {
      if (
        ![
          'pending_settlement',
          'manual_review',
          'paid',
          'expired',
          'failed',
          'rejected',
          'created',
          '',
        ].includes(status)
      ) {
        out.push(t.unknown.replace('{}', status));
      }
    }

    return out;
  }, [t, state]);

  if (!user) {
    return null;
  }

  function itemToString(item: Purchase): undefined | string | JSX.Element {
    switch (item.type) {
      case 'premium':
        return pm?.premium;
      case 'credits':
        return pm?.credits(item.amount);
      default:
        return 'Unknown';
    }
  }

  return (
    <>
      {becomePremium ? (
        <Alert
          variant="warning"
          className="d-flex justify-content-between gap-4 align-items-center"
        >
          <span className="flex-grow-1">
            {user.premiumExpiration
              ? pm?.premiumExpired(
                  <b>{dateFormat.format(user.premiumExpiration!)}</b>,
                )
              : pm?.notPremiumYet}
          </span>

          <Button
            className="m-n2 ms-0"
            disabled={!online}
            onClick={becomePremium}
          >
            <FaGem />
            <Text m={prm} k="becomePremium" />
          </Button>
        </Alert>
      ) : (
        <Alert variant="success">
          <FaGem />{' '}
          {subscriptionAutoRenews(user)
            ? prm?.youArePremiumRenews
            : prm?.youArePremium(dateFormat.format(user.premiumExpiration!))}
        </Alert>
      )}

      {(() => {
        switch (state.type) {
          case 'fetching':
            return (
              <div className="d-flex flex-column">
                <Spinner className="align-self-center" animation="border" />
              </div>
            );
          case 'error':
            return (
              <Alert variant="danger">
                <Text>{(m) => m.general.loadError({ err: state.error })}</Text>
              </Alert>
            );
          case 'success':
            return (
              <>
                {showAwaitingBankPayment && (
                  <Alert variant="info">
                    <FaShoppingBasket /> <Text m={pm} k="awaitingBankPayment" />
                  </Alert>
                )}

                {showBankPaymentFailed && (
                  <Alert variant="danger">
                    <FaExclamationTriangle />{' '}
                    <Text m={pm} k="bankPaymentFailed" />
                  </Alert>
                )}

                {bankStatusMessages.length > 0 && (
                  <Alert variant="secondary">
                    <ul className="mb-0 ps-3">
                      {bankStatusMessages.map((message) => (
                        <li key={message}>{message}</li>
                      ))}
                    </ul>
                  </Alert>
                )}

                <CreditsAlert buy explainCredits />

                <Table>
                  <thead>
                    <tr>
                      <th>
                        <Text m={pm} k="date" />
                      </th>
                      <th>
                        <Text m={pm} k="item" />
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {state.result.purchases.length === 0 ? (
                      <tr key="empty">
                        <td colSpan={2} className="text-center">
                          <Text m={pm} k="noPurchases" />
                        </td>
                      </tr>
                    ) : (
                      state.result.purchases.map((purchase, i) => (
                        <tr key={i}>
                          <td>{dateFormat.format(purchase.createdAt)}</td>
                          <td>{itemToString(purchase.item)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>

                {state.result.polarCustomer && (
                  <div className="d-flex flex-column align-items-start gap-1">
                    <Button
                      variant="secondary"
                      disabled={openingPortal || !online}
                      onClick={openPortal}
                    >
                      {openingPortal ? (
                        <Spinner animation="border" size="sm" />
                      ) : (
                        <FaExternalLinkAlt />
                      )}
                      <Text m={pm} k="managePayments" />
                    </Button>

                    <small className="text-body-secondary">
                      <Text m={pm} k="managePaymentsHint" />
                    </small>
                  </div>
                )}
              </>
            );
        }
      })()}
    </>
  );
}
