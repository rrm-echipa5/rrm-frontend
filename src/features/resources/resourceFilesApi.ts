import { apiDownload, apiRequest } from '../../api/client';
import type { ResourceFile, ResourceFileType } from '../../api/types';

/** Datele unui fișier nou: conținutul, tipul și titlul afișat (implicit, numele fișierului). */
export interface ResourceFileUpload {
  file: File;
  type: ResourceFileType;
  title?: string;
}

/** `POST /api/resources/{resourceId}/files` (multipart): un manual PDF sau o poză. */
export function uploadResourceFile(
  resourceId: number,
  upload: ResourceFileUpload,
): Promise<ResourceFile> {
  const body = new FormData();
  body.append('file', upload.file);
  body.append('type', upload.type);
  if (upload.title !== undefined && upload.title.trim() !== '') {
    body.append('title', upload.title.trim());
  }
  return apiRequest<ResourceFile>(`/resources/${String(resourceId)}/files`, {
    method: 'POST',
    body,
  });
}

/** `DELETE /api/resources/{resourceId}/files/{fileId}` */
export function deleteResourceFile(resourceId: number, fileId: number): Promise<undefined> {
  return apiRequest<undefined>(`/resources/${String(resourceId)}/files/${String(fileId)}`, {
    method: 'DELETE',
  });
}

/** `GET` pe `ResourceFile.url`: conținutul fișierului, descărcat cu token-ul sesiunii. */
export function downloadResourceFile(file: Pick<ResourceFile, 'url'>): Promise<Blob> {
  return apiDownload(file.url);
}
