import type { RootState } from '@app/store/store.js';
import {
  type ModalBodyProps,
  useModal,
} from '@shared/components/ModalProvider.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { ReactElement } from 'react';
import { Form } from 'react-bootstrap';
import { FaFlag } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import z from 'zod';
import { contentReportSend, type ReportRef } from './model/actions.js';
import { useContentReportMessages } from './translations/useContentReportMessages.js';

type Value = { text: string; email: string };

// The API answers a confirmed address itself; any other is asked for.
const hasConfirmedEmail = (state: RootState) =>
  Boolean(state.auth.user?.email && state.auth.user.emailVerified);

function ReportForm({ value, setValue }: ModalBodyProps<Value>): ReactElement {
  const crm = useContentReportMessages();

  const hasEmail = useAppSelector(hasConfirmedEmail);

  return (
    <>
      <Form.Group className="mt-3" controlId="report-text">
        <Form.Label>{crm?.details}</Form.Label>

        <Form.Control
          as="textarea"
          rows={3}
          maxLength={4096}
          value={value.text}
          onChange={(e) => {
            const text = e.currentTarget.value;

            setValue((v) => ({ ...v, text }));
          }}
        />
      </Form.Group>

      {!hasEmail && (
        <Form.Group className="mt-3" controlId="report-email">
          <Form.Label>{crm?.email}</Form.Label>

          <Form.Control
            type="email"
            maxLength={255}
            value={value.email}
            onChange={(e) => {
              const email = e.currentTarget.value;

              setValue((v) => ({ ...v, email }));
            }}
          />
        </Form.Group>
      )}
    </>
  );
}

// The API's own check: an address it refuses fails the whole report.
const invalidEmail = (email: string) =>
  email.trim() !== '' && !z.email().safeParse(email.trim()).success;

/** Opens the dialog reporting `ref` to the moderators, and sends it. */
export function useReportContent(): (ref: ReportRef) => Promise<void> {
  const open = useModal();

  const dispatch = useDispatch();

  const crm = useContentReportMessages();

  // An unconfirmed address is offered, to correct or keep.
  const accountEmail = useAppSelector((state) =>
    hasConfirmedEmail(state) ? '' : (state.auth.user?.email ?? ''),
  );

  return async (ref) => {
    const { result, value } = await open<Value>({
      title: crm?.title,
      icon: <FaFlag />,
      message: crm?.intro,
      body: ReportForm,
      size: 'md',
      initialValue: { text: '', email: accountEmail },
      confirmLabel: crm?.send,
      confirmDisabled: (v) => invalidEmail(v.email),
    });

    if (result === 'confirm') {
      dispatch(
        contentReportSend({
          ...ref,
          text: value.text,
          email: value.email || undefined,
        }),
      );
    }
  };
}
