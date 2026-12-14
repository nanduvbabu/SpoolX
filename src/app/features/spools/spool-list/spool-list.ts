import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  DestroyRef,
  input,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { APP_LINKS, MESSAGES, SEARCH_DEBOUNCE_MS, SPOOL_STATUS_CONFIG } from '@core/constants';
import { Permission, SpoolStatus } from '@core/enums';
import { ListSort } from '@core/models';
import { PermissionService } from '@core/services/permission.service';
import { DataGrid, GridPageChange } from '@shared/components/data-grid/data-grid';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { ErrorState } from '@shared/components/error-state/error-state';
import { IMPORT_DIALOG_CONFIG, ImportDialog } from '@shared/components/import-dialog/import-dialog';
import { PageHeader } from '@shared/components/page-header/page-header';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { SpoolRow, SpoolsStore } from '../spools.store';
import { buildSpoolColumns } from './spool-list.columns';

@Component({
  selector: 'app-spool-list',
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
  templateUrl: './spool-list.html',
  styleUrl: './spool-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpoolList {
  /** Global search from the toolbar, bound from the `q` query parameter. */
  readonly q = input<string>();

  protected readonly store = inject(SpoolsStore);
  private readonly router = inject(Router);
  private readonly permissions = inject(PermissionService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly text = MESSAGES.spools;
  protected readonly links = APP_LINKS;
  protected readonly columns = buildSpoolColumns();
  protected readonly statuses = Object.values(SpoolStatus);
  protected readonly statusConfig = SPOOL_STATUS_CONFIG;
  protected readonly canCreate = computed(() => this.permissions.can(Permission.SpoolCreate));
  protected readonly importText = MESSAGES.import;
  protected readonly openingImport = signal(false);

  protected readonly filters = this.fb.group({
    search: this.fb.control(this.store.query().search ?? ''),
    status: this.fb.control<SpoolStatus | ''>(this.store.query().filters?.status ?? ''),
    projectId: this.fb.control(this.store.query().filters?.projectId ?? ''),
  });

  constructor() {
    this.store.loadProjects();

    effect(() => {
      const q = this.q();
      untracked(() => {
        if (q !== undefined) {
          this.filters.controls.search.setValue(q, { emitEvent: false });
          this.store.setSearch(q, { load: false });
        }
        this.store.load();
      });
    });

    this.filters.controls.search.valueChanges
      .pipe(debounceTime(SEARCH_DEBOUNCE_MS), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((search) => this.store.setSearch(search.trim()));

    this.filters.controls.status.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((status) => this.store.setFilters({ status: status || undefined }));

    this.filters.controls.projectId.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((projectId) => this.store.setFilters({ projectId: projectId || undefined }));
  }

  protected openSpool(row: SpoolRow): void {
    this.router.navigate(APP_LINKS.spoolDetail(row.id));
  }

  protected onPage(change: GridPageChange): void {
    this.store.setPage(change.pageIndex, change.pageSize);
  }

  protected onSort(sort: ListSort | undefined): void {
    this.store.setSort(sort);
  }

  protected clearFilters(): void {
    this.filters.setValue({ search: '', status: '', projectId: '' });
  }

  protected openImport(): void {
    this.openingImport.set(true);
    this.store
      .spoolImport()
      .pipe(
        finalize(() => this.openingImport.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((data) => this.dialog.open(ImportDialog, { ...IMPORT_DIALOG_CONFIG, data }));
  }
}
