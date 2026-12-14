import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { APP_LINKS, MESSAGES, PROJECT_STATUS_CONFIG, SEARCH_DEBOUNCE_MS } from '@core/constants';
import { Permission, ProjectStatus } from '@core/enums';
import { PermissionService } from '@core/services/permission.service';
import { DataGrid } from '@shared/components/data-grid/data-grid';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { ErrorState } from '@shared/components/error-state/error-state';
import { PageHeader } from '@shared/components/page-header/page-header';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { ProjectRow, ProjectsStore } from '../projects.store';
import { buildProjectColumns } from './project-list.columns';

@Component({
  selector: 'app-project-list',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    PageHeader,
    DataGrid,
    EmptyState,
    ErrorState,
  ],
  templateUrl: './project-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectList {
  protected readonly store = inject(ProjectsStore);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly permissions = inject(PermissionService);

  protected readonly text = MESSAGES.projects;
  protected readonly links = APP_LINKS;
  protected readonly columns = buildProjectColumns();
  protected readonly statuses = Object.values(ProjectStatus);
  protected readonly statusConfig = PROJECT_STATUS_CONFIG;
  protected readonly canCreate = computed(() => this.permissions.can(Permission.ProjectManage));
  protected readonly filters = this.fb.group({
    search: this.fb.control(this.store.listQuery().search ?? ''),
    status: this.fb.control<ProjectStatus | ''>(this.store.listQuery().filters?.status ?? ''),
  });

  constructor() {
    this.store.load();
    this.filters.controls.search.valueChanges
      .pipe(debounceTime(SEARCH_DEBOUNCE_MS), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((v) => this.store.setSearch(v.trim()));
    this.filters.controls.status.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((status) => this.store.setFilters({ status: status || undefined }));
  }

  protected open(row: ProjectRow): void {
    this.router.navigate(APP_LINKS.projectDetail(row.id));
  }

  protected clear(): void {
    this.filters.setValue({ search: '', status: '' });
  }
}
