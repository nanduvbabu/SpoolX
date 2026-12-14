import { computed, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MESSAGES, SHIPMENT_STATUS_CONFIG } from '@core/constants';
import {
  AppError,
  CreateShipmentDto,
  ListQuery,
  Page,
  Project,
  ShipmentFilter,
  ShipmentRow,
  Spool,
} from '@core/models';
import { ProjectRepository } from '@core/repositories/project.repository';
import { ShipmentRepository } from '@core/repositories/shipment.repository';
import { NotificationService } from '@core/services/notification.service';
import { toAppError } from '@core/utils/error.utils';
import { ListStore } from '@core/utils/list-store';
import { canAdvanceShipment, nextShipmentStatus } from '@core/utils/rules/dispatch.rules';
import { finalize, forkJoin, map, Observable, tap } from 'rxjs';

export interface ShipmentListRow extends ShipmentRow {
  readonly projectCode: string;
}

@Injectable()
export class DispatchStore extends ListStore<ShipmentListRow, ShipmentFilter> {
  private readonly repository = inject(ShipmentRepository);
  private readonly projectRepository = inject(ProjectRepository);
  private readonly notifications = inject(NotificationService);

  private readonly projectsState = signal<readonly Project[]>([]);
  private readonly selectedState = signal<ShipmentRow | null>(null);
  private readonly spoolsState = signal<readonly Spool[]>([]);
  private readonly detailLoadingState = signal(false);
  private readonly detailErrorState = signal<AppError | null>(null);
  private readonly savingState = signal(false);

  readonly projects = this.projectsState.asReadonly();
  readonly selected = this.selectedState.asReadonly();
  readonly spools = this.spoolsState.asReadonly();
  readonly detailLoading = this.detailLoadingState.asReadonly();
  readonly detailError = this.detailErrorState.asReadonly();
  readonly saving = this.savingState.asReadonly();
  readonly selectedProject = computed(() =>
    this.projectsState().find((p) => p.id === this.selectedState()?.projectId),
  );
  readonly advanceRule = computed(() => {
    const s = this.selectedState();
    return s ? canAdvanceShipment(s.status) : { allowed: false };
  });
  readonly nextStatus = computed(() => {
    const s = this.selectedState();
    return s ? nextShipmentStatus(s.status) : undefined;
  });

  constructor() {
    super({ field: 'plannedDate', direction: 'desc' });
  }

  protected fetch(query: ListQuery<ShipmentFilter>): Observable<Page<ShipmentListRow>> {
    return forkJoin({
      page: this.repository.list(query),
      projects: this.projectRepository.listAll(),
    }).pipe(
      map(({ page, projects }) => {
        this.projectsState.set(projects);
        const codes = new Map(projects.map((p) => [p.id, p.code]));
        return {
          total: page.total,
          items: page.items.map((s) => ({ ...s, projectCode: codes.get(s.projectId) ?? '' })),
        };
      }),
    );
  }

  loadProjects(): void {
    if (!this.projectsState().length) {
      this.projectRepository
        .listAll()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((p) => this.projectsState.set(p));
    }
  }

  loadShipment(id: string): void {
    this.loadProjects();
    this.detailLoadingState.set(true);
    this.detailErrorState.set(null);
    forkJoin({ shipment: this.repository.getById(id), spools: this.repository.listSpools(id) })
      .pipe(
        finalize(() => this.detailLoadingState.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ shipment, spools }) => {
          this.selectedState.set(shipment);
          this.spoolsState.set(spools);
        },
        error: (e: unknown) => this.detailErrorState.set(toAppError(e)),
      });
  }

  packedSpools(projectId: string): Observable<readonly Spool[]> {
    return this.repository.packedSpools(projectId);
  }

  create(dto: CreateShipmentDto): Observable<ShipmentRow> {
    this.savingState.set(true);
    return this.repository.create(dto).pipe(
      tap({
        next: (s) => this.notifications.success(MESSAGES.dispatch.created(s.shipmentNo)),
        error: (e: unknown) => this.notifications.error(toAppError(e).message),
      }),
      finalize(() => this.savingState.set(false)),
    );
  }

  advance(): void {
    const shipment = this.selectedState();
    if (!shipment || !this.advanceRule().allowed) {
      return;
    }
    this.savingState.set(true);
    this.repository
      .advance(shipment.id)
      .pipe(
        finalize(() => this.savingState.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (s) => {
          this.notifications.success(
            MESSAGES.dispatch.advanced(s.shipmentNo, SHIPMENT_STATUS_CONFIG[s.status].label),
          );
          this.loadShipment(s.id);
        },
        error: (e: unknown) => this.notifications.error(toAppError(e).message),
      });
  }
}
