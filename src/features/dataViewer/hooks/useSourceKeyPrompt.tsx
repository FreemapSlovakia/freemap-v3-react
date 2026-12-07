import {
  type ModalBodyProps,
  useModal,
} from '@shared/components/ModalProvider.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useCallback } from 'react';
import { Form } from 'react-bootstrap';
import { useDataViewerMessages } from '../translations/useDataViewerMessages.js';

function KeyField({ value, setValue, submit }: ModalBodyProps<string>) {
  const tvm = useDataViewerMessages();

  return (
    <Form.Group controlId="importSourceKey" className="mt-3">
      <Form.Label>{tvm?.sourcePrompt.property}</Form.Label>

      <Form.Control
        value={value}
        autoFocus
        onChange={(e) => setValue(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();

            submit();
          }
        }}
      />
    </Form.Group>
  );
}

/**
 * Asks, for an import of several files or shapefile layers, which property to
 * name each feature's one in — the last one used offered. Resolves to the key,
 * undefined to add none, or null to give the import up (Cancel, Escape).
 */
export function useSourceKeyPrompt(): () => Promise<string | null | undefined> {
  const open = useModal();

  const tvm = useDataViewerMessages();

  const lastKey = useAppSelector(
    (state) => state.trackViewerSettings.importSourceKey,
  );

  return useCallback(async () => {
    const { result, value } = await open<string>({
      title: tvm?.sourcePrompt.title,
      message: tvm?.sourcePrompt.message,
      body: KeyField,
      initialValue: lastKey,
      confirmLabel: tvm?.sourcePrompt.add,
      extraLabel: tvm?.sourcePrompt.skip,
      confirmDisabled: (key) => !key.trim(),
    });

    return result === 'cancel'
      ? null
      : result === 'confirm'
        ? value.trim() || undefined
        : undefined;
  }, [open, tvm, lastKey]);
}
