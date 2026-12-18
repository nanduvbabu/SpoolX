import { Department } from '../enums/department.enum';

/**
 * Departments this installation shows. A paint shop starts with painting only; add
 * Department.Fabrication to bring back spools, materials, welding, quality and dispatch.
 * Hidden departments keep their code and data, they are only left out of the menu and routes.
 */
export const ENABLED_DEPARTMENTS: readonly Department[] = [Department.Painting];

export function isDepartmentEnabled(department: Department): boolean {
  return ENABLED_DEPARTMENTS.includes(department);
}
