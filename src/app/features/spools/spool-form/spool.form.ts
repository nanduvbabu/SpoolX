import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { LINE_NO_REGEX, SPOOL_LIMITS, SPOOL_NO_REGEX } from '@core/constants';
import { MaterialGrade } from '@core/enums';
import { CreateSpoolDto, Spool } from '@core/models';

export function buildSpoolForm(fb: NonNullableFormBuilder) {
  const L = SPOOL_LIMITS;
  return fb.group({
    spoolNo: fb.control('', [
      Validators.required,
      Validators.pattern(SPOOL_NO_REGEX),
      Validators.maxLength(L.spoolNoMaxLength),
    ]),
    projectId: fb.control('', Validators.required),
    lineNo: fb.control('', [
      Validators.required,
      Validators.pattern(LINE_NO_REGEX),
      Validators.maxLength(L.lineNoMaxLength),
    ]),
    isoDrawingNo: fb.control('', [
      Validators.required,
      Validators.maxLength(L.isoDrawingMaxLength),
    ]),
    revision: fb.control('0', [Validators.required, Validators.maxLength(L.revisionMaxLength)]),
    sizeInch: fb.control<number | null>(null, [
      Validators.required,
      Validators.min(L.sizeInchMin),
      Validators.max(L.sizeInchMax),
    ]),
    schedule: fb.control('', Validators.required),
    material: fb.control<MaterialGrade | null>(null, Validators.required),
    weightKg: fb.control<number | null>(null, [
      Validators.required,
      Validators.min(L.weightKgMin),
      Validators.max(L.weightKgMax),
    ]),
    jointCount: fb.control<number | null>(null, [
      Validators.required,
      Validators.min(L.jointCountMin),
      Validators.max(L.jointCountMax),
    ]),
    ndtPercent: fb.control(10, Validators.required),
    bay: fb.control('', Validators.required),
    requiredDate: fb.control<Date | null>(null, Validators.required),
    remarks: fb.control('', Validators.maxLength(L.remarksMaxLength)),
  });
}

export type SpoolFormGroup = ReturnType<typeof buildSpoolForm>;
export type SpoolFormValue = ReturnType<SpoolFormGroup['getRawValue']>;

export function spoolToFormValue(spool: Spool): SpoolFormValue {
  return {
    spoolNo: spool.spoolNo,
    projectId: spool.projectId,
    lineNo: spool.lineNo,
    isoDrawingNo: spool.isoDrawingNo,
    revision: spool.revision,
    sizeInch: spool.sizeInch,
    schedule: spool.schedule,
    material: spool.material,
    weightKg: spool.weightKg,
    jointCount: spool.jointCount,
    ndtPercent: spool.ndtPercent,
    bay: spool.bay,
    requiredDate: new Date(spool.requiredDate),
    remarks: spool.remarks ?? '',
  };
}

/** Call only when the form is valid: required fields are then non-null. */
export function formValueToDto(value: SpoolFormValue): CreateSpoolDto {
  return {
    spoolNo: value.spoolNo.trim().toUpperCase(),
    projectId: value.projectId,
    lineNo: value.lineNo.trim(),
    isoDrawingNo: value.isoDrawingNo.trim(),
    revision: value.revision.trim().toUpperCase(),
    sizeInch: value.sizeInch ?? 0,
    schedule: value.schedule,
    material: value.material ?? MaterialGrade.A106GrB,
    weightKg: value.weightKg ?? 0,
    jointCount: value.jointCount ?? 0,
    ndtPercent: value.ndtPercent,
    bay: value.bay,
    requiredDate: (value.requiredDate ?? new Date()).toISOString(),
    remarks: value.remarks.trim() || undefined,
  };
}
