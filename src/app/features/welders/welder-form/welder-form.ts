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
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { Router } from '@angular/router';
import {
  APP_LINKS,
  MATERIAL_GRADE_LABELS,
  MESSAGES,
  TEXT_LIMITS,
  WELD_PROCESS_LABELS,
  WELDER_CODE_REGEX,
} from '@core/constants';
import { MaterialGrade, WeldProcess } from '@core/enums';
import { CanLeavePage } from '@core/guards/unsaved-changes.guard';
import { Breadcrumb, CreateWelderDto } from '@core/models';
import { toAppError } from '@core/utils/error.utils';
import { ConfirmService } from '@shared/components/confirm-dialog/confirm.service';
import { PageHeader } from '@shared/components/page-header/page-header';
import { FieldErrorPipe } from '@shared/pipes/field-error.pipe';
import { Observable } from 'rxjs';
import { WeldersStore } from '../welders.store';

@Component({
  selector: 'app-welder-form',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSlideToggleModule,
    PageHeader,
    FieldErrorPipe,
  ],
  template: `
    <div class="page narrow">
      <app-page-header [title]="title()" [breadcrumbs]="breadcrumbs()" />
      @if (!loaded()) {
        <mat-progress-bar mode="indeterminate" />
      } @else {
        @if (errorMessage(); as message) {
          <div class="alert" role="alert">
            <mat-icon>error</mat-icon><span>{{ message }}</span>
          </div>
        }
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="page">
          <section class="card form-section">
            <header>
              <h2>{{ text.sections.identity }}</h2>
            </header>
            <div class="form-fields">
              <mat-form-field>
                <mat-label>Welder code</mat-label>
                <input matInput formControlName="code" placeholder="W-0512" />
                <mat-error>{{
                  form.controls.code.errors | fieldError: 'Welder code' : 'W-0512'
                }}</mat-error>
              </mat-form-field>
              <mat-form-field>
                <mat-label>Full name</mat-label>
                <input matInput formControlName="fullName" />
                <mat-error>{{ form.controls.fullName.errors | fieldError: 'Full name' }}</mat-error>
              </mat-form-field>
              <mat-form-field>
                <mat-label>Nationality</mat-label>
                <input matInput formControlName="nationality" />
                <mat-error>{{
                  form.controls.nationality.errors | fieldError: 'Nationality'
                }}</mat-error>
              </mat-form-field>
              <mat-slide-toggle formControlName="active" class="toggle">Active</mat-slide-toggle>
            </div>
          </section>
          <section class="card form-section">
            <header>
              <h2>{{ text.sections.qualification }}</h2>
              <p>
                Welders can only be used on materials they are qualified for, until the expiry date.
              </p>
            </header>
            <div class="form-fields">
              <mat-form-field>
                <mat-label>Processes</mat-label>
                <mat-select formControlName="processes" multiple>
                  @for (p of processes; track p) {
                    <mat-option [value]="p">{{ processLabels[p] }}</mat-option>
                  }
                </mat-select>
                <mat-error>{{
                  form.controls.processes.errors | fieldError: 'Processes'
                }}</mat-error>
              </mat-form-field>
              <mat-form-field>
                <mat-label>Qualified materials</mat-label>
                <mat-select formControlName="qualifiedGrades" multiple>
                  @for (g of grades; track g) {
                    <mat-option [value]="g">{{ gradeLabels[g] }}</mat-option>
                  }
                </mat-select>
                <mat-error>{{
                  form.controls.qualifiedGrades.errors | fieldError: 'Qualified materials'
                }}</mat-error>
              </mat-form-field>
              <mat-form-field>
                <mat-label>Certificate no.</mat-label>
                <input matInput formControlName="certificateNo" />
                <mat-error>{{
                  form.controls.certificateNo.errors | fieldError: 'Certificate no.'
                }}</mat-error>
              </mat-form-field>
              <mat-form-field>
                <mat-label>Qualified on</mat-label>
                <input matInput formControlName="qualifiedOn" [matDatepicker]="q" />
                <mat-datepicker-toggle matIconSuffix [for]="q" />
                <mat-datepicker #q />
                <mat-error>{{
                  form.controls.qualifiedOn.errors | fieldError: 'Qualified on'
                }}</mat-error>
              </mat-form-field>
              <mat-form-field>
                <mat-label>Expires on</mat-label>
                <input matInput formControlName="expiresOn" [matDatepicker]="e" />
                <mat-datepicker-toggle matIconSuffix [for]="e" />
                <mat-datepicker #e />
                <mat-error>{{
                  form.controls.expiresOn.errors | fieldError: 'Expires on'
                }}</mat-error>
              </mat-form-field>
            </div>
          </section>
          <div class="form-actions">
            <button mat-button type="button" (click)="cancel()">{{ common.cancel }}</button>
            <button mat-flat-button type="submit" [disabled]="store.saving()">
              <mat-icon>save</mat-icon>{{ isEdit() ? common.save : text.create }}
            </button>
          </div>
        </form>
      }
    </div>
  `,
  styles: `
    .toggle {
      align-self: center;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WelderForm implements CanLeavePage {
  readonly id = input<string>();

  protected readonly store = inject(WeldersStore);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly text = MESSAGES.welders;
  protected readonly common = MESSAGES.common;
  protected readonly processes = Object.values(WeldProcess);
  protected readonly processLabels = WELD_PROCESS_LABELS;
  protected readonly grades = Object.values(MaterialGrade);
  protected readonly gradeLabels = MATERIAL_GRADE_LABELS;
  protected readonly isEdit = computed(() => !!this.id());
  protected readonly loaded = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  private saved = false;

  protected readonly form = this.fb.group({
    code: this.fb.control('', [Validators.required, Validators.pattern(WELDER_CODE_REGEX)]),
    fullName: this.fb.control('', [
      Validators.required,
      Validators.maxLength(TEXT_LIMITS.shortText),
    ]),
    nationality: this.fb.control('', [
      Validators.required,
      Validators.maxLength(TEXT_LIMITS.shortText),
    ]),
    active: this.fb.control(true),
    processes: this.fb.control<WeldProcess[]>([], Validators.required),
    qualifiedGrades: this.fb.control<MaterialGrade[]>([], Validators.required),
    certificateNo: this.fb.control('', [Validators.required, Validators.maxLength(30)]),
    qualifiedOn: this.fb.control<Date | null>(null, Validators.required),
    expiresOn: this.fb.control<Date | null>(null, Validators.required),
  });

  protected readonly title = computed(() =>
    this.isEdit() ? this.text.editTitle(this.store.selected()?.code ?? '') : this.text.createTitle,
  );
  protected readonly breadcrumbs = computed<readonly Breadcrumb[]>(() => [
    { label: this.text.title, link: APP_LINKS.welders },
    { label: this.isEdit() ? this.common.edit : this.text.create },
  ]);

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => (id ? this.store.loadWelder(id) : this.loaded.set(true)));
    });
    effect(() => {
      const w = this.store.selected();
      const id = this.id();
      if (id && w?.id === id && !untracked(this.loaded)) {
        untracked(() => {
          this.form.reset({
            code: w.code,
            fullName: w.fullName,
            nationality: w.nationality,
            active: w.active,
            processes: [...w.processes],
            qualifiedGrades: [...w.qualifiedGrades],
            certificateNo: w.certificateNo,
            qualifiedOn: new Date(w.qualifiedOn),
            expiresOn: new Date(w.expiresOn),
          });
          this.loaded.set(true);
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
    const v = this.form.getRawValue();
    const dto: CreateWelderDto = {
      ...v,
      code: v.code.trim().toUpperCase(),
      fullName: v.fullName.trim(),
      nationality: v.nationality.trim(),
      certificateNo: v.certificateNo.trim(),
      qualifiedOn: (v.qualifiedOn ?? new Date()).toISOString(),
      expiresOn: (v.expiresOn ?? new Date()).toISOString(),
    };
    const id = this.id();
    (id ? this.store.update(id, dto) : this.store.create(dto))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (w) => {
          this.saved = true;
          this.router.navigate(APP_LINKS.welderDetail(w.id));
        },
        error: (e: unknown) => this.errorMessage.set(toAppError(e).message),
      });
  }

  protected cancel(): void {
    const id = this.id();
    this.router.navigate(id ? APP_LINKS.welderDetail(id) : APP_LINKS.welders);
  }
}
