import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MESSAGES, PAINT_STEP_CONFIG } from '@core/constants';
import { PaintResult, PaintStage, PaintStep } from '@core/enums';
import { PaintStepRecord, PaintSystem } from '@core/models';
import { nextPaintStep, paintStepsFor } from '@core/utils/rules/paint.rules';
import { AppDatePipe } from '@shared/pipes/app-date.pipe';
import { readingSummary } from '../../paint-readings';

type StepState = 'done' | 'current' | 'upcoming';

interface Attempt {
  readonly id: string;
  readonly doneOn: string;
  readonly by: string;
  readonly summary: string;
  readonly failures: string;
}

interface TimelineStep {
  readonly step: PaintStep;
  readonly label: string;
  readonly icon: string;
  readonly state: StepState;
  readonly rework: boolean;
  readonly done?: Attempt;
  readonly rejected: readonly Attempt[];
}

const text = MESSAGES.paint;

function attempt(record: PaintStepRecord): Attempt {
  return {
    id: record.id,
    doneOn: record.doneOn,
    by: text.by(record.inspector),
    summary: readingSummary(record),
    failures: record.failures.join(' · '),
  };
}

/** The steps of one item's paint system, with what was recorded at each. */
@Component({
  selector: 'app-paint-step-timeline',
  imports: [AppDatePipe],
  templateUrl: './paint-step-timeline.html',
  styleUrl: './paint-step-timeline.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaintStepTimeline {
  readonly system = input.required<PaintSystem>();
  readonly stage = input.required<PaintStage>();
  readonly reworkStep = input<PaintStep>();
  readonly records = input<readonly PaintStepRecord[]>([]);

  protected readonly rejectedLabel = text.rejectedAttempt;

  protected readonly steps = computed<readonly TimelineStep[]>(() => {
    const system = this.system();
    const next = nextPaintStep(this.stage(), system);
    const steps = paintStepsFor(system);
    const nextIndex = next ? steps.indexOf(next) : steps.length;
    return steps.map((step, index) => {
      const records = this.records().filter((r) => r.step === step);
      const accepted = records.filter((r) => r.result === PaintResult.Accepted).at(-1);
      const config = PAINT_STEP_CONFIG[step];
      return {
        step,
        label: config.label,
        icon: config.icon,
        state: index < nextIndex ? 'done' : index === nextIndex ? 'current' : 'upcoming',
        rework: this.reworkStep() === step,
        done: accepted ? attempt(accepted) : undefined,
        rejected: records.filter((r) => r.result === PaintResult.Rejected).map(attempt),
      };
    });
  });
}
