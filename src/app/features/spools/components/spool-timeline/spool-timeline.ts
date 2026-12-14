import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { SPOOL_STAGE_FLOW, SPOOL_STATUS_CONFIG } from '@core/constants';
import { SpoolStatus } from '@core/enums';
import { SpoolHistoryEntry, StatusConfig } from '@core/models';
import { AppDatePipe } from '@shared/pipes/app-date.pipe';

type StepState = 'done' | 'current' | 'upcoming';

interface TimelineStep {
  readonly status: SpoolStatus;
  readonly config: StatusConfig;
  readonly state: StepState;
  readonly at?: string;
  readonly flag?: StatusConfig;
}

/** Vertical list of production stages for one spool. */
@Component({
  selector: 'app-spool-timeline',
  imports: [AppDatePipe],
  templateUrl: './spool-timeline.html',
  styleUrl: './spool-timeline.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpoolTimeline {
  readonly status = input.required<SpoolStatus>();
  readonly history = input<readonly SpoolHistoryEntry[]>([]);

  protected readonly steps = computed<readonly TimelineStep[]>(() => {
    const status = this.status();
    const history = this.history();
    const reachedAt = new Map<SpoolStatus, string>();
    for (const entry of history) {
      const existing = reachedAt.get(entry.status);
      if (!existing || entry.at > existing) {
        reachedAt.set(entry.status, entry.at);
      }
    }

    // Side states (repair, hold) sit on the last normal stage the spool reached.
    let effective = status;
    let flag: StatusConfig | undefined;
    if (status === SpoolStatus.Repair) {
      effective = SpoolStatus.Ndt;
      flag = SPOOL_STATUS_CONFIG[SpoolStatus.Repair];
    } else if (status === SpoolStatus.OnHold) {
      flag = SPOOL_STATUS_CONFIG[SpoolStatus.OnHold];
      effective =
        [...history]
          .sort((a, b) => b.at.localeCompare(a.at))
          .find((e) => SPOOL_STAGE_FLOW.includes(e.status))?.status ?? SpoolStatus.NotStarted;
    }

    const currentIndex = SPOOL_STAGE_FLOW.indexOf(effective);
    const isComplete = status === SpoolStatus.Dispatched;
    return SPOOL_STAGE_FLOW.map((stage, index) => {
      const state: StepState =
        index < currentIndex || (isComplete && index === currentIndex)
          ? 'done'
          : index === currentIndex
            ? 'current'
            : 'upcoming';
      return {
        status: stage,
        config: SPOOL_STATUS_CONFIG[stage],
        state,
        at: state === 'upcoming' ? undefined : reachedAt.get(stage),
        flag: state === 'current' ? flag : undefined,
      };
    });
  });
}
