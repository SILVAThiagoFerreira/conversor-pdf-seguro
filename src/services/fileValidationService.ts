import { FILE_LIMITS, SUPPORTED_INPUT_EXTENSIONS, getFileExtension, inferInputKind } from '../utils/fileTypes';
import { exceedsFileLimit, isPotentiallyDangerous } from './securityService';

export type ValidationResult = {
  valid: boolean;
  reason?: string;
};

export function validateFile(file: File): ValidationResult {
  if (isPotentiallyDangerous(file)) {
    return { valid: false, reason: 'Arquivo bloqueado por extensão potencialmente perigosa.' };
  }
  if (exceedsFileLimit(file)) {
    return { valid: false, reason: `Arquivo excede o limite de ${Math.round(FILE_LIMITS.maxFileSizeBytes / 1024 / 1024)} MB.` };
  }
  const ext = getFileExtension(file.name);
  const kind = inferInputKind(file);
  if (!SUPPORTED_INPUT_EXTENSIONS.includes(ext as (typeof SUPPORTED_INPUT_EXTENSIONS)[number]) && kind === 'unknown') {
    return { valid: false, reason: 'Tipo de arquivo não suportado.' };
  }
  return { valid: true };
}

export function validateFiles(files: File[]): ValidationResult {
  if (files.length > FILE_LIMITS.maxFiles) {
    return { valid: false, reason: `Máximo de ${FILE_LIMITS.maxFiles} arquivos por sessão.` };
  }
  for (const file of files) {
    const result = validateFile(file);
    if (!result.valid) return result;
  }
  return { valid: true };
}
