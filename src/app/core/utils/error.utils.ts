import { MESSAGES } from '../constants/messages.constants';
import { AppError } from '../models/common.model';

export function toAppError(error: unknown): AppError {
  if (typeof error === 'object' && error !== null && 'code' in error && 'message' in error) {
    return error as AppError;
  }
  return { code: 'UNKNOWN', message: MESSAGES.common.genericError, details: error };
}
