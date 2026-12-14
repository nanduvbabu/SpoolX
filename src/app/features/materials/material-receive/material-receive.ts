import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router } from '@angular/router';
import {
  APP_LINKS,
  HEAT_NO_REGEX,
  MATERIAL_FORM_LABELS,
  MATERIAL_GRADE_LABELS,
  MATERIAL_LOCATIONS,
  MATERIAL_UNIT_LABELS,
  MESSAGES,
  PIPE_SCHEDULES,
  SUPPLIERS,
  TEXT_LIMITS,
} from '@core/constants';
import { MaterialForm, MaterialGrade, MaterialUnit } from '@core/enums';
import { CanLeavePage } from '@core/guards/unsaved-changes.guard';
import { Breadcrumb } from '@core/models';
import { toAppError } from '@core/utils/error.utils';
import { ConfirmService } from '@shared/components/confirm-dialog/confirm.service';
import { PageHeader } from '@shared/components/page-header/page-header';
import { FieldErrorPipe } from '@shared/pipes/field-error.pipe';
import { Observable } from 'rxjs';
import { MaterialsStore } from '../materials.store';

@Component({
  selector: 'app-material-receive',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    PageHeader,
    FieldErrorPipe,
  ],
  templateUrl: './material-receive.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaterialReceive implements CanLeavePage {
  protected readonly store = inject(MaterialsStore);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly text = MESSAGES.materials;
  protected readonly common = MESSAGES.common;
  protected readonly grades = Object.values(MaterialGrade);
  protected readonly gradeLabels = MATERIAL_GRADE_LABELS;
  protected readonly forms = Object.values(MaterialForm);
  protected readonly formLabels = MATERIAL_FORM_LABELS;
  protected readonly units = Object.values(MaterialUnit);
  protected readonly unitLabels = MATERIAL_UNIT_LABELS;
  protected readonly schedules = PIPE_SCHEDULES;
  protected readonly suppliers = SUPPLIERS;
  protected readonly locations = MATERIAL_LOCATIONS;
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly breadcrumbs: readonly Breadcrumb[] = [
    { label: this.text.title, link: APP_LINKS.materials },
    { label: this.text.receive },
  ];
  private saved = false;

  protected readonly form = this.fb.group({
    heatNo: this.fb.control('', [Validators.required, Validators.pattern(HEAT_NO_REGEX)]),
    projectId: this.fb.control('', Validators.required),
    grade: this.fb.control<MaterialGrade | null>(null, Validators.required),
    form: this.fb.control(MaterialForm.Pipe, Validators.required),
    sizeInch: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(0.5),
      Validators.max(48),
    ]),
    schedule: this.fb.control('', Validators.required),
    quantity: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    unit: this.fb.control(MaterialUnit.Metre, Validators.required),
    supplier: this.fb.control('', Validators.required),
    poNumber: this.fb.control('', [Validators.required, Validators.maxLength(30)]),
    mtcNo: this.fb.control('', Validators.maxLength(30)),
    location: this.fb.control('', Validators.required),
    remarks: this.fb.control('', Validators.maxLength(TEXT_LIMITS.longText)),
  });

  constructor() {
    this.store.loadProjects();
  }

  canLeave(): boolean | Observable<boolean> {
    return this.saved || !this.form.dirty ? true : this.confirm.confirmDiscard();
  }

  protected submit(): void {
    if (this.form.invalid || this.store.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.errorMessage.set(null);
    this.store
      .receive({
        heatNo: v.heatNo.trim().toUpperCase(),
        projectId: v.projectId,
        grade: v.grade ?? MaterialGrade.A106GrB,
        form: v.form,
        sizeInch: v.sizeInch ?? 0,
        schedule: v.schedule,
        quantity: v.quantity ?? 0,
        unit: v.unit,
        supplier: v.supplier,
        poNumber: v.poNumber.trim(),
        mtcNo: v.mtcNo.trim() || undefined,
        location: v.location,
        remarks: v.remarks.trim() || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (heat) => {
          this.saved = true;
          this.router.navigate(APP_LINKS.materialDetail(heat.id));
        },
        error: (e: unknown) => this.errorMessage.set(toAppError(e).message),
      });
  }

  protected cancel(): void {
    this.router.navigate(APP_LINKS.materials);
  }
}
