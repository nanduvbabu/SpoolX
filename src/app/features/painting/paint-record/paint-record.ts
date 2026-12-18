import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MESSAGES, PAINT_STEP_CONFIG, PAINT_STEP_FLOW } from '@core/constants';
import { PaintStep } from '@core/enums';
import { CanLeavePage } from '@core/guards/unsaved-changes.guard';
import { AuthService } from '@core/services/auth.service';
import { PermissionService } from '@core/services/permission.service';
import { workDate } from '@core/utils/date.utils';
import { toAppError } from '@core/utils/error.utils';
import { dewPointC, failedChecks, paintStepChecks } from '@core/utils/rules/paint.rules';
import { ConfirmService } from '@shared/components/confirm-dialog/confirm.service';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { ErrorState } from '@shared/components/error-state/error-state';
import { PageHeader } from '@shared/components/page-header/page-header';
import { map, Observable, startWith } from 'rxjs';
import { PaintCheckList } from '../components/paint-check-list/paint-check-list';
import { PaintItemPicker } from '../components/paint-item-picker/paint-item-picker';
import { PaintReadingFields } from '../components/paint-reading-fields/paint-reading-fields';
import { PaintRecordStore } from '../paint-record.store';
import {
  buildPaintRecordForm,
  readingsFrom,
  resetBatch,
  showStepFields,
} from './paint-record.form';

@Component({
  selector: 'app-paint-record',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatChipsModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressBarModule,
    MatSelectModule,
    PageHeader,
    EmptyState,
    ErrorState,
    PaintCheckList,
    PaintItemPicker,
    PaintReadingFields,
  ],
  templateUrl: './paint-record.html',
  styleUrl: './paint-record.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaintRecord implements CanLeavePage {
  /** Query parameters from an item page: the step to record, and its project and system. */
  readonly step = input<string>();
  readonly project = input<string>();
  readonly system = input<string>();

  protected readonly store = inject(PaintRecordStore);
  private readonly confirm = inject(ConfirmService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly permissions = inject(PermissionService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly text = MESSAGES.paint;
  protected readonly stepConfig = PAINT_STEP_CONFIG;
  protected readonly today = new Date();
  protected readonly allowedSteps = computed(() =>
    PAINT_STEP_FLOW.filter((s) => this.permissions.can(PAINT_STEP_CONFIG[s].permission)),
  );
  protected readonly stepControl = this.fb.control<PaintStep | null>(null);
  protected readonly filters = this.fb.group({ projectId: '', paintSystemId: '' });
  protected readonly form = buildPaintRecordForm(this.fb);
  protected readonly errorMessage = signal<string | null>(null);

  private readonly value = toSignal(
    this.form.valueChanges.pipe(
      startWith(null),
      map(() => this.form.getRawValue()),
    ),
    { requireSync: true },
  );
  private readonly status = toSignal(this.form.statusChanges, { initialValue: this.form.status });

  protected readonly selectedItems = computed(() => {
    const ids = this.value().itemIds;
    return this.store.visibleItems().filter((i) => ids.includes(i.id));
  });

  protected readonly dewPoint = computed(() => {
    const { airTempC, relativeHumidity } = this.value();
    return airTempC !== null && relativeHumidity !== null
      ? this.text.dewPoint(dewPointC(airTempC, relativeHumidity).toFixed(1))
      : undefined;
  });

  protected readonly checks = computed(() => {
    const step = this.store.step();
    const system = this.store.chosenSystem();
    return step && system ? paintStepChecks(step, readingsFrom(this.value(), step), system) : [];
  });
  protected readonly failed = computed(() => failedChecks(this.checks()).length > 0);

  protected readonly rule = computed(() => {
    const day = this.value().doneOn;
    return day ? this.store.rule(this.selectedItems(), workDate(day, new Date())) : null;
  });

  protected readonly saveLabel = computed(() => {
    const step = this.store.step();
    const count = this.selectedItems().length;
    if (!step) return '';
    if (!count) return this.text.recordNext(PAINT_STEP_CONFIG[step].label);
    return this.failed()
      ? this.text.recordRejected(count)
      : this.text.recordAccepted(PAINT_STEP_CONFIG[step].label, count);
  });

  protected readonly canSave = computed(
    () => this.status() === 'VALID' && !!this.rule()?.allowed && !this.store.saving(),
  );

  constructor() {
    this.store.loadLookups();
    this.form.controls.inspector.setValue(inject(AuthService).user()?.fullName ?? '');

    effect(() => {
      const [step, project, system] = [this.step(), this.project(), this.system()];
      untracked(() => this.start(step, project, system));
    });

    this.stepControl.valueChanges.pipe(takeUntilDestroyed()).subscribe((step) => {
      if (step) {
        this.showStep(step);
        this.store.setStep(step);
      } else {
        // Clicking the chosen chip again would leave no step: keep the one chosen.
        this.stepControl.setValue(this.store.step(), { emitEvent: false });
      }
    });
    this.filters.controls.projectId.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((projectId) => {
        this.form.controls.itemIds.setValue([]);
        this.store.setProject(projectId);
      });
    this.filters.controls.paintSystemId.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((systemId) => {
        this.form.controls.itemIds.setValue([]);
        this.store.setSystem(systemId);
      });
  }

  canLeave(): boolean | Observable<boolean> {
    return !this.form.dirty || !this.value().itemIds.length ? true : this.confirm.confirmDiscard();
  }

  protected chooseSystem(systemId: string): void {
    this.filters.controls.paintSystemId.setValue(systemId);
  }

  protected submit(): void {
    const step = this.store.step();
    if (!step || !this.canSave()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.errorMessage.set(null);
    this.store
      .record({
        ...readingsFrom(v, step),
        itemIds: this.selectedItems().map((i) => i.id),
        step,
        doneOn: workDate(v.doneOn ?? new Date(), new Date()),
        inspector: v.inspector.trim(),
        remarks: v.remarks.trim() || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => resetBatch(this.form),
        error: (e: unknown) => this.errorMessage.set(toAppError(e).message),
      });
  }

  private start(step?: string, project?: string, system?: string): void {
    const allowed = this.allowedSteps();
    const wanted = allowed.find((s) => s === step) ?? allowed[0] ?? null;
    const filters = { projectId: project ?? '', paintSystemId: system ?? '' };
    this.filters.setValue(filters, { emitEvent: false });
    this.stepControl.setValue(wanted, { emitEvent: false });
    if (wanted) {
      this.showStep(wanted);
    }
    this.store.start(wanted, filters.projectId, filters.paintSystemId);
  }

  private showStep(step: PaintStep): void {
    showStepFields(this.form, step);
    this.form.controls.itemIds.setValue([]);
    this.errorMessage.set(null);
  }
}
