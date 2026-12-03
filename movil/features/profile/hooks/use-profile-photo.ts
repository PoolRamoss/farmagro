import { useCallback, useState } from 'react';
import { useFetch } from '@/hooks/use-fetch';
import { useAsyncAction } from '@/hooks/use-async-action';
import { useAuthStore } from '@/store/auth.store';
import { persistedProfilePhoto } from '@/utils/storage';
import { selectProfilePhoto, type PhotoSelection, type PhotoSource } from '../utils/photo-picker';

const PERMISSION_DENIED_MESSAGES: Record<PhotoSource, string> = {
  library: 'FarmAgro no tiene permiso para ver tus fotos. Actívalo en Ajustes del teléfono para cambiar tu foto de perfil.',
  camera: 'FarmAgro no tiene permiso para usar la cámara. Usa «Elegir archivo» o actívalo en Ajustes del teléfono.',
};
const CAMERA_UNAVAILABLE_MESSAGE = 'No se detectó una cámara en este equipo. Usa «Elegir archivo» para subir una foto existente.';

function selectionMessage(selection: PhotoSelection): string | null {
  if (selection.status === 'denied') return PERMISSION_DENIED_MESSAGES[selection.source];
  if (selection.status === 'camera-unavailable') return CAMERA_UNAVAILABLE_MESSAGE;
  return null;
}

/** Per-device profile photo: the backend only stores URLs, so the picked image stays on the phone. */
export function useProfilePhoto() {
  const userId = useAuthStore((state) => state.userId);
  const [pickedUri, setPickedUri] = useState<string | null>(null);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const { run, pending, error, clearError } = useAsyncAction();

  const fetcher = useCallback(() => persistedProfilePhoto.read(userId), [userId]);
  const { data: storedUri } = useFetch<string | null>(fetcher, null);

  /** Camera and file end in the same place: the chosen image is saved for this person and shown. */
  const changePhoto = useCallback(async (source: PhotoSource) => {
    setPermissionError(null);
    await run(async () => {
      const selection = await selectProfilePhoto(source);
      const message = selectionMessage(selection);
      if (message) {
        setPermissionError(message);
        return;
      }
      if (selection.status === 'selected') {
        await persistedProfilePhoto.save(userId, selection.uri);
        setPickedUri(selection.uri);
      }
    });
  }, [run, userId]);

  const dismissError = useCallback(() => {
    setPermissionError(null);
    clearError();
  }, [clearError]);

  return { photoUri: pickedUri ?? storedUri, changePhoto, pending, error: permissionError ?? error, dismissError };
}
