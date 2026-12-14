import { inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MESSAGES, NDT_RESULT_CONFIG } from '@core/constants';
import { SpoolStatus } from '@core/enums';
import {
  CreateNcrDto,
  ListQuery,
  NcrFilter,
  NcrRow,
  NdtFilter,
  NdtResultOutcome,
  NdtRow,
  Page,
  RecordNdtResultDto,
  RuleResult,
  Spool,
} from '@core/models';
import { QualityRepository } from '@core/repositories/quality.repository';
import { SpoolRepository } from '@core/repositories/spool.repository';
import { NotificationService } from '@core/services/notification.service';
import { toAppError } from '@core/utils/error.utils';
import { ListStore } from '@core/utils/list-store';
import { canCloseNcr, canRecordNdt } from '@core/utils/rules/quality.rules';
import { finalize, map, Observable, tap } from 'rxjs';

const SPOOL_LOOKUP_SIZE = 1000;

/** Saving flag and error snackbar shared by the quality stores. */
function withSaving<T>(
  saving: ReturnType<typeof signal<boolean>>,
  notifications: NotificationService,
  source: Observable<T>,
): Observable<T> {
  saving.set(true);
  return source.pipe(
    tap({ error: (e: unknown) => notifications.error(toAppError(e).message) }),
    finalize(() => saving.set(false)),
  );
}

@Injectable()
export class NdtStore extends ListStore<NdtRow, NdtFilter> {
  private readonly repository = inject(QualityRepository);
  private readonly notifications = inject(NotificationService);
  private readonly savingState = signal(false);
  readonly saving = this.savingState.asReadonly();

  constructor() {
    super({ field: 'requestedAt', direction: 'desc' });
  }

  protected fetch(query: ListQuery<NdtFilter>): Observable<Page<NdtRow>> {
    return this.repository.listNdt(query);
  }

  recordRule(row: NdtRow): RuleResult {
    return canRecordNdt(row);
  }

  record(row: NdtRow, dto: RecordNdtResultDto): Observable<NdtResultOutcome> {
    return withSaving(
      this.savingState,
      this.notifications,
      this.repository.recordNdt(row.id, dto),
    ).pipe(
      tap((outcome) => {
        if (outcome.repeatFailure) {
          this.notifications.error(
            MESSAGES.quality.secondFailure(`${row.spoolNo} / ${row.jointNo}`),
          );
        } else {
          this.notifications.success(
            MESSAGES.quality.recorded(row.reportNo, NDT_RESULT_CONFIG[dto.result].label),
          );
        }
        this.load();
      }),
    );
  }
}

@Injectable()
export class NcrStore extends ListStore<NcrRow, NcrFilter> {
  private readonly repository = inject(QualityRepository);
  private readonly spoolRepository = inject(SpoolRepository);
  private readonly notifications = inject(NotificationService);
  private readonly savingState = signal(false);
  private readonly spoolsState = signal<readonly Spool[]>([]);
  readonly saving = this.savingState.asReadonly();
  readonly spools = this.spoolsState.asReadonly();

  constructor() {
    super({ field: 'raisedAt', direction: 'desc' });
  }

  protected fetch(query: ListQuery<NcrFilter>): Observable<Page<NcrRow>> {
    return this.repository.listNcrs(query);
  }

  /** Spools that can still receive an NCR (not yet dispatched). */
  loadSpools(): void {
    this.spoolRepository
      .list({ page: 0, pageSize: SPOOL_LOOKUP_SIZE, sort: { field: 'spoolNo', direction: 'asc' } })
      .pipe(
        map((page) => page.items.filter((s) => s.status !== SpoolStatus.Dispatched)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((spools) => this.spoolsState.set(spools));
  }

  closeRule(row: NcrRow): RuleResult {
    return canCloseNcr(row);
  }

  create(dto: CreateNcrDto): Observable<NcrRow> {
    return withSaving(this.savingState, this.notifications, this.repository.createNcr(dto)).pipe(
      tap((ncr) => {
        this.notifications.success(MESSAGES.quality.ncrRaised(ncr.ncrNo));
        this.load();
      }),
    );
  }

  close(row: NcrRow, correctiveAction: string): Observable<NcrRow> {
    return withSaving(
      this.savingState,
      this.notifications,
      this.repository.closeNcr(row.id, correctiveAction),
    ).pipe(
      tap((ncr) => {
        this.notifications.success(MESSAGES.quality.ncrClosed(ncr.ncrNo));
        this.load();
      }),
    );
  }
}
