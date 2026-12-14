import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { EMAIL_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@core/constants';

export function buildLoginForm(fb: NonNullableFormBuilder) {
  return fb.group({
    email: fb.control('', [
      Validators.required,
      Validators.email,
      Validators.maxLength(EMAIL_MAX_LENGTH),
    ]),
    password: fb.control('', [Validators.required, Validators.minLength(PASSWORD_MIN_LENGTH)]),
    remember: fb.control(true),
  });
}

export type LoginForm = ReturnType<typeof buildLoginForm>;
