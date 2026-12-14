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
import { APP_LINKS, MESSAGES, PROJECT_STATUS_CONFIG } from '@core/constants';
import { ProjectStatus } from '@core/enums';
import { CanLeavePage } from '@core/guards/unsaved-changes.guard';
import { Breadcrumb } from '@core/models';
import { toAppError } from '@core/utils/error.utils';
import { ConfirmService } from '@shared/components/confirm-dialog/confirm.service';
import { PageHeader } from '@shared/components/page-header/page-header';
import { FieldErrorPipe } from '@shared/pipes/field-error.pipe';
import { Observable } from 'rxjs';
import { ProjectsStore } from '../projects.store';
import { buildProjectForm, projectFormToDto, projectToFormValue } from './project.form';

@Component({
  selector: 'app-project-form',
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
  templateUrl: './project-form.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectForm implements CanLeavePage {
  readonly id = input<string>();

  protected readonly store = inject(ProjectsStore);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly form = buildProjectForm(inject(NonNullableFormBuilder));
  protected readonly text = MESSAGES.projects;
  protected readonly common = MESSAGES.common;
  protected readonly statuses = Object.values(ProjectStatus);
  protected readonly statusConfig = PROJECT_STATUS_CONFIG;
  protected readonly isEdit = computed(() => !!this.id());
  protected readonly loaded = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  private saved = false;

  protected readonly title = computed(() =>
    this.isEdit() ? this.text.editTitle(this.store.selected()?.code ?? '') : this.text.createTitle,
  );
  protected readonly breadcrumbs = computed<readonly Breadcrumb[]>(() => {
    const p = this.store.selected();
    const crumbs: Breadcrumb[] = [{ label: this.text.title, link: APP_LINKS.projects }];
    if (this.isEdit() && p) crumbs.push({ label: p.code, link: APP_LINKS.projectDetail(p.id) });
    crumbs.push({ label: this.isEdit() ? this.common.edit : this.text.create });
    return crumbs;
  });

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => (id ? this.store.loadProject(id) : this.loaded.set(true)));
    });
    effect(() => {
      const p = this.store.selected();
      const id = this.id();
      if (id && p?.id === id && !untracked(this.loaded)) {
        untracked(() => {
          this.form.reset(projectToFormValue(p));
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
    this.errorMessage.set(null);
    const dto = projectFormToDto(this.form.getRawValue());
    const id = this.id();
    (id ? this.store.update(id, dto) : this.store.create(dto))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (project) => {
          this.saved = true;
          this.router.navigate(APP_LINKS.projectDetail(project.id));
        },
        error: (e: unknown) => this.errorMessage.set(toAppError(e).message),
      });
  }

  protected cancel(): void {
    const id = this.id();
    this.router.navigate(id ? APP_LINKS.projectDetail(id) : APP_LINKS.projects);
  }
}
