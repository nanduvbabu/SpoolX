import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { PROJECT_CODE_REGEX, TEXT_LIMITS } from '@core/constants';
import { ProjectStatus } from '@core/enums';
import { CreateProjectDto, Project } from '@core/models';

export function buildProjectForm(fb: NonNullableFormBuilder) {
  return fb.group({
    code: fb.control('', [Validators.required, Validators.pattern(PROJECT_CODE_REGEX)]),
    name: fb.control('', [Validators.required, Validators.maxLength(TEXT_LIMITS.shortText * 2)]),
    client: fb.control('', [Validators.required, Validators.maxLength(TEXT_LIMITS.shortText)]),
    site: fb.control('', [Validators.required, Validators.maxLength(TEXT_LIMITS.shortText)]),
    poNumber: fb.control('', [Validators.required, Validators.maxLength(30)]),
    manager: fb.control('', [Validators.required, Validators.maxLength(TEXT_LIMITS.shortText)]),
    status: fb.control(ProjectStatus.Planned, Validators.required),
    startDate: fb.control<Date | null>(null, Validators.required),
    dueDate: fb.control<Date | null>(null, Validators.required),
  });
}

export type ProjectFormGroup = ReturnType<typeof buildProjectForm>;
type Value = ReturnType<ProjectFormGroup['getRawValue']>;

export function projectToFormValue(p: Project): Value {
  return { ...p, startDate: new Date(p.startDate), dueDate: new Date(p.dueDate) };
}

export function projectFormToDto(v: Value): CreateProjectDto {
  return {
    code: v.code.trim().toUpperCase(),
    name: v.name.trim(),
    client: v.client.trim(),
    site: v.site.trim(),
    poNumber: v.poNumber.trim(),
    manager: v.manager.trim(),
    status: v.status,
    startDate: (v.startDate ?? new Date()).toISOString(),
    dueDate: (v.dueDate ?? new Date()).toISOString(),
  };
}
