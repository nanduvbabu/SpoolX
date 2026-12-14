import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { Router } from '@angular/router';
import {
  APP_LINKS,
  MATERIAL_GRADE_LABELS,
  MESSAGES,
  TEXT_LIMITS,
  UAE_DESTINATIONS,
  VEHICLE_NO_REGEX,
} from '@core/constants';
import { CanLeavePage } from '@core/guards/unsaved-changes.guard';
import { Breadcrumb, Spool } from '@core/models';
import { toAppError } from '@core/utils/error.utils';
import { ConfirmService } from '@shared/components/confirm-dialog/confirm.service';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { PageHeader } from '@shared/components/page-header/page-header';
import { FieldErrorPipe } from '@shared/pipes/field-error.pipe';
import { Observable, of, switchMap, tap } from 'rxjs';
import { DispatchStore } from '../dispatch.store';

@Component({
  selector: 'app-shipment-form',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatListModule,
    MatProgressBarModule,
    MatSelectModule,
    PageHeader,
    EmptyState,
    FieldErrorPipe,
  ],
  templateUrl: './shipment-form.html',
  styleUrl: './shipment-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShipmentForm implements CanLeavePage {
  protected readonly store = inject(DispatchStore);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly text = MESSAGES.dispatch;
  protected readonly common = MESSAGES.common;
  protected readonly destinations = UAE_DESTINATIONS;
  protected readonly gradeLabels = MATERIAL_GRADE_LABELS;
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly loadingSpools = signal(false);
  protected readonly packed = signal<readonly Spool[]>([]);
  protected readonly breadcrumbs: readonly Breadcrumb[] = [
    { label: this.text.title, link: APP_LINKS.dispatch },
    { label: this.text.create },
  ];
  private saved = false;

  protected readonly form = this.fb.group({
    projectId: this.fb.control('', Validators.required),
    destination: this.fb.control('', Validators.required),
    vehicleNo: this.fb.control('', [Validators.required, Validators.pattern(VEHICLE_NO_REGEX)]),
    driverName: this.fb.control('', [
      Validators.required,
      Validators.maxLength(TEXT_LIMITS.shortText),
    ]),
    plannedDate: this.fb.control<Date | null>(new Date(), Validators.required),
    spoolIds: this.fb.control<string[]>([], Validators.required),
  });
  private readonly selectedIds = toSignal(this.form.controls.spoolIds.valueChanges, {
    initialValue: [] as string[],
  });
  protected readonly selectedWeight = computed(() => {
    const ids = new Set(this.selectedIds());
    return this.packed()
      .filter((s) => ids.has(s.id))
      .reduce((sum, s) => sum + s.weightKg, 0);
  });

  constructor() {
    this.store.loadProjects();
    this.form.controls.projectId.valueChanges
      .pipe(
        tap(() => {
          this.form.controls.spoolIds.setValue([]);
          this.loadingSpools.set(true);
        }),
        switchMap((id) => (id ? this.store.packedSpools(id) : of([]))),
        takeUntilDestroyed(),
      )
      .subscribe((spools) => {
        this.packed.set(spools);
        this.loadingSpools.set(false);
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
    const v = this.form.getRawValue();
    this.errorMessage.set(null);
    this.store
      .create({
        projectId: v.projectId,
        destination: v.destination,
        vehicleNo: v.vehicleNo.trim().toUpperCase(),
        driverName: v.driverName.trim(),
        plannedDate: (v.plannedDate ?? new Date()).toISOString(),
        spoolIds: v.spoolIds,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (s) => {
          this.saved = true;
          this.router.navigate(APP_LINKS.shipmentDetail(s.id));
        },
        error: (e: unknown) => this.errorMessage.set(toAppError(e).message),
      });
  }

  protected cancel(): void {
    this.router.navigate(APP_LINKS.dispatch);
  }
}
