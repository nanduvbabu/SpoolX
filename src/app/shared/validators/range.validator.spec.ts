import { FormControl, FormGroup } from '@angular/forms';
import { MESSAGES } from '@core/constants';
import { rangeValidator } from './range.validator';

function group(min: number | null, max: number | null) {
  return new FormGroup(
    { min: new FormControl(min), max: new FormControl(max) },
    { validators: rangeValidator('min', 'max') },
  );
}

describe('rangeValidator', () => {
  it('passes when the minimum is not above the maximum, or a value is missing', () => {
    expect(group(50, 75).errors).toBeNull();
    expect(group(60, 60).errors).toBeNull();
    expect(group(null, 75).errors).toBeNull();
  });

  it('fails when the minimum is above the maximum', () => {
    expect(group(90, 60).errors).toEqual({ range: MESSAGES.validation.range });
  });
});
