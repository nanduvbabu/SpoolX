import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { PAINT_LIMITS, PAINT_MARK_REGEX, TEXT_LIMITS } from '@core/constants';
import { PaintItemType } from '@core/enums';

export interface PaintLineValue {
  readonly markNo: string;
  readonly type: PaintItemType;
  readonly description: string;
  readonly quantity: number | null;
  readonly weightKg: number | null;
  readonly areaM2: number | null;
  readonly paintSystemId: string;
}

const EMPTY_LINE: PaintLineValue = {
  markNo: '',
  type: PaintItemType.Spool,
  description: '',
  quantity: 1,
  weightKg: null,
  areaM2: null,
  paintSystemId: '',
};

/** One item on the delivery note. */
export function buildPaintLine(fb: NonNullableFormBuilder, value: Partial<PaintLineValue> = {}) {
  const v = { ...EMPTY_LINE, ...value };
  return fb.group({
    markNo: fb.control(v.markNo, [
      Validators.required,
      Validators.maxLength(PAINT_LIMITS.markNoMaxLength),
      Validators.pattern(PAINT_MARK_REGEX),
    ]),
    type: fb.control(v.type, Validators.required),
    description: fb.control(v.description, [
      Validators.required,
      Validators.maxLength(PAINT_LIMITS.descriptionMaxLength),
    ]),
    quantity: fb.control<number | null>(v.quantity, [
      Validators.required,
      Validators.min(1),
      Validators.max(PAINT_LIMITS.quantityMax),
    ]),
    weightKg: fb.control<number | null>(v.weightKg, [
      Validators.required,
      Validators.min(0.1),
      Validators.max(PAINT_LIMITS.weightKgMax),
    ]),
    areaM2: fb.control<number | null>(v.areaM2, [
      Validators.min(0.1),
      Validators.max(PAINT_LIMITS.areaM2Max),
    ]),
    paintSystemId: fb.control(v.paintSystemId, Validators.required),
  });
}

export type PaintLineForm = ReturnType<typeof buildPaintLine>;

/** A delivery note from a fabricator, with one line per item. */
export function buildPaintReceiveForm(fb: NonNullableFormBuilder) {
  return fb.group({
    projectId: fb.control('', Validators.required),
    receivedFrom: fb.control('', [
      Validators.required,
      Validators.maxLength(PAINT_LIMITS.partyMaxLength),
    ]),
    deliveryNoteNo: fb.control('', [
      Validators.required,
      Validators.maxLength(PAINT_LIMITS.deliveryNoteMaxLength),
    ]),
    receivedOn: fb.control<Date | null>(new Date(), Validators.required),
    remarks: fb.control('', Validators.maxLength(TEXT_LIMITS.longText)),
    lines: fb.array([buildPaintLine(fb)]),
  });
}

export type PaintReceiveForm = ReturnType<typeof buildPaintReceiveForm>;
