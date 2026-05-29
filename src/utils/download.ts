import { createObjectUrl, revokeObjectUrl } from './blobCleanup';

export async function downloadBlob(blob: Blob, filename: string): Promise<void> {
  const url = createObjectUrl(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => revokeObjectUrl(url), 250);
}
