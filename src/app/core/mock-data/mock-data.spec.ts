import { describe, expect, it } from 'vitest';
import { PAINT_STAGE_FLOW, PAINT_STEP_CONFIG } from '../constants/paint.constants';
import { PaintResult, PaintStage } from '../enums/paint.enums';
import { SpoolStatus } from '../enums/spool-status.enum';
import { MOCK_PAINT_ITEMS, MOCK_PAINT_RECORDS, MOCK_PAINT_SYSTEMS } from './paint.mock';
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

describe('paint shop mock data', () => {
  const projectIds = new Set(MOCK_PROJECTS.map((p) => p.id));
  const systemIds = new Set(MOCK_PAINT_SYSTEMS.map((s) => s.id));
  const itemIds = new Set(MOCK_PAINT_ITEMS.map((i) => i.id));

  it('keeps references intact', () => {
    expect(MOCK_PAINT_ITEMS.length).toBeGreaterThanOrEqual(50);
    expect(MOCK_PAINT_ITEMS.every((i) => projectIds.has(i.projectId))).toBe(true);
    expect(MOCK_PAINT_ITEMS.every((i) => systemIds.has(i.paintSystemId))).toBe(true);
    expect(MOCK_PAINT_RECORDS.every((r) => itemIds.has(r.itemId))).toBe(true);
  });

  it('has unique mark numbers per project', () => {
    const keys = MOCK_PAINT_ITEMS.map((i) => `${i.projectId}|${i.markNo}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("matches each item's stage to its last accepted step", () => {
    for (const item of MOCK_PAINT_ITEMS) {
      const accepted = MOCK_PAINT_RECORDS.filter(
        (r) => r.itemId === item.id && r.result === PaintResult.Accepted,
      ).sort((a, b) => a.doneOn.localeCompare(b.doneOn));
      const last = accepted.at(-1);
      expect(item.stage, item.markNo).toBe(
        last ? PAINT_STEP_CONFIG[last.step].doneStage : PaintStage.Received,
      );
    }
  });

  it('never dates a record in the future or before the item arrived', () => {
    const items = new Map(MOCK_PAINT_ITEMS.map((i) => [i.id, i]));
    const now = new Date().toISOString();
    for (const record of MOCK_PAINT_RECORDS) {
      expect(record.doneOn <= now).toBe(true);
      expect(record.doneOn >= (items.get(record.itemId)?.receivedOn ?? '')).toBe(true);
    }
  });

  it('includes every stage, rework and a failed check', () => {
    const stages = new Set(MOCK_PAINT_ITEMS.map((i) => i.stage));
    expect(PAINT_STAGE_FLOW.every((s) => stages.has(s))).toBe(true);
    expect(MOCK_PAINT_ITEMS.some((i) => i.reworkStep)).toBe(true);
    expect(
      MOCK_PAINT_RECORDS.some((r) => r.result === PaintResult.Rejected && r.failures.length),
    ).toBe(true);
  });
});
