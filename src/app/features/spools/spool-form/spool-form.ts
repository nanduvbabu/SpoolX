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
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { Router } from '@angular/router';
import {
  APP_LINKS,
  FABRICATION_BAYS,
  MATERIAL_GRADE_LABELS,
  MESSAGES,
  NDT_PERCENT_OPTIONS,
  PIPE_SCHEDULES,
  SPOOL_LIMITS,
} from '@core/constants';
import { MaterialGrade } from '@core/enums';
import { CanLeavePage } from '@core/guards/unsaved-changes.guard';
import { Breadcrumb } from '@core/models';
import { toAppError } from '@core/utils/error.utils';
import { ConfirmService } from '@shared/components/confirm-dialog/confirm.service';
import { PageHeader } from '@shared/components/page-header/page-header';
import { FieldErrorPipe } from '@shared/pipes/field-error.pipe';
import { Observable } from 'rxjs';
import { SpoolsStore } from '../spools.store';
import { buildSpoolForm, formValueToDto, spoolToFormValue } from './spool.form';

@Component({
  selector: 'app-spool-form',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    PageHeader,
    FieldErrorPipe,
  ],
  templateUrl: './spool-form.html',
  styleUrl: './spool-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpoolForm implements CanLeavePage {
  /** Route parameter; absent when creating. */
  readonly id = input<string>();

  protected readonly store = inject(SpoolsStore);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly form = buildSpoolForm(inject(NonNullableFormBuilder));
  protected readonly text = MESSAGES.spools;
  protected readonly common = MESSAGES.common;
  protected readonly limits = SPOOL_LIMITS;
  protected readonly materials = Object.values(MaterialGrade);
  protected readonly materialLabels = MATERIAL_GRADE_LABELS;
  protected readonly schedules = PIPE_SCHEDULES;
  protected readonly bays = FABRICATION_BAYS;
  protected readonly ndtOptions = NDT_PERCENT_OPTIONS;
  protected readonly minDate = new Date();

  protected readonly isEdit = computed(() => !!this.id());
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly loaded = signal(false);
  private saved = false;

  protected readonly editable = computed(
    () => !this.isEdit() || !!this.store.selectedRules()?.edit.allowed,
  );
  protected readonly lockedReason = computed(() =>
    this.isEdit() && this.loaded() ? this.store.selectedRules()?.edit.reason : undefined,
  );

  protected readonly title = computed(() => {
    const spool = this.store.selected();
    return this.isEdit() ? this.text.editTitle(spool?.spoolNo ?? '') : this.text.createTitle;
  });

  protected readonly breadcrumbs = computed<readonly Breadcrumb[]>(() => {
    const spool = this.store.selected();
    const crumbs: Breadcrumb[] = [{ label: this.text.title, link: APP_LINKS.spools }];
    if (this.isEdit() && spool) {
      crumbs.push({ label: spool.spoolNo, link: APP_LINKS.spoolDetail(spool.id) });
    }
    crumbs.push({ label: this.isEdit() ? this.common.edit : this.text.create });
    return crumbs;
  });

  constructor() {
    this.store.loadProjects();

    effect(() => {
      const id = this.id();
      untracked(() => {
        if (id) {
          this.store.loadSpool(id);
        } else {
          this.loaded.set(true);
        }
      });
    });

    // Fill the form once the spool being edited has loaded.
    effect(() => {
      const spool = this.store.selected();
      const id = this.id();
      if (id && spool?.id === id && !untracked(this.loaded)) {
        untracked(() => {
          this.form.reset(spoolToFormValue(spool));
          this.loaded.set(true);
          if (!this.editable()) {
            this.form.disable();
          }
        });
      }
    });
  }

  canLeave(): boolean | Observable<boolean> {
    return this.saved || !this.form.dirty ? true : this.confirm.confirmDiscard();
  }

  protected submit(): void {
    if (this.form.invalid || this.store.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    this.errorMessage.set(null);
    const dto = formValueToDto(this.form.getRawValue());
    const id = this.id();
    const request = id ? this.store.update(id, dto) : this.store.create(dto);
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (spool) => {
        this.saved = true;
        this.router.navigate(APP_LINKS.spoolDetail(spool.id));
      },
      error: (error: unknown) => this.errorMessage.set(toAppError(error).message),
    });
  }

  protected cancel(): void {
    const id = this.id();
    this.router.navigate(id ? APP_LINKS.spoolDetail(id) : APP_LINKS.spools);
  }
}
