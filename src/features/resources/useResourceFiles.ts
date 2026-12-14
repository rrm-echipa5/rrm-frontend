import {
  useMutation,
  type UseMutationResult,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import type { ApiError } from '../../api/client';
import type { ResourceFile } from '../../api/types';
import {
  deleteResourceFile,
  downloadResourceFile,
  type ResourceFileUpload,
  uploadResourceFile,
} from './resourceFilesApi';

/** Fișa și catalogul se reîncarcă după orice schimbare a fișierelor (lista `files`). */
function useInvalidateResources(): () => Promise<void> {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['resources'] });
}

/** Încarcă un manual sau o poză pentru resursa dată. */
export function useUploadResourceFile(
  resourceId: number,
): UseMutationResult<ResourceFile, ApiError, ResourceFileUpload> {
  const invalidate = useInvalidateResources();
  return useMutation<ResourceFile, ApiError, ResourceFileUpload>({
    mutationFn: (upload) => uploadResourceFile(resourceId, upload),
    onSuccess: invalidate,
  });
}

/** Șterge un fișier al resursei date (după id-ul fișierului). */
export function useDeleteResourceFile(
  resourceId: number,
): UseMutationResult<undefined, ApiError, number> {
  const invalidate = useInvalidateResources();
  return useMutation<undefined, ApiError, number>({
    mutationFn: (fileId) => deleteResourceFile(resourceId, fileId),
    onSuccess: invalidate,
  });
}

/**
 * Adresa locală (`blob:`) a unui fișier descărcat cu token, pentru `<img src>`; `null` cât se
 * încarcă sau dacă nu se poate descărca. Adresa rămâne în cache cât e deschisă aplicația (o poză
 * pe resursă), ca revenirea în fișă să nu descarce poza din nou.
 */
export function useFileObjectUrl(file: ResourceFile | undefined): {
  url: string | null;
  failed: boolean;
} {
  const content = useQuery<string, ApiError>({
    queryKey: ['file-content', file?.url],
    queryFn: async () => URL.createObjectURL(await downloadResourceFile(file ?? { url: '' })),
    enabled: file !== undefined,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });
  return { url: content.data ?? null, failed: content.isError };
}

/** Deschide un fișier (de exemplu un manual PDF) descărcat cu token, ca descărcare a browserului. */
export async function saveFile(file: ResourceFile): Promise<void> {
  const blob = await downloadResourceFile(file);
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = file.fileName;
  link.click();
  // Browserul a preluat deja descărcarea; adresa locală nu mai e necesară.
  setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 0);
}
