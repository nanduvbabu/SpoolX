import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MESSAGES } from '@core/constants';
import { AppError, PaintSystem, SavePaintSystemDto } from '@core/models';
import { PaintSystemRepository } from '@core/repositories/paint-system.repository';
import { NotificationService } from '@core/services/notification.service';
import { toAppError } from '@core/utils/error.utils';
import { finalize, Observable, tap } from 'rxjs';

@Injectable()
export class PaintSystemsStore {
  private readonly repository = inject(PaintSystemRepository);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly systemsState = signal<readonly PaintSystem[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<AppError | null>(null);
  private readonly savingState = signal(false);

  readonly systems = this.systemsState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly saving = this.savingState.asReadonly();

  load(): void {
    this.loadingState.set(true);
    this.errorState.set(null);
    this.repository
      .listAll()
      .pipe(
        finalize(() => this.loadingState.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (systems) => this.systemsState.set(systems),
        error: (e: unknown) => this.errorState.set(toAppError(e)),
      });
  }

  /** Creates a system, or updates it when `id` is given. */
  save(dto: SavePaintSystemDto, id?: string): Observable<PaintSystem> {
    this.savingState.set(true);
    const request = id ? this.repository.update(id, dto) : this.repository.create(dto);
    return request.pipe(
      tap({
        next: (system) => {
          this.notifications.success(MESSAGES.paint.systemSaved(system.code));
          this.load();
        },
        error: (e: unknown) => this.notifications.error(toAppError(e).message),
      }),
      finalize(() => this.savingState.set(false)),
    );
  }
}
