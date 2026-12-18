import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { MESSAGES } from '@core/constants';

/** Group validator: the control named `minKey` must not be greater than `maxKey`. */
export function rangeValidator(minKey: string, maxKey: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const min: unknown = group.get(minKey)?.value;
    const max: unknown = group.get(maxKey)?.value;
    return typeof min === 'number' && typeof max === 'number' && min > max
      ? { range: MESSAGES.validation.range }
      : null;
  };
}
