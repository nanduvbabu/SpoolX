import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { PAINT_LIMITS, TEXT_LIMITS } from '@core/constants';
import { PackingMethod, PaintStep, SurfacePrepGrade } from '@core/enums';
import { PaintStepReadings } from '@core/models';

const L = PAINT_LIMITS;
const temperature = [Validators.required, Validators.min(L.tempCMin), Validators.max(L.tempCMax)];
const microns = (max: number) => [Validators.required, Validators.min(0), Validators.max(max)];

/** Readings and sign-off for one step done to a batch of items. */
export function buildPaintRecordForm(fb: NonNullableFormBuilder) {
  return fb.group({
    itemIds: fb.control<string[]>([], Validators.required),
    doneOn: fb.control<Date | null>(new Date(), Validators.required),
    inspector: fb.control('', [Validators.required, Validators.maxLength(L.partyMaxLength)]),
    airTempC: fb.control<number | null>(null, temperature),
    relativeHumidity: fb.control<number | null>(null, [
      Validators.required,
      Validators.min(1),
      Validators.max(100),
    ]),
    steelTempC: fb.control<number | null>(null, temperature),
    surfacePrep: fb.control<SurfacePrepGrade | null>(null, Validators.required),
    profileMicrons: fb.control<number | null>(null, microns(L.profileMicronsMax)),
    batchNo: fb.control('', [Validators.required, Validators.maxLength(L.deliveryNoteMaxLength)]),
    dftAvgMicrons: fb.control<number | null>(null, microns(L.dftMicronsMax)),
    dftLowestMicrons: fb.control<number | null>(null, microns(L.dftMicronsMax)),
    packing: fb.control<PackingMethod | null>(null, Validators.required),
    dispatchNoteNo: fb.control('', [
      Validators.required,
      Validators.maxLength(L.deliveryNoteMaxLength),
    ]),
    vehicleNo: fb.control('', Validators.maxLength(L.deliveryNoteMaxLength)),
    destination: fb.control('', Validators.maxLength(L.partyMaxLength)),
    remarks: fb.control('', Validators.maxLength(TEXT_LIMITS.longText)),
  });
}

export type PaintRecordForm = ReturnType<typeof buildPaintRecordForm>;
type RecordValue = ReturnType<PaintRecordForm['getRawValue']>;

const CONDITIONS = ['airTempC', 'relativeHumidity', 'steelTempC'] as const;
const COAT = [...CONDITIONS, 'batchNo', 'dftAvgMicrons', 'dftLowestMicrons'] as const;

/** The reading controls each step asks for. */
const STEP_FIELDS = {
  [PaintStep.Blasting]: [...CONDITIONS, 'surfacePrep', 'profileMicrons'],
  [PaintStep.Primer]: COAT,
  [PaintStep.Intermediate]: COAT,
  [PaintStep.Final]: COAT,
  [PaintStep.Preservation]: ['packing'],
  [PaintStep.Dispatch]: ['dispatchNoteNo', 'vehicleNo', 'destination'],
} as const satisfies Record<PaintStep, readonly (keyof RecordValue)[]>;

const READING_FIELDS = [
  ...new Set(Object.values(STEP_FIELDS).flat()),
] as readonly (keyof RecordValue)[];

/** Enables the controls the step asks for and disables the rest, so validity follows the step. */
export function showStepFields(form: PaintRecordForm, step: PaintStep): void {
  const wanted: readonly string[] = STEP_FIELDS[step];
  for (const name of READING_FIELDS) {
    const control = form.controls[name];
    if (wanted.includes(name)) {
      control.enable({ emitEvent: false });
    } else {
      control.disable({ emitEvent: false });
    }
  }
  form.updateValueAndValidity();
}

/** Readings entered so far for the step, leaving out blanks. */
export function readingsFrom(v: RecordValue, step: PaintStep): PaintStepReadings {
  const wanted: readonly string[] = STEP_FIELDS[step];
  const has = (name: keyof RecordValue) => wanted.includes(name);
  const number = (value: number | null) => (value === null ? undefined : value);
  const text = (value: string) => value.trim() || undefined;
  const conditions =
    has('airTempC') && v.airTempC !== null && v.relativeHumidity !== null && v.steelTempC !== null
      ? { airTempC: v.airTempC, relativeHumidity: v.relativeHumidity, steelTempC: v.steelTempC }
      : undefined;
  return {
    conditions,
    surfacePrep: has('surfacePrep') ? (v.surfacePrep ?? undefined) : undefined,
    profileMicrons: has('profileMicrons') ? number(v.profileMicrons) : undefined,
    batchNo: has('batchNo') ? text(v.batchNo) : undefined,
    dftAvgMicrons: has('dftAvgMicrons') ? number(v.dftAvgMicrons) : undefined,
    dftLowestMicrons: has('dftLowestMicrons') ? number(v.dftLowestMicrons) : undefined,
    packing: has('packing') ? (v.packing ?? undefined) : undefined,
    dispatchNoteNo: has('dispatchNoteNo') ? text(v.dispatchNoteNo) : undefined,
    vehicleNo: has('vehicleNo') ? text(v.vehicleNo) : undefined,
    destination: has('destination') ? text(v.destination) : undefined,
  };
}

/** Clears what belongs to one batch, keeping the date, inspector and conditions. */
export function resetBatch(form: PaintRecordForm): void {
  const c = form.controls;
  for (const control of [
    c.itemIds,
    c.surfacePrep,
    c.profileMicrons,
    c.batchNo,
    c.dftAvgMicrons,
    c.dftLowestMicrons,
    c.packing,
    c.dispatchNoteNo,
    c.vehicleNo,
    c.destination,
    c.remarks,
  ]) {
    control.reset();
  }
  form.markAsPristine();
  form.markAsUntouched();
}
