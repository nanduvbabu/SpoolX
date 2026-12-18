import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { toObservable } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatListModule } from '@angular/material/list';
import { MESSAGES, PAINT_ITEM_TYPE_LABELS } from '@core/constants';
import { PaintItemRow } from '@core/models';
import { paintTotals } from '@core/utils/rules/paint.rules';
import { map, startWith, switchMap } from 'rxjs';

/** Tick boxes for the items a step was done to. The parent owns the control. */
@Component({
  selector: 'app-paint-item-picker',
  imports: [ReactiveFormsModule, MatButtonModule, MatListModule],
  templateUrl: './paint-item-picker.html',
  styleUrl: './paint-item-picker.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaintItemPicker {
  readonly items = input.required<readonly PaintItemRow[]>();
  readonly control = input.required<FormControl<string[]>>();

  protected readonly text = MESSAGES.paint;
  protected readonly typeLabels = PAINT_ITEM_TYPE_LABELS;

  private readonly ids = toSignal(
    toObservable(this.control).pipe(
      switchMap((control) =>
        control.valueChanges.pipe(
          startWith(null),
          map(() => control.value),
        ),
      ),
    ),
    { initialValue: [] },
  );

  protected readonly selected = computed(() => {
    const ids = this.ids();
    return this.items().filter((i) => ids.includes(i.id));
  });
  protected readonly allSelected = computed(
    () => this.items().length > 0 && this.selected().length === this.items().length,
  );
  protected readonly summary = computed(() => {
    const selected = this.selected();
    return this.text.selected(selected.length, paintTotals(selected).areaM2.toLocaleString('en'));
  });

  protected toggleAll(): void {
    const control = this.control();
    control.setValue(this.allSelected() ? [] : this.items().map((i) => i.id));
    control.markAsDirty();
  }
}
