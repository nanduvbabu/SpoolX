import { defer, delay, Observable, of, throwError } from 'rxjs';
import { MOCK_LATENCY_MS } from '../../constants/app.constants';
import { AppError } from '../../models/common.model';

/** Runs `work` lazily and emits its result after the simulated latency. */
export function withLatency<T>(work: () => T): Observable<T> {
  return defer(() => of(work())).pipe(delay(MOCK_LATENCY_MS));
}

export function failWith(error: AppError): Observable<never> {
  return defer(() => throwError(() => error)).pipe(delay(MOCK_LATENCY_MS));
}

export function isAppError(value: unknown): value is AppError {
  return typeof value === 'object' && value !== null && 'code' in value && 'message' in value;
}
