import type { ImportFailedDetails } from './types.js';

export class PsdImportError extends Error {
  readonly code = 'IMPORT_FAILED' as const;
  readonly details: ImportFailedDetails;

  constructor(message: string, options?: { cause?: unknown; details?: Partial<ImportFailedDetails> }) {
    super(message, options?.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = 'PsdImportError';
    this.details = {
      format: 'psd',
      ...options?.details,
    };
  }
}

export function isPsdImportError(err: unknown): err is PsdImportError {
  return err instanceof PsdImportError || (typeof err === 'object' && err !== null && (err as PsdImportError).code === 'IMPORT_FAILED');
}
