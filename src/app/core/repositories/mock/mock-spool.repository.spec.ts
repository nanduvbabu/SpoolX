import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { MaterialGrade } from '../../enums/material-grade.enum';
import { SpoolStatus } from '../../enums/spool-status.enum';
import { CreateSpoolDto } from '../../models/spool.model';
import { WeldJointStatus } from '../../enums/weld-joint-status.enum';
import { MockDb } from './mock-db';
import { MockSpoolRepository } from './mock-spool.repository';

const dto: CreateSpoolDto = {
  spoolNo: 'SP-9999-01',
  projectId: 'p-2401',
  lineNo: '6"-P-9999-A1A',
  isoDrawingNo: 'ISO-P-2401-9999-01',
  revision: '0',
  sizeInch: 6,
  schedule: 'SCH 40',
  material: MaterialGrade.A106GrB,
  weightKg: 240,
  jointCount: 4,
  ndtPercent: 10,
  bay: 'Mussafah Bay A',
  requiredDate: '2027-01-15T00:00:00.000Z',
};

describe('MockSpoolRepository', () => {
  let repo: MockSpoolRepository;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [MockSpoolRepository] });
    repo = TestBed.inject(MockSpoolRepository);
  });

  it('pages and filters', async () => {
    const page = await firstValueFrom(
      repo.list({ page: 0, pageSize: 10, filters: { status: SpoolStatus.Welding } }),
    );
    expect(page.items.length).toBeLessThanOrEqual(10);
    expect(page.items.every((s) => s.status === SpoolStatus.Welding)).toBe(true);
  });

  it('creates, advances and deletes a spool', async () => {
    const created = await firstValueFrom(repo.create(dto));
    expect(created.status).toBe(SpoolStatus.NotStarted);

    const advanced = await firstValueFrom(repo.advanceStatus(created.id));
    expect(advanced.status).toBe(SpoolStatus.MaterialIssued);

    await expect(firstValueFrom(repo.delete(created.id))).rejects.toMatchObject({
      code: 'RULE_VIOLATION',
    });
  });

  it('rejects duplicate spool numbers', async () => {
    await firstValueFrom(repo.create(dto));
    await expect(firstValueFrom(repo.create(dto))).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('creates the planned weld joints of a new spool', async () => {
    const created = await firstValueFrom(repo.create({ ...dto, spoolNo: 'SP-9999-05' }));
    const joints = TestBed.inject(MockDb).joints.filter((j) => j.spoolId === created.id);
    expect(joints.map((j) => j.jointNo)).toEqual(['W1', 'W2', 'W3', 'W4']);
    expect(joints.every((j) => j.status === WeldJointStatus.Pending)).toBe(true);
  });

  it('imports a batch, or nothing when a spool number is already taken', async () => {
    const batch = [
      { ...dto, spoolNo: 'SP-9999-10' },
      { ...dto, spoolNo: 'SP-9999-11' },
    ];
    expect(await firstValueFrom(repo.importMany(batch))).toBe(2);
    const numbers = await firstValueFrom(repo.listSpoolNumbers());
    expect(numbers).toContain('SP-9999-11');

    const retry = [{ ...dto, spoolNo: 'SP-9999-12' }, batch[1] ?? dto];
    await expect(firstValueFrom(repo.importMany(retry))).rejects.toMatchObject({
      code: 'CONFLICT',
    });
    expect(await firstValueFrom(repo.listSpoolNumbers())).not.toContain('SP-9999-12');
  });
});
