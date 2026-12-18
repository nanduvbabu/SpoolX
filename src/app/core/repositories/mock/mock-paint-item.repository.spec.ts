import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  PaintItemType,
  PaintResult,
  PaintStage,
  PaintStep,
  SurfacePrepGrade,
} from '../../enums/paint.enums';
import { ReceivePaintItemDto } from '../../models/paint.model';
import { MockDb } from './mock-db';
import { MockPaintItemRepository } from './mock-paint-item.repository';

const line: ReceivePaintItemDto = {
  markNo: 'TEST-001',
  projectId: 'p-2401',
  type: PaintItemType.Spool,
  description: '6" spool',
  quantity: 1,
  weightKg: 300,
  areaM2: 4.5,
  paintSystemId: 'ps-01',
  receivedFrom: 'Test Fabricator',
  deliveryNoteNo: 'DN-T1',
  receivedOn: new Date(Date.now() - 86_400_000).toISOString(),
};
const goodAir = { airTempC: 28, relativeHumidity: 55, steelTempC: 32 };
const today = () => new Date().toISOString();

describe('MockPaintItemRepository', () => {
  let repo: MockPaintItemRepository;
  let db: MockDb;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [MockPaintItemRepository] });
    repo = TestBed.inject(MockPaintItemRepository);
    db = TestBed.inject(MockDb);
  });

  async function receive(): Promise<string> {
    await firstValueFrom(repo.receiveMany([line]));
    const item = db.paintItems.find((i) => i.markNo === line.markNo);
    expect(item?.stage).toBe(PaintStage.Received);
    return item?.id ?? '';
  }

  it('splits everything received into in the shop, ready and dispatched', async () => {
    const s = await firstValueFrom(repo.summary());
    expect(s.received.items).toBe(db.paintItems.length);
    expect(s.inShop.items + s.ready.items + s.dispatched.items).toBe(s.received.items);
    expect(s.byStage.reduce((sum, stage) => sum + stage.pieces, 0)).toBe(s.received.pieces);
  });

  it('refuses a mark number the project already has', async () => {
    await receive();
    await expect(firstValueFrom(repo.receiveMany([line]))).rejects.toMatchObject({
      code: 'CONFLICT',
    });
  });

  it('moves accepted items on to the next step', async () => {
    const id = await receive();
    const waiting = await firstValueFrom(repo.listWaiting(PaintStep.Blasting, {}));
    expect(waiting.some((i) => i.id === id)).toBe(true);

    const outcome = await firstValueFrom(
      repo.recordStep({
        itemIds: [id],
        step: PaintStep.Blasting,
        doneOn: today(),
        inspector: 'QC',
        conditions: goodAir,
        surfacePrep: SurfacePrepGrade.Sa2Half,
        profileMicrons: 60,
      }),
    );
    expect(outcome.result).toBe(PaintResult.Accepted);
    const item = db.paintItems.find((i) => i.id === id);
    expect(item?.stage).toBe(PaintStage.Blasted);
    expect(db.paintRecords.filter((r) => r.itemId === id)).toHaveLength(1);
  });

  it('keeps rejected items at their step and marks them for rework', async () => {
    const id = await receive();
    const outcome = await firstValueFrom(
      repo.recordStep({
        itemIds: [id],
        step: PaintStep.Blasting,
        doneOn: today(),
        inspector: 'QC',
        conditions: { ...goodAir, relativeHumidity: 92 },
        surfacePrep: SurfacePrepGrade.Sa2Half,
        profileMicrons: 60,
      }),
    );
    expect(outcome.result).toBe(PaintResult.Rejected);
    expect(outcome.failures.length).toBeGreaterThan(0);
    const item = db.paintItems.find((i) => i.id === id);
    expect(item?.stage).toBe(PaintStage.Received);
    expect(item?.reworkStep).toBe(PaintStep.Blasting);
  });

  it('refuses a step the item is not waiting for', async () => {
    const id = await receive();
    await expect(
      firstValueFrom(
        repo.recordStep({
          itemIds: [id],
          step: PaintStep.Primer,
          doneOn: today(),
          inspector: 'QC',
          dftAvgMicrons: 70,
        }),
      ),
    ).rejects.toMatchObject({ code: 'RULE_VIOLATION' });
  });
});
