import { inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MESSAGES } from '@core/constants';
import { WelderStatus } from '@core/enums';
import {
  AppError,
  CreateWelderDto,
  ListQuery,
  Page,
  UpdateWelderDto,
  Welder,
  WelderFilter,
  WeldLogEntry,
  Wps,
} from '@core/models';
import { WeldJointRepository } from '@core/repositories/weld-joint.repository';
import { WelderRepository } from '@core/repositories/welder.repository';
import { NotificationService } from '@core/services/notification.service';
import { toAppError } from '@core/utils/error.utils';
import { ListStore } from '@core/utils/list-store';
import { daysUntilExpiry, welderStatus } from '@core/utils/rules/welding.rules';
import { finalize, forkJoin, map, Observable, switchMap, tap } from 'rxjs';

export interface WelderRow extends Welder {
  readonly status: WelderStatus;
  readonly daysLeft: number;
  readonly welds: number;
  readonly repairRatePercent: number;
}

@Injectable()
export class WeldersStore extends ListStore<WelderRow, WelderFilter> {
  private readonly repository = inject(WelderRepository);
  private readonly jointRepository = inject(WeldJointRepository);
  private readonly notifications = inject(NotificationService);

  private readonly selectedState = signal<WelderRow | null>(null);
  private readonly weldsState = signal<readonly WeldLogEntry[]>([]);
  private readonly wpsState = signal<readonly Wps[]>([]);
  private readonly detailLoadingState = signal(false);
  private readonly detailErrorState = signal<AppError | null>(null);
  private readonly savingState = signal(false);

  readonly selected = this.selectedState.asReadonly();
  readonly welds = this.weldsState.asReadonly();
  readonly wps = this.wpsState.asReadonly();
  readonly detailLoading = this.detailLoadingState.asReadonly();
  readonly detailError = this.detailErrorState.asReadonly();
  readonly saving = this.savingState.asReadonly();

  constructor() {
    super({ field: 'code', direction: 'asc' });
  }

  protected fetch(query: ListQuery<WelderFilter>): Observable<Page<WelderRow>> {
    return forkJoin({ page: this.repository.list(query), stats: this.repository.stats() }).pipe(
      map(({ page, stats }) => ({
        total: page.total,
        items: page.items.map((w) => this.toRow(w, stats)),
      })),
    );
  }

  loadWelder(id: string): void {
    this.detailLoadingState.set(true);
    this.detailErrorState.set(null);
    forkJoin({ welder: this.repository.getById(id), stats: this.repository.stats() })
      .pipe(
        tap(({ welder, stats }) => this.selectedState.set(this.toRow(welder, stats))),
        switchMap(({ welder }) => this.jointRepository.listByWelder(welder.code)),
        finalize(() => this.detailLoadingState.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (welds) => this.weldsState.set(welds),
        error: (e: unknown) => this.detailErrorState.set(toAppError(e)),
      });
  }

  loadWps(): void {
    this.detailLoadingState.set(true);
    this.repository
      .listWps()
      .pipe(
        finalize(() => this.detailLoadingState.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((wps) => this.wpsState.set(wps));
  }

  create(dto: CreateWelderDto): Observable<Welder> {
    return this.mutate(this.repository.create(dto), (w) =>
      this.notifications.success(MESSAGES.welders.created(w.code)),
    );
  }

  update(id: string, dto: UpdateWelderDto): Observable<Welder> {
    return this.mutate(this.repository.update(id, dto), (w) =>
      this.notifications.success(MESSAGES.welders.updated(w.code)),
    );
  }

  private toRow(
    welder: Welder,
    stats: readonly { welderCode: string; welds: number; repairRatePercent: number }[],
  ): WelderRow {
    const today = new Date();
    const s = stats.find((x) => x.welderCode === welder.code);
    return {
      ...welder,
      status: welderStatus(welder, today),
      daysLeft: daysUntilExpiry(welder, today),
      welds: s?.welds ?? 0,
      repairRatePercent: s?.repairRatePercent ?? 0,
    };
  }

  private mutate<T>(source: Observable<T>, onSuccess: (value: T) => void): Observable<T> {
    this.savingState.set(true);
    return source.pipe(
      tap({
        next: onSuccess,
        error: (e: unknown) => this.notifications.error(toAppError(e).message),
      }),
      finalize(() => this.savingState.set(false)),
    );
  }
}
