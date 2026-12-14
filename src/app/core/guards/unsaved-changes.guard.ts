import { CanDeactivateFn } from '@angular/router';
import { Observable } from 'rxjs';

/** Implemented by pages with forms. The page decides how to ask the user. */
export interface CanLeavePage {
  canLeave(): boolean | Observable<boolean>;
}

export const unsavedChangesGuard: CanDeactivateFn<CanLeavePage> = (component) =>
  component.canLeave();
