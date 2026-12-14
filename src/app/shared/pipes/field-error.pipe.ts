import { Pipe, PipeTransform } from '@angular/core';
import { ValidationErrors } from '@angular/forms';
import { fieldErrorMessage } from '../validators/field-error-message';

/** Turns a control's errors into one message: `control.errors | fieldError: 'Spool no.'`. */
@Pipe({ name: 'fieldError' })
export class FieldErrorPipe implements PipeTransform {
  transform(errors: ValidationErrors | null | undefined, label: string, example = ''): string {
    return fieldErrorMessage(errors, label, example);
  }
}
