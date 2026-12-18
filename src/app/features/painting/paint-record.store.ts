import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MESSAGES, PAINT_STEP_CONFIG } from '@core/constants';
import { PaintResult, PaintStep } from '@core/enums';
import {
  AppError,
  PaintItemRow,
  PaintStepOutcome,
  PaintSystem,
  Project,
  RecordPaintStepDto,
  RuleResult,
} from '@core/models';
import { PaintItemRepository } from '@core/repositories/paint-item.repository';
import { PaintSystemRepository } from '@core/repositories/paint-system.repository';
import { ProjectRepository } from '@core/repositories/project.repository';
import { NotificationService } from '@core/services/notification.service';
import { toAppError } from '@core/utils/error.utils';
import { canRecordPaintStep, coatFor, paintStepNeedsSystem } from '@core/utils/rules/paint.rules';
import { finalize, forkJoin, Observable, Subscription, tap } from 'rxjs';

/** Every paint system with how many items wait for the step, busiest first. */
function systemOptions(waiting: readonly PaintItemRow[], systems: readonly PaintSystem[]) {
  return systems
    .map((system) => ({
      id: system.id,
      label: MESSAGES.paint.systemWaiting(
        system.code,
        system.name,
        waiting.filter((i) => i.paintSystemId === system.id).length,
      ),
      count: waiting.filter((i) => i.paintSystemId === system.id).length,
    }))
    .sort((a, b) => b.count - a.count);
}

/** Recording a step for a batch of items: which items wait for it, and saving the readings. */
@Injectable()
export class PaintRecordStore {
  private readonly repository = inject(PaintItemRepository);
  private readonly systemRepository = inject(PaintSystemRepository);
  private readonly projectRepository = inject(ProjectRepository);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly projectsState = signal<readonly Project[]>([]);
  private readonly systemsState = signal<readonly PaintSystem[]>([]);
  private readonly waitingState = signal<readonly PaintItemRow[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<AppError | null>(null);
  private readonly savingState = signal(false);
  private readonly stepState = signal<PaintStep | null>(null);
  private readonly projectIdState = signal('');
  private readonly systemIdState = signal('');
  private waitingSubscription?: Subscription;

  readonly projects = this.projectsState.asReadonly();
  readonly systems = this.systemsState.asReadonly();
  readonly waiting = this.waitingState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly saving = this.savingState.asReadonly();
  readonly step = this.stepState.asReadonly();
  readonly systemId = this.systemIdState.asReadonly();

  /** Blasting and coats are recorded for one paint system at a time: a batch shares one spec. */
  readonly needsSystem = computed(() => {
    const step = this.stepState();
    return !!step && paintStepNeedsSystem(step);
  });
  readonly systemOptions = computed(() => systemOptions(this.waitingState(), this.systemsState()));
  readonly chosenSystem = computed(() =>
    this.systemsState().find((s) => s.id === this.systemIdState()),
  );
  readonly visibleItems = computed(() => {
    const systemId = this.systemIdState();
    if (this.needsSystem() && !systemId) {
      return [];
    }
    const waiting = this.waitingState();
    return systemId ? waiting.filter((i) => i.paintSystemId === systemId) : waiting;
  });
  readonly coat = computed(() => {
    const system = this.chosenSystem();
    const step = this.stepState();
    return system && step ? coatFor(system, step) : undefined;
  });

  loadLookups(): void {
    forkJoin({
      projects: this.projectRepository.listAll(),
      systems: this.systemRepository.listAll(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ projects, systems }) => {
          this.projectsState.set(projects);
          this.systemsState.set(systems);
        },
        error: (e: unknown) => this.errorState.set(toAppError(e)),
      });
  }

  start(step: PaintStep | null, projectId: string, systemId: string): void {
    this.stepState.set(step);
    this.projectIdState.set(projectId);
    this.systemIdState.set(systemId);
    this.loadWaiting();
  }

  setStep(step: PaintStep): void {
    this.stepState.set(step);
    this.loadWaiting();
  }

  setProject(projectId: string): void {
    this.projectIdState.set(projectId);
    this.loadWaiting();
  }

  setSystem(systemId: string): void {
    this.systemIdState.set(systemId);
  }

  loadWaiting(): void {
    const step = this.stepState();
    this.waitingSubscription?.unsubscribe();
    if (!step) {
      this.waitingState.set([]);
      return;
    }
    this.loadingState.set(true);
    this.errorState.set(null);
    this.waitingSubscription = this.repository
      .listWaiting(step, { projectId: this.projectIdState() || undefined })
      .pipe(
        finalize(() => this.loadingState.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (items) => this.waitingState.set(items),
        error: (e: unknown) => this.errorState.set(toAppError(e)),
      });
  }

  rule(items: readonly PaintItemRow[], doneOn: string): RuleResult | null {
    const step = this.stepState();
    return step && items.length
      ? canRecordPaintStep(items, step, this.systemsState(), doneOn, new Date())
      : null;
  }

  record(dto: RecordPaintStepDto): Observable<PaintStepOutcome> {
    this.savingState.set(true);
    const label = PAINT_STEP_CONFIG[dto.step].label;
    return this.repository.recordStep(dto).pipe(
      tap({
        next: (outcome) => {
          if (outcome.result === PaintResult.Accepted) {
            this.notifications.success(MESSAGES.paint.recorded(label, outcome.count));
          } else {
            this.notifications.info(MESSAGES.paint.recordedRejected(label, outcome.count));
          }
          this.loadWaiting();
        },
        error: (e: unknown) => this.notifications.error(toAppError(e).message),
      }),
      finalize(() => this.savingState.set(false)),
    );
  }
}
