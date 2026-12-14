import { ValidationErrors } from '@angular/forms';
import { MESSAGES } from '@core/constants';

export function fieldErrorMessage(
  errors: ValidationErrors | null | undefined,
  label: string,
  example = '',
): string {
  if (!errors) {
    return '';
  }
  const v = MESSAGES.validation;
  if (errors['required']) return v.required(label);
  if (errors['email']) return v.email;
  if (errors['minlength']) return v.minLength(label, errors['minlength'].requiredLength);
  if (errors['maxlength']) return v.maxLength(label, errors['maxlength'].requiredLength);
  if (errors['min']) return v.min(label, errors['min'].min);
  if (errors['max']) return v.max(label, errors['max'].max);
  if (errors['pattern']) return v.pattern(label, example);
  const custom = Object.values(errors).find((value): value is string => typeof value === 'string');
  return custom ?? MESSAGES.common.genericError;
}
