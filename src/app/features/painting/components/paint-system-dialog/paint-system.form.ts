import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { PAINT_LIMITS, TEXT_LIMITS } from '@core/constants';
import { SurfacePrepGrade } from '@core/enums';
import { PaintCoat, PaintSystem, SavePaintSystemDto } from '@core/models';
import { rangeValidator } from '@shared/validators/range.validator';

const L = PAINT_LIMITS;
const dft = [Validators.required, Validators.min(1), Validators.max(L.dftMicronsMax)];
const profile = [Validators.required, Validators.min(1), Validators.max(L.profileMicronsMax)];

function buildCoat(fb: NonNullableFormBuilder, coat?: PaintCoat) {
  return fb.group(
    {
      product: fb.control(coat?.product ?? '', [
        Validators.required,
        Validators.maxLength(TEXT_LIMITS.shortText),
      ]),
      dftMinMicrons: fb.control<number | null>(coat?.dftMinMicrons ?? null, dft),
      dftMaxMicrons: fb.control<number | null>(coat?.dftMaxMicrons ?? null, dft),
    },
    { validators: rangeValidator('dftMinMicrons', 'dftMaxMicrons') },
  );
}

export type PaintCoatForm = ReturnType<typeof buildCoat>;

export function buildPaintSystemForm(fb: NonNullableFormBuilder, system?: PaintSystem) {
  const form = fb.group(
    {
      code: fb.control(system?.code ?? '', [
        Validators.required,
        Validators.maxLength(L.systemCodeMaxLength),
      ]),
      name: fb.control(system?.name ?? '', [
        Validators.required,
        Validators.maxLength(TEXT_LIMITS.shortText),
      ]),
      surfacePrep: fb.control(system?.surfacePrep ?? SurfacePrepGrade.Sa2Half, Validators.required),
      profileMinMicrons: fb.control<number | null>(system?.profileMinMicrons ?? null, profile),
      profileMaxMicrons: fb.control<number | null>(system?.profileMaxMicrons ?? null, profile),
      primer: buildCoat(fb, system?.primer),
      hasIntermediate: fb.control(system ? !!system.intermediate : true),
      intermediate: buildCoat(fb, system?.intermediate),
      final: buildCoat(fb, system?.final),
      colour: fb.control(system?.colour ?? '', [
        Validators.required,
        Validators.maxLength(TEXT_LIMITS.shortText),
      ]),
      active: fb.control(system?.active ?? true),
    },
    { validators: rangeValidator('profileMinMicrons', 'profileMaxMicrons') },
  );
  if (!form.controls.hasIntermediate.value) {
    form.controls.intermediate.disable();
  }
  return form;
}

export type PaintSystemForm = ReturnType<typeof buildPaintSystemForm>;

function toCoat(coat: ReturnType<PaintCoatForm['getRawValue']>): PaintCoat {
  return {
    product: coat.product.trim(),
    dftMinMicrons: coat.dftMinMicrons ?? 0,
    dftMaxMicrons: coat.dftMaxMicrons ?? 0,
  };
}

export function toPaintSystemDto(form: PaintSystemForm): SavePaintSystemDto {
  const v = form.getRawValue();
  return {
    code: v.code.trim().toUpperCase(),
    name: v.name.trim(),
    surfacePrep: v.surfacePrep,
    profileMinMicrons: v.profileMinMicrons ?? 0,
    profileMaxMicrons: v.profileMaxMicrons ?? 0,
    primer: toCoat(v.primer),
    intermediate: v.hasIntermediate ? toCoat(v.intermediate) : undefined,
    final: toCoat(v.final),
    colour: v.colour.trim(),
    active: v.active,
  };
}
