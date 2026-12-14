import { MESSAGES } from '../../constants/messages.constants';
import { ImportChoiceOption } from '../../models/import.model';
import { Project } from '../../models/project.model';
import { normalizeTitle, RowReader } from './import-cells';

/**
 * The row's project: the Project column (code or name) when filled, otherwise the project
 * chosen for the whole file. Records an error when neither gives a project.
 */
export function rowProject<K extends string>(
  reader: RowReader<K>,
  key: K,
  projects: readonly Project[],
  chosen: Project | undefined,
): Project | undefined {
  const text = reader.text(key);
  if (text === undefined) {
    if (!chosen) {
      reader.fail(MESSAGES.import.errors.noProject);
    }
    return chosen;
  }
  const wanted = normalizeTitle(text);
  const project = projects.find(
    (p) => normalizeTitle(p.code) === wanted || normalizeTitle(p.name) === wanted,
  );
  if (!project) {
    reader.fail(MESSAGES.import.errors.unknownProject(text));
  }
  return project;
}

/** Projects as options for the file-wide project choice. */
export function projectChoices(projects: readonly Project[]): ImportChoiceOption[] {
  return projects.map((p) => ({ value: p.id, label: `${p.code} · ${p.name}` }));
}
