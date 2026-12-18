import { DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, Observable, Subscription } from 'rxjs';
import { GRID_DEFAULT_PAGE_SIZE } from '../constants/grid.constants';
import { AppError, ListQuery, ListSort, Page } from '../models/common.model';
import { toAppError } from './error.utils';

/**
 * Paged list state shared by feature stores: query, page, loading and error signals.
 * Subclasses provide `fetch`; the grid drives paging, sorting, search and filters.
 */
export abstract class ListStore<T, F> {
  protected readonly destroyRef = inject(DestroyRef);
  private readonly queryState: ReturnType<typeof signal<ListQuery<F>>>;
  private readonly pageState = signal<Page<T>>({ items: [], total: 0 });
  private readonly loadingState = signal(false);
  private readonly errorState = signal<AppError | null>(null);
  private subscription?: Subscription;

  readonly listQuery;
  readonly items;
  readonly total;
  readonly listLoading = this.loadingState.asReadonly();
  readonly listError = this.errorState.asReadonly();

  protected constructor(defaultSort?: ListSort) {
    this.queryState = signal<ListQuery<F>>({
      page: 0,
      pageSize: GRID_DEFAULT_PAGE_SIZE,
      sort: defaultSort,
    });
    this.listQuery = this.queryState.asReadonly();
    this.items = () => this.pageState().items;
    this.total = () => this.pageState().total;
  }

  protected abstract fetch(query: ListQuery<F>): Observable<Page<T>>;

  load(): void {
    this.subscription?.unsubscribe();
    this.loadingState.set(true);
    this.errorState.set(null);
    this.subscription = this.fetch(this.queryState())
      .pipe(
        finalize(() => this.loadingState.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (page) => this.pageState.set(page),
        error: (error: unknown) => this.errorState.set(toAppError(error)),
      });
  }

  setSearch(search: string): void {
    if ((this.queryState().search ?? '') !== search) {
      this.patch({ search, page: 0 });
    }
  }

  setFilters(filters: Partial<F>): void {
    this.patch({ filters: { ...this.queryState().filters, ...filters }, page: 0 });
  }

  /** Sets search and filters in one load, for example from the page's query parameters. */
  setSearchAndFilters(search: string, filters: Partial<F>): void {
    this.patch({ search, filters: { ...this.queryState().filters, ...filters }, page: 0 });
  }

  setPage(page: number, pageSize: number): void {
    this.patch({ page, pageSize });
  }

  setSort(sort: ListSort | undefined): void {
    this.patch({ sort, page: 0 });
  }

  private patch(change: Partial<ListQuery<F>>): void {
    this.queryState.update((query) => ({ ...query, ...change }));
    this.load();
  }
}
