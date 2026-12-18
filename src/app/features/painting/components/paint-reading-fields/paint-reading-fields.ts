import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  MESSAGES,
  PACKING_LABELS,
  PAINT_STEP_CONFIG,
  SURFACE_PREP_LABELS,
  SURFACE_PREP_ORDER,
} from '@core/constants';
import { PackingMethod, PaintStep } from '@core/enums';
import { PaintCoat } from '@core/models';
import { FieldErrorPipe } from '@shared/pipes/field-error.pipe';
import { PaintRecordForm } from '../../paint-record/paint-record.form';

/** The sign-off and reading fields for one step. The parent owns the form. */
@Component({
  selector: 'app-paint-reading-fields',
  imports: [
    ReactiveFormsModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    FieldErrorPipe,
  ],
  templateUrl: './paint-reading-fields.html',
  styleUrl: './paint-reading-fields.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaintReadingFields {
  readonly form = input.required<PaintRecordForm>();
  readonly step = input.required<PaintStep>();
  /** The coat applied in this step, to show its thickness range. */
  readonly coat = input<PaintCoat>();
  /** Dew point worked out from air temperature and humidity, once both are entered. */
  readonly dewPoint = input<string>();
  readonly today = input(new Date());

  protected readonly text = MESSAGES.paint;
  protected readonly preps = SURFACE_PREP_ORDER;
  protected readonly prepLabels = SURFACE_PREP_LABELS;
  protected readonly packings = Object.values(PackingMethod);
  protected readonly packingLabels = PACKING_LABELS;

  protected readonly kind = computed(() => {
    const step = this.step();
    if (step === PaintStep.Blasting) return 'blast';
    if (step === PaintStep.Preservation) return 'pack';
    if (step === PaintStep.Dispatch) return 'dispatch';
    return 'coat';
  });
  protected readonly checked = computed(() => PAINT_STEP_CONFIG[this.step()].checked);
  protected readonly coatHint = computed(() => {
    const coat = this.coat();
    return coat ? this.text.coatRange(coat.product, coat.dftMinMicrons, coat.dftMaxMicrons) : '';
  });
}
