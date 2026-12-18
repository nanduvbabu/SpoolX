import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MESSAGES } from '@core/constants';
import { Permission } from '@core/enums';
import { PaintSystem } from '@core/models';
import { PermissionService } from '@core/services/permission.service';
import { DataGrid } from '@shared/components/data-grid/data-grid';
import { EmptyState } from '@shared/components/empty-state/empty-state';
import { ErrorState } from '@shared/components/error-state/error-state';
import { PageHeader } from '@shared/components/page-header/page-header';
import {
  PaintSystemDialog,
  PaintSystemDialogData,
} from '../components/paint-system-dialog/paint-system-dialog';
import { PaintSystemsStore } from '../paint-systems.store';
import { buildPaintSystemColumns } from './paint-system-list.columns';

const DIALOG_WIDTH = '640px';

@Component({
  selector: 'app-paint-system-list',
  imports: [MatButtonModule, MatIconModule, PageHeader, DataGrid, EmptyState, ErrorState],
  templateUrl: './paint-system-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaintSystemList {
  protected readonly store = inject(PaintSystemsStore);
  private readonly dialog = inject(MatDialog);
  private readonly permissions = inject(PermissionService);

  protected readonly text = MESSAGES.paint;
  protected readonly columns = buildPaintSystemColumns();
  protected readonly canManage = computed(() => this.permissions.can(Permission.PaintSystemManage));

  constructor() {
    this.store.load();
  }

  protected open(system?: PaintSystem): void {
    if (!this.canManage()) {
      return;
    }
    this.dialog.open<PaintSystemDialog, PaintSystemDialogData>(PaintSystemDialog, {
      data: { system, store: this.store },
      width: DIALOG_WIDTH,
      maxWidth: '95vw',
      autoFocus: 'first-tabbable',
    });
  }
}
