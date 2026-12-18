import { MESSAGES, PACKING_LABELS, SURFACE_PREP_LABELS } from '@core/constants';
import { PaintStepRecord } from '@core/models';

const R = MESSAGES.paint.readings;

/** A one-line summary of what was measured or noted in a step, for timelines. */
export function readingSummary(record: PaintStepRecord): string {
  const parts: (string | undefined)[] = [];
  if (record.surfacePrep) {
    parts.push(SURFACE_PREP_LABELS[record.surfacePrep]);
  }
  if (record.profileMicrons !== undefined) {
    parts.push(R.profile(record.profileMicrons));
  }
  if (record.dftAvgMicrons !== undefined) {
    parts.push(
      record.dftLowestMicrons !== undefined
        ? R.dftWithLowest(record.dftAvgMicrons, record.dftLowestMicrons)
        : R.dft(record.dftAvgMicrons),
    );
  }
  if (record.batchNo) {
    parts.push(R.batch(record.batchNo));
  }
  if (record.conditions) {
    parts.push(R.humidity(record.conditions.relativeHumidity));
    parts.push(R.steel(record.conditions.steelTempC));
  }
  if (record.dewPointC !== undefined) {
    parts.push(R.dewPoint(record.dewPointC));
  }
  if (record.packing) {
    parts.push(PACKING_LABELS[record.packing]);
  }
  parts.push(record.dispatchNoteNo, record.vehicleNo, record.destination);
  return parts.filter(Boolean).join(' · ');
}
