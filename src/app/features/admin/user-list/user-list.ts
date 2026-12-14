import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ColDef } from 'ag-grid-community';
import { ACTIVE_STATUS_CONFIG, MESSAGES, ROLE_LABELS, SEARCH_DEBOUNCE_MS } from '@core/constants';
import { Permission, UserRole } from '@core/enums';
import { PermissionService } from '@core/services/permission.service';
import { UserAccount } from '@core/models';
import {
  dateColumn,
  keyColumn,
  labelColumn,
  statusColumn,
  textColumn,
} from '@shared/components/data-grid/columns';
import { DataGrid } from '@shared/components/data-grid/data-grid';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { ErrorState } from '@shared/components/error-state/error-state';
import { PageHeader } from '@shared/components/page-header/page-header';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { UsersStore } from '../admin.stores';
import { AdminTabs } from '../components/admin-tabs/admin-tabs';
import { UserDialog, UserDialogData } from '../components/user-dialog/user-dialog';

@Component({
  selector: 'app-user-list',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    PageHeader,
    DataGrid,
    EmptyState,
    ErrorState,
    AdminTabs,
  ],
  template: `
    <div class="page">
      <app-page-header [title]="text.title" [subtitle]="text.subtitle" />
      <app-admin-tabs />
      @if (store.listError(); as error) {
        <div class="card"><app-error-state [message]="error.message" (retry)="store.load()" /></div>
      } @else {
        <app-data-grid
          stateKey="users"
          csvFileName="users"
          rowIdField="id"
          [columnDefs]="columns"
          [rows]="store.items()"
          [total]="store.total()"
          [loading]="store.listLoading()"
          [pageIndex]="store.listQuery().page"
          [pageSize]="store.listQuery().pageSize"
          (rowClicked)="open($event)"
          (pageChanged)="store.setPage($event.pageIndex, $event.pageSize)"
          (sortChanged)="store.setSort($event)"
        >
          <div gridToolbar class="grid-filters" [formGroup]="filters">
            <mat-form-field class="grow" subscriptSizing="dynamic">
              <mat-icon matPrefix>search</mat-icon>
              <mat-label>{{ text.searchPlaceholder }}</mat-label>
              <input matInput type="search" formControlName="search" autocomplete="off" />
            </mat-form-field>
            <mat-form-field subscriptSizing="dynamic">
              <mat-label>Role</mat-label>
              <mat-select formControlName="role">
                <mat-option value="">{{ text.allRoles }}</mat-option>
                @for (r of roles; track r) {
                  <mat-option [value]="r">{{ roleLabels[r] }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
          </div>
          <app-empty-state gridEmpty icon="group_off" [title]="text.emptyTitle" />
        </app-data-grid>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserList {
  protected readonly store = inject(UsersStore);
  private readonly dialog = inject(MatDialog);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly permissions = inject(PermissionService);
  protected readonly canManage = computed(() => this.permissions.can(Permission.UserManage));

  protected readonly text = MESSAGES.admin;
  protected readonly roles = Object.values(UserRole);
  protected readonly roleLabels = ROLE_LABELS;
  protected readonly filters = this.fb.group({
    search: this.fb.control(this.store.listQuery().search ?? ''),
    role: this.fb.control<UserRole | ''>(this.store.listQuery().filters?.role ?? ''),
  });
  protected readonly columns: ColDef<UserAccount>[] = [
    keyColumn<UserAccount>('fullName', 'Name', { width: 200 }),
    textColumn<UserAccount>('email', 'Email', { width: 240 }),
    labelColumn<UserAccount>('role', 'Role', ROLE_LABELS, { width: 190 }),
    textColumn<UserAccount>('jobTitle', 'Job title', { width: 200 }),
    statusColumn<UserAccount>('active', 'Status', ACTIVE_STATUS_CONFIG, { width: 130 }),
    dateColumn<UserAccount>('lastSignInAt', 'Last sign-in', 'relative', { width: 150 }),
  ];

  constructor() {
    this.store.load();
    this.filters.controls.search.valueChanges
      .pipe(debounceTime(SEARCH_DEBOUNCE_MS), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((v) => this.store.setSearch(v.trim()));
    this.filters.controls.role.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((role) => this.store.setFilters({ role: role || undefined }));
  }

  protected open(user: UserAccount): void {
    if (!this.canManage()) {
      return;
    }
    this.dialog.open<UserDialog, UserDialogData>(UserDialog, {
      data: { user, store: this.store },
      width: '440px',
    });
  }
}
