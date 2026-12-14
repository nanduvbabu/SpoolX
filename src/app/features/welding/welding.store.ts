import { inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MESSAGES } from '@core/constants';
import {
  ListQuery,
  LogWeldDto,
  Page,
  RuleResult,
  Welder,
  WeldLogEntry,
  WeldLogFilter,
  Wps,
} from '@core/models';
import { WeldJointRepository } from '@core/repositories/weld-joint.repository';
import { WelderRepository } from '@core/repositories/welder.repository';
import { NotificationService } from '@core/services/notification.service';
import { toAppError } from '@core/utils/error.utils';
import { ListStore } from '@core/utils/list-store';
import { canLogWeld, canWeldJoint } from '@core/utils/rules/welding.rules';
import { finalize, forkJoin, Observable, tap } from 'rxjs';

@Injectable()
export class WeldingStore extends ListStore<WeldLogEntry, WeldLogFilter> {
  private readonly repository = inject(WeldJointRepository);
  private readonly welderRepository = inject(WelderRepository);
  private readonly notifications = inject(NotificationService);

  private readonly weldersState = signal<readonly Welder[]>([]);
  private readonly wpsState = signal<readonly Wps[]>([]);
  private readonly savingState = signal(false);

  readonly welders = this.weldersState.asReadonly();
  readonly wps = this.wpsState.asReadonly();
  readonly saving = this.savingState.asReadonly();

  constructor() {
    super({ field: 'spoolNo', direction: 'asc' });
  }

  protected fetch(query: ListQuery<WeldLogFilter>): Observable<Page<WeldLogEntry>> {
    return this.repository.list(query);
  }

  loadReferences(): void {
    forkJoin({ welders: this.welderRepository.listAll(), wps: this.welderRepository.listWps() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ welders, wps }) => {
        this.weldersState.set(welders);
        this.wpsState.set(wps);
      });
  }

  jointRule(joint: WeldLogEntry): RuleResult {
    return canWeldJoint(joint);
  }

  /** Checks the welder and WPS against the joint before the repository call. */
  logRule(joint: WeldLogEntry, welderCode: string, wpsNo: string, weldDate: Date): RuleResult {
    const welder = this.weldersState().find((w) => w.code === welderCode);
    const wps = this.wpsState().find((w) => w.wpsNo === wpsNo);
    if (!welder || !wps) {
      return { allowed: false };
    }
    return canLogWeld({ joint, welder, wps, material: joint.material, weldDate });
  }

  logWeld(joint: WeldLogEntry, dto: LogWeldDto): Observable<WeldLogEntry> {
    this.savingState.set(true);
    return this.repository.logWeld(joint.id, dto).pipe(
      tap({
        next: () => {
          this.notifications.success(
            MESSAGES.welding.logged(`${joint.spoolNo} / ${joint.jointNo}`),
          );
          this.load();
        },
        error: (e: unknown) => this.notifications.error(toAppError(e).message),
      }),
      finalize(() => this.savingState.set(false)),
    );
  }
}
