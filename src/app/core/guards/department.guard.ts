import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { isDepartmentEnabled } from '../constants/departments.constants';
import { APP_LINKS } from '../constants/route-paths.constants';
import { Department } from '../enums/department.enum';

/** Routes of a switched-off department redirect to the home page. */
export function departmentGuard(department: Department): CanMatchFn {
  return () =>
    isDepartmentEnabled(department) ? true : inject(Router).createUrlTree(APP_LINKS.home);
}
