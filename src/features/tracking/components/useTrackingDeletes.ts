import { whenProcessed } from '@app/store/middleware/processorMiddleware.js';
import { useConfirmDelete } from '@shared/components/ModalProvider.js';
import { useDispatch } from 'react-redux';
import { trackingActions } from '../model/actions.js';
import type { AccessToken, Device, TrackedDevice } from '../model/types.js';
import { useTrackingMessages } from '../translations/useTrackingMessages.js';

// Each asks, then deletes, and resolves whether it did.

export function useDeleteDevice(): (device: Device) => Promise<boolean> {
  const tm = useTrackingMessages();

  const dispatch = useDispatch();

  const confirmDelete = useConfirmDelete();

  return async (device) => {
    if (
      !(await confirmDelete(
        tm?.devices.deleteTitle,
        tm?.devices.delete(device.name),
      ))
    ) {
      return false;
    }

    const action = trackingActions.deleteDevice(device.id);

    dispatch(action);

    return whenProcessed(action);
  };
}

export function useDeleteAccessToken(): (
  accessToken: AccessToken,
) => Promise<boolean> {
  const tm = useTrackingMessages();

  const dispatch = useDispatch();

  const confirmDelete = useConfirmDelete();

  return async (accessToken) => {
    if (
      !(await confirmDelete(
        tm?.accessToken.deleteTitle,
        tm?.accessToken.delete(accessToken.token),
      ))
    ) {
      return false;
    }

    const action = trackingActions.deleteAccessToken(accessToken.id);

    dispatch(action);

    return whenProcessed(action);
  };
}

export function useDeleteTrackedDevice(): (
  device: TrackedDevice,
) => Promise<boolean> {
  const tm = useTrackingMessages();

  const dispatch = useDispatch();

  const confirmDelete = useConfirmDelete();

  return async (device) => {
    if (
      !(await confirmDelete(
        tm?.trackedDevices.deleteTitle,
        tm?.trackedDevices.delete(device.label || device.token),
      ))
    ) {
      return false;
    }

    dispatch(trackingActions.deleteTrackedDevice(device.token));

    return true;
  };
}
