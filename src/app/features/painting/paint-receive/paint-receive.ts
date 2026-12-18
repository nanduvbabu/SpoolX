import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { APP_LINKS, MESSAGES, PAINT_ITEM_TYPE_LABELS, PAINT_LIMITS } from '@core/constants';
import { PaintItemType } from '@core/enums';
import { CanLeavePage } from '@core/guards/unsaved-changes.guard';
import { Breadcrumb, ReceivePaintItemDto } from '@core/models';
import { workDate } from '@core/utils/date.utils';
import { toAppError } from '@core/utils/error.utils';
import { nextInSeries } from '@core/utils/id.utils';
import { paintTotals } from '@core/utils/rules/paint.rules';
import { ConfirmService } from '@shared/components/confirm-dialog/confirm.service';
import { PageHeader } from '@shared/components/page-header/page-header';
import { FieldErrorPipe } from '@shared/pipes/field-error.pipe';
import { map, Observable, startWith } from 'rxjs';
import { PaintItemsStore } from '../paint-items.store';
import { buildPaintLine, buildPaintReceiveForm } from './paint-receive.form';

@Component({
  selector: 'app-paint-receive',
  imports: [
    ReactiveFormsModule,
    MatAutocompleteModule,
    MatButtonModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatTooltipModule,
    PageHeader,
    FieldErrorPipe,
  ],
  templateUrl: './paint-receive.html',
  styleUrl: './paint-receive.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaintReceive implements CanLeavePage {
  protected readonly store = inject(PaintItemsStore);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly text = MESSAGES.paint;
  protected readonly common = MESSAGES.common;
  protected readonly types = Object.values(PaintItemType);
  protected readonly typeLabels = PAINT_ITEM_TYPE_LABELS;
  protected readonly today = new Date();
  protected readonly maxLines = PAINT_LIMITS.linesMax;
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly breadcrumbs: readonly Breadcrumb[] = [
    { label: this.text.itemsTitle, link: APP_LINKS.paintItems },
    { label: this.text.receiveTitle },
  ];
  private saved = false;

  protected readonly form = buildPaintReceiveForm(this.fb);
  protected readonly lines = this.form.controls.lines;
  protected readonly activeSystems = computed(() => this.store.systems().filter((s) => s.active));

  private readonly value = toSignal(
    this.form.valueChanges.pipe(
      startWith(null),
      map(() => this.form.getRawValue()),
    ),
    { requireSync: true },
  );

  protected readonly fabricators = computed(() => {
    const typed = this.value().receivedFrom.trim().toLowerCase();
    return this.store.fabricators().filter((f) => f.toLowerCase().includes(typed));
  });

  protected readonly summary = computed(() => {
    const lines = this.value().lines;
    const totals = paintTotals(
      lines.map((l) => ({
        quantity: l.quantity ?? 0,
        weightKg: l.weightKg ?? 0,
        areaM2: l.areaM2 ?? undefined,
      })),
    );
    return this.text.totals(
      totals.pieces,
      (totals.weightKg / 1000).toFixed(2),
      totals.areaM2.toLocaleString('en'),
    );
  });

  constructor() {
    this.store.loadLookups();
  }

  canLeave(): boolean | Observable<boolean> {
    return this.saved || !this.form.dirty ? true : this.confirm.confirmDiscard();
  }

  protected addLine(): void {
    const last = this.lines.at(-1)?.getRawValue();
    // A new line keeps the type and system of the one above: deliveries are usually alike.
    this.lines.push(
      buildPaintLine(this.fb, last ? { type: last.type, paintSystemId: last.paintSystemId } : {}),
    );
    this.form.markAsDirty();
  }

  protected copyLine(index: number): void {
    const line = this.lines.at(index).getRawValue();
    this.lines.insert(
      index + 1,
      buildPaintLine(this.fb, { ...line, markNo: nextInSeries(line.markNo) }),
    );
    this.form.markAsDirty();
  }

  protected removeLine(index: number): void {
    this.lines.removeAt(index);
    this.form.markAsDirty();
  }

  protected submit(): void {
    if (this.form.invalid || this.store.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const receivedOn = workDate(v.receivedOn ?? new Date(), new Date());
    const remarks = v.remarks.trim() || undefined;
    const dtos: ReceivePaintItemDto[] = v.lines.map((line) => ({
      markNo: line.markNo.trim().toUpperCase(),
      projectId: v.projectId,
      type: line.type,
      description: line.description.trim(),
      quantity: line.quantity ?? 1,
      weightKg: line.weightKg ?? 0,
      areaM2: line.areaM2 ?? undefined,
      paintSystemId: line.paintSystemId,
      receivedFrom: v.receivedFrom.trim(),
      deliveryNoteNo: v.deliveryNoteNo.trim().toUpperCase(),
      receivedOn,
      remarks,
    }));
    this.errorMessage.set(null);
    this.store
      .receive(dtos)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saved = true;
          this.router.navigate(APP_LINKS.paintItems, {
            queryParams: { q: dtos[0]?.deliveryNoteNo },
          });
        },
        error: (e: unknown) => this.errorMessage.set(toAppError(e).message),
      });
  }

  protected cancel(): void {
    this.router.navigate(APP_LINKS.paintItems);
  }
}
