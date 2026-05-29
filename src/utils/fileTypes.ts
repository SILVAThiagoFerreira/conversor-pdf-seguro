export const IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const PDF_MIME_TYPES = ['application/pdf'] as const;
export const TEXT_MIME_TYPES = ['text/plain', 'text/markdown', 'application/json', 'text/html', 'text/csv'] as const;

export const SUPPORTED_INPUT_EXTENSIONS = [
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.txt',
  '.csv',
  '.json',
  '.md',
  '.markdown',
  '.html',
  '.htm',
  '.docx',
  '.xlsx'
] as const;

export const OUTPUT_FORMATS = [
  'pdf',
  'png',
  'jpg',
  'txt',
  'zip',
  'pdf-optimized',
  'pdf-split',
  'pdf-merge'
] as const;

export type OutputFormat = (typeof OUTPUT_FORMATS)[number];

export const FILE_LIMITS = {
  maxFiles: 12,
  maxFileSizeBytes: 75 * 1024 * 1024,
  largeFileWarningBytes: 15 * 1024 * 1024
} as const;

export function getFileExtension(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx).toLowerCase() : '';
}

export function inferInputKind(file: File): 'pdf' | 'image' | 'text' | 'docx' | 'xlsx' | 'unknown' {
  const ext = getFileExtension(file.name);
  if (ext === '.pdf' || file.type === 'application/pdf') return 'pdf';
  if (IMAGE_MIME_TYPES.includes(file.type as (typeof IMAGE_MIME_TYPES)[number]) || ['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) return 'image';
  if (['.txt', '.csv', '.json', '.md', '.markdown', '.html', '.htm'].includes(ext) || TEXT_MIME_TYPES.includes(file.type as (typeof TEXT_MIME_TYPES)[number])) return 'text';
  if (ext === '.docx' || file.type.includes('wordprocessingml.document')) return 'docx';
  if (ext === '.xlsx' || file.type.includes('spreadsheetml.sheet')) return 'xlsx';
  return 'unknown';
}

export function humanFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let size = bytes / 1024;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  return `${size.toFixed(size >= 10 ? 0 : 1)} ${units[unitIndex]}`;
}

export function fileIcon(kind: ReturnType<typeof inferInputKind>): string {
  switch (kind) {
    case 'pdf':
      return 'PDF';
    case 'image':
      return 'IMG';
    case 'text':
      return 'TXT';
    case 'docx':
      return 'DOCX';
    case 'xlsx':
      return 'XLSX';
    default:
      return 'ARQ';
  }
}
