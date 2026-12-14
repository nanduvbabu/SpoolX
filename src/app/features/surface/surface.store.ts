import { inject, Injectable, signal } from '@angular/core';
import { MESSAGES, SURFACE_STATUS_CONFIG } from '@core/constants';
import {
  ListQuery,
  Page,
  RuleResult,
  SurfaceFilter,
  SurfaceRow,
  UpdateSurfaceDto,
} from '@core/models';
import { SurfaceRepository } from '@core/repositories/surface.repository';
import { NotificationService } from '@core/services/notification.service';
import { toAppError } from '@core/utils/error.utils';
import { ListStore } from '@core/utils/list-store';
import { canChangeSurfaceRecord } from '@core/utils/rules/dispatch.rules';
import { finalize, Observable, tap } from 'rxjs';

@Injectable()
export class SurfaceStore extends ListStore<SurfaceRow, SurfaceFilter> {
  private readonly repository = inject(SurfaceRepository);
  private readonly notifications = inject(NotificationService);
  private readonly savingState = signal(false);
  readonly saving = this.savingState.asReadonly();

  constructor() {
    super({ field: 'status', direction: 'asc' });
  }

  protected fetch(query: ListQuery<SurfaceFilter>): Observable<Page<SurfaceRow>> {
    return this.repository.list(query);
  }

  updateRule(row: SurfaceRow, dto?: UpdateSurfaceDto): RuleResult {
    return canChangeSurfaceRecord(row, dto);
  }

  update(row: SurfaceRow, dto: UpdateSurfaceDto): Observable<SurfaceRow> {
    this.savingState.set(true);
    return this.repository.update(row.id, dto).pipe(
      tap({
        next: () => {
          this.notifications.success(
            MESSAGES.surface.updated(row.spoolNo, SURFACE_STATUS_CONFIG[dto.status].label),
          );
          this.load();
        },
        error: (e: unknown) => this.notifications.error(toAppError(e).message),
      }),
      finalize(() => this.savingState.set(false)),
    );
  }
}
