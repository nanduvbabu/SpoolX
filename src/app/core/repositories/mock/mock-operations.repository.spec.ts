import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { HeatStatus } from '../../enums/material.enums';
import { NdtResult } from '../../enums/quality.enums';
import { SpoolStatus } from '../../enums/spool-status.enum';
import { MockDb } from './mock-db';
import { MockMaterialRepository } from './mock-material.repository';
import { MockQualityRepository } from './mock-quality.repository';
import { MockShipmentRepository } from './mock-shipment.repository';

describe('mock operations', () => {
  let db: MockDb;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [MockMaterialRepository, MockQualityRepository, MockShipmentRepository],
    });
    db = TestBed.inject(MockDb);
  });

  it('issues accepted material and moves the spool to material issued', async () => {
    const repo = TestBed.inject(MockMaterialRepository);
    const spool = db.spools.find((s) => s.status === SpoolStatus.NotStarted);
    const heat = db.heats.find(
      (h) =>
        spool &&
        h.projectId === spool.projectId &&
        h.grade === spool.material &&
        h.status === HeatStatus.Accepted &&
        h.mtcNo,
    );
    expect(spool && heat).toBeTruthy();
    if (!spool || !heat) return;
    await firstValueFrom(repo.issue(heat.id, { spoolId: spool.id, quantity: 1 }));
    expect(db.spool(spool.id).status).toBe(SpoolStatus.MaterialIssued);
  });

  it('refuses material that is not accepted', async () => {
    const repo = TestBed.inject(MockMaterialRepository);
    const heat = db.heats.find((h) => h.status === HeatStatus.Quarantined);
    const spool = db.spools.find((s) => s.status === SpoolStatus.NotStarted);
    if (!heat || !spool) return;
    await expect(
      firstValueFrom(repo.issue(heat.id, { spoolId: spool.id, quantity: 1 })),
    ).rejects.toMatchObject({ code: 'RULE_VIOLATION' });
  });

  it('puts a spool into repair when NDT is rejected', async () => {
    const repo = TestBed.inject(MockQualityRepository);
    const pending = db.ndt.find((n) => n.result === NdtResult.Pending);
    if (!pending) return;
    await firstValueFrom(
      repo.recordNdt(pending.id, {
        result: NdtResult.Rejected,
        inspector: 'QC',
        defect: 'Porosity',
      }),
    );
    expect(db.spool(pending.spoolId).status).toBe(SpoolStatus.Repair);
  });

  it('dispatches packed spools with their shipment', async () => {
    const repo = TestBed.inject(MockShipmentRepository);
    const packed = db.spools.find((s) => s.status === SpoolStatus.Packed);
    if (!packed) return;
    const shipment = await firstValueFrom(
      repo.create({
        projectId: packed.projectId,
        destination: 'Site',
        vehicleNo: 'AD 1 12345',
        driverName: 'Driver',
        plannedDate: new Date().toISOString(),
        spoolIds: [packed.id],
      }),
    );
    await firstValueFrom(repo.advance(shipment.id));
    await firstValueFrom(repo.advance(shipment.id));
    expect(db.spool(packed.id).status).toBe(SpoolStatus.Dispatched);
  });
});
