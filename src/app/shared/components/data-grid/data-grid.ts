import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AgGridAngular } from 'ag-grid-angular';
import {
  AllCommunityModule,
  ColDef,
  ColumnState,
  GetRowIdFunc,
  GridApi,
  GridOptions,
  GridReadyEvent,
  ModuleRegistry,
  RowClickedEvent,
} from 'ag-grid-community';
import {
  GRID_DEFAULT_PAGE_SIZE,
  GRID_MIN_COLUMN_WIDTH,
  GRID_TOOLTIP_DELAY_MS,
  GRID_PAGE_SIZE_OPTIONS,
  MESSAGES,
  STORAGE_KEYS,
} from '@core/constants';
import { ListSort } from '@core/models';
import { APP_GRID_THEME } from './grid-theme';

// Registered when the first grid loads. Grids only live in lazy feature chunks.
ModuleRegistry.registerModules([AllCommunityModule]);

export interface GridPageChange {
  readonly pageIndex: number;
  readonly pageSize: number;
}

interface ColumnToggle {
  readonly colId: string;
  readonly header: string;
  readonly visible: boolean;
}

/**
 * The only way features render tables. Paging and sorting are external (server-side semantics):
 * the grid shows one page of rows and emits page and sort changes.
 */
@Component({
  selector: 'app-data-grid',
  imports: [
    AgGridAngular,
    MatButtonModule,
    MatCheckboxModule,
    MatIconModule,
    MatMenuModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatTooltipModule,
  ],
  templateUrl: './data-grid.html',
  styleUrl: './data-grid.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'app-data-grid' },
})
export class DataGrid<T extends object> {
  readonly columnDefs = input.required<ColDef<T>[]>();
  readonly rows = input.required<readonly T[]>();
  readonly total = input(0);
  readonly loading = input(false);
  readonly paginated = input(true);
  readonly pageIndex = input(0);
  readonly pageSize = input(GRID_DEFAULT_PAGE_SIZE);
  /** Unique key that stores column layout in local storage. */
  readonly stateKey = input<string>();
  readonly csvFileName = input('export');
  readonly rowIdField = input<keyof T & string>();
  /** Fixed height in px; otherwise the grid sizes to its rows. */
  readonly height = input<number>();

  readonly rowClicked = output<T>();
  readonly pageChanged = output<GridPageChange>();
  readonly sortChanged = output<ListSort | undefined>();

  protected readonly theme = APP_GRID_THEME;
  protected readonly pageSizeOptions = [...GRID_PAGE_SIZE_OPTIONS];
  protected readonly text = MESSAGES.common;
  protected readonly columns = signal<readonly ColumnToggle[]>([]);
  protected readonly isEmpty = computed(() => !this.loading() && this.rows().length === 0);
  protected readonly mutableRows = computed(() => [...this.rows()]);

  /**
   * Each column's width becomes its minimum and its share of any spare width, so
   * columns fill wide screens and the grid scrolls sideways on narrow ones
   * instead of truncating. Pinned columns keep their fixed width.
   */
  protected readonly sizedColumnDefs = computed<ColDef<T>[]>(() =>
    this.columnDefs().map((def) => {
      if (def.pinned || def.flex !== undefined) {
        return def;
      }
      const { width, ...rest } = def;
      const minWidth = Math.max(width ?? 0, def.minWidth ?? 0, GRID_MIN_COLUMN_WIDTH);
      return { ...rest, minWidth, flex: minWidth };
    }),
  );

  protected readonly defaultColDef: ColDef<T> = {
    sortable: true,
    resizable: true,
    suppressMovable: false,
    minWidth: 90,
    // Sorting happens in the data source, never inside the grid.
    comparator: () => 0,
  };

  protected readonly gridOptions: GridOptions<T> = {
    animateRows: false,
    suppressCellFocus: true,
    domLayout: 'autoHeight',
    tooltipShowDelay: GRID_TOOLTIP_DELAY_MS,
  };

  protected readonly getRowId = computed<GetRowIdFunc<T> | undefined>(() => {
    const field = this.rowIdField();
    return field ? (params) => String(params.data[field]) : undefined;
  });

  private api?: GridApi<T>;

  protected onGridReady(event: GridReadyEvent<T>): void {
    this.api = event.api;
    if (this.height()) {
      event.api.setGridOption('domLayout', 'normal');
    }
    this.restoreColumnState();
    this.refreshColumnToggles();
  }

  protected onRowClicked(event: RowClickedEvent<T>): void {
    if (event.data) {
      this.rowClicked.emit(event.data);
    }
  }

  protected onSortChanged(): void {
    const sorted = this.api?.getColumnState().find((c) => c.sort);
    this.sortChanged.emit(
      sorted?.sort ? { field: sorted.colId, direction: sorted.sort } : undefined,
    );
    this.saveColumnState();
  }

  protected onPage(event: PageEvent): void {
    this.pageChanged.emit({ pageIndex: event.pageIndex, pageSize: event.pageSize });
  }

  protected toggleColumn(colId: string, visible: boolean): void {
    this.api?.setColumnsVisible([colId], visible);
    this.refreshColumnToggles();
    this.saveColumnState();
  }

  protected onColumnLayoutChanged(): void {
    this.saveColumnState();
  }

  exportCsv(): void {
    this.api?.exportDataAsCsv({ fileName: `${this.csvFileName()}.csv` });
  }

  private refreshColumnToggles(): void {
    const api = this.api;
    if (!api) {
      return;
    }
    this.columns.set(
      (api.getColumns() ?? [])
        .filter((col) => col.getColDef().headerName)
        .map((col) => ({
          colId: col.getColId(),
          header: col.getColDef().headerName ?? col.getColId(),
          visible: col.isVisible(),
        })),
    );
  }

  private storageKey(): string | undefined {
    const key = this.stateKey();
    return key ? `${STORAGE_KEYS.gridState}.${key}` : undefined;
  }

  private saveColumnState(): void {
    const key = this.storageKey();
    if (key && this.api) {
      const state = this.api
        .getColumnState()
        .map(({ colId, hide, width, flex }) => ({ colId, hide, width, flex }));
      localStorage.setItem(key, JSON.stringify(state));
    }
  }

  private restoreColumnState(): void {
    const key = this.storageKey();
    const raw = key ? localStorage.getItem(key) : null;
    if (!raw || !this.api) {
      return;
    }
    try {
      this.api.applyColumnState({ state: JSON.parse(raw) as ColumnState[], applyOrder: true });
    } catch {
      localStorage.removeItem(key ?? '');
    }
  }
}
