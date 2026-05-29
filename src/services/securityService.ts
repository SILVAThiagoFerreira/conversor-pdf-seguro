import { FILE_LIMITS, getFileExtension, inferInputKind } from '../utils/fileTypes';

const dangerousExtensions = new Set(['.exe', '.msi', '.bat', '.cmd', '.com', '.scr', '.ps1', '.vbs', '.js', '.jar', '.apk', '.dll', '.sys']);

export function isPotentiallyDangerous(file: File): boolean {
  const ext = getFileExtension(file.name);
  return dangerousExtensions.has(ext) || file.name.toLowerCase().includes('.pdf.exe');
}

export function exceedsFileLimit(file: File): boolean {
  return file.size > FILE_LIMITS.maxFileSizeBytes;
}

export function isLargeFile(file: File): boolean {
  return file.size >= FILE_LIMITS.largeFileWarningBytes;
}

export function getSecurityMessage(): string {
  return 'Processamento 100% local. Nenhum arquivo é enviado para servidores.';
}

export function getFileSafetySummary(file: File): string {
  const kind = inferInputKind(file);
  if (kind === 'unknown') {
    return 'Tipo de arquivo não reconhecido. Validação adicional recomendada.';
  }
  return 'Arquivo aceito para processamento local.';
}
