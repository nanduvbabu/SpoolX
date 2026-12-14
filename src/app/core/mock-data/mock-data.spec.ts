import { describe, expect, it } from 'vitest';
import { SpoolStatus } from '../enums/spool-status.enum';
import { MOCK_PROJECTS } from './projects.mock';
import { MOCK_SPOOL_HISTORY, MOCK_SPOOLS, MOCK_WELD_JOINTS } from './spools.mock';

describe('mock data', () => {
  const spoolIds = new Set(MOCK_SPOOLS.map((s) => s.id));
  const projectIds = new Set(MOCK_PROJECTS.map((p) => p.id));

  it('has a realistic volume', () => {
    expect(MOCK_SPOOLS.length).toBeGreaterThanOrEqual(60);
    expect(MOCK_SPOOLS.length).toBeLessThanOrEqual(160);
  });

  it('keeps references intact', () => {
    expect(MOCK_SPOOLS.every((s) => projectIds.has(s.projectId))).toBe(true);
    expect(MOCK_WELD_JOINTS.every((j) => spoolIds.has(j.spoolId))).toBe(true);
    expect(MOCK_SPOOL_HISTORY.every((h) => spoolIds.has(h.spoolId))).toBe(true);
  });

  it('has unique ids and spool numbers', () => {
    expect(spoolIds.size).toBe(MOCK_SPOOLS.length);
    expect(new Set(MOCK_SPOOLS.map((s) => s.spoolNo)).size).toBe(MOCK_SPOOLS.length);
  });

  it('includes the demo edge cases', () => {
    const statuses = new Set(MOCK_SPOOLS.map((s) => s.status));
    expect(statuses.has(SpoolStatus.OnHold)).toBe(true);
    expect(statuses.has(SpoolStatus.Repair)).toBe(true);
    expect(statuses.has(SpoolStatus.Dispatched)).toBe(true);
  });

  it('never has more welded joints than joints', () => {
    expect(MOCK_SPOOLS.every((s) => s.jointsWelded <= s.jointCount)).toBe(true);
  });
});
