import { describe, expect, it, vi } from 'vitest';
import { ForbiddenError, NotFoundError, ValidationError } from '../errors.ts';
import type {
  ImpactPledgeRecord,
  ImpactPledgeRepository,
  ReadingListEntryRecord,
} from '../types.ts';
import {
  ImpactPledgeService,
  buildSdgImpactMatrix,
  computeAnnualCo2eKg,
} from './impact-pledge.service.ts';

function createSamplePledge(
  overrides: Partial<ImpactPledgeRecord> = {}
): ImpactPledgeRecord {
  return {
    id: 1,
    userId: 100,
    resourceId: null,
    sdgNumber: 7,
    sdgTarget: 'Target 7.2',
    title: 'Solar workshop transition',
    actionCategory: 'Energy',
    metricValue: 1000,
    metricUnit: 'kWh/yr',
    annualCo2eKg: 410,
    status: 'planned',
    isPublic: true,
    verifiedAt: null,
    createdAt: new Date(),
    ...overrides,
  };
}

function createMockPledgeRepo(
  overrides: Partial<ImpactPledgeRepository> = {}
): ImpactPledgeRepository {
  return {
    listPublicPledges: vi.fn().mockResolvedValue([]),
    listPledgesByUser: vi.fn().mockResolvedValue([]),
    findPledgeById: vi.fn().mockResolvedValue(createSamplePledge()),
    createPledge: vi.fn().mockImplementation(async (input) =>
      createSamplePledge({
        ...input,
        id: 42,
      })
    ),
    updatePledgeStatus: vi.fn().mockImplementation(async (id, status, verifiedAt) =>
      createSamplePledge({ id, status, verifiedAt })
    ),
    deletePledge: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe('computeAnnualCo2eKg', () => {
  it('converts renewable kWh, cycling km, waste kg, and water liters accurately', () => {
    expect(computeAnnualCo2eKg(1000, 'kWh/yr')).toBe(410);
    expect(computeAnnualCo2eKg(500, 'km cycled/yr')).toBe(96);
    expect(computeAnnualCo2eKg(200, 'kg waste/yr')).toBe(290);
    expect(computeAnnualCo2eKg(10000, 'L water/yr')).toBe(18);
    expect(computeAnnualCo2eKg(20, 'hours/yr')).toBe(90);
    expect(computeAnnualCo2eKg(350, 'kg CO2e/yr')).toBe(350);
  });

  it('rejects non-positive and oversized quantities', () => {
    expect(() => computeAnnualCo2eKg(0, 'kWh/yr')).toThrow(ValidationError);
    expect(() => computeAnnualCo2eKg(-10, 'kWh/yr')).toThrow(ValidationError);
    expect(() => computeAnnualCo2eKg(10_000_001, 'kWh/yr')).toThrow(
      ValidationError
    );
  });
});

describe('ImpactPledgeService', () => {
  it('validates SDG bounds and target format before creating a pledge', async () => {
    const repo = createMockPledgeRepo();
    const service = new ImpactPledgeService(repo);

    await expect(
      service.createPledge({
        userId: 100,
        sdgNumber: 18,
        sdgTarget: 'Target 18.1',
        title: 'Invalid SDG number',
        actionCategory: 'Energy',
        metricValue: 100,
        metricUnit: 'kWh/yr',
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      service.createPledge({
        userId: 100,
        sdgNumber: 13,
        sdgTarget: 'Goal Thirteen',
        title: 'Invalid target formatting',
        actionCategory: 'Energy',
        metricValue: 100,
        metricUnit: 'kWh/yr',
      })
    ).rejects.toThrow(ValidationError);
  });

  it('creates a pledge with computed annual CO2e abatement', async () => {
    const repo = createMockPledgeRepo();
    const service = new ImpactPledgeService(repo);

    const pledge = await service.createPledge({
      userId: 100,
      sdgNumber: 12,
      sdgTarget: 'Target 12.5',
      title: 'Community tool repair cooperative',
      actionCategory: 'Circularity',
      metricValue: 200,
      metricUnit: 'kg waste/yr',
    });

    expect(pledge.annualCo2eKg).toBe(290);
    expect(pledge.status).toBe('planned');
  });

  it('records verifiedAt timestamp when transitioning to completed and enforces ownership', async () => {
    const repo = createMockPledgeRepo({
      findPledgeById: vi.fn().mockResolvedValue(createSamplePledge({ userId: 100 })),
    });
    const service = new ImpactPledgeService(repo);

    await expect(service.transitionStatus(999, 1, 'completed')).rejects.toThrow(
      ForbiddenError
    );

    const completed = await service.transitionStatus(100, 1, 'completed');
    expect(completed.status).toBe('completed');
    expect(completed.verifiedAt).toBeInstanceOf(Date);
  });

  it('throws NotFoundError when deleting a nonexistent pledge', async () => {
    const repo = createMockPledgeRepo({
      findPledgeById: vi.fn().mockResolvedValue(null),
    });
    const service = new ImpactPledgeService(repo);

    await expect(service.deletePledge(100, 404)).rejects.toThrow(NotFoundError);
  });
});

describe('buildSdgImpactMatrix', () => {
  it('aggregates reading counts and CO2e metrics across all 17 UN SDGs', () => {
    const readings: ReadingListEntryRecord[] = [
      {
        id: 1,
        userId: 1,
        resourceId: 1,
        status: 'completed',
        priority: 'essential',
        progressPercent: 100,
        notes: '',
        updatedAt: new Date(),
        createdAt: new Date(),
        resource: {
          id: 1,
          accessionCode: 'SDG-13-005',
          title: 'Climate Governance',
          author: 'Morales',
          publicationYear: 2025,
          sdgNumber: 13,
          sdgTarget: 'Target 13.2',
          resourceType: 'Policy Brief',
          readMinutes: 8,
          summary: '',
          keyTakeaway: '',
          sourceOrg: 'UNFCCC',
          imagePath: null,
        },
      },
    ];

    const pledges: ImpactPledgeRecord[] = [
      createSamplePledge({ sdgNumber: 13, annualCo2eKg: 500, status: 'completed' }),
      createSamplePledge({ sdgNumber: 7, annualCo2eKg: 410, status: 'active' }),
    ];

    const matrix = buildSdgImpactMatrix(readings, pledges);
    expect(matrix).toHaveLength(17);

    const sdg13 = matrix.find((c) => c.sdgNumber === 13);
    expect(sdg13).toEqual({
      sdgNumber: 13,
      readingCount: 1,
      completedReadingCount: 1,
      pledgeCount: 1,
      completedPledgeCount: 1,
      totalCo2eKg: 500,
    });

    const sdg7 = matrix.find((c) => c.sdgNumber === 7);
    expect(sdg7?.totalCo2eKg).toBe(410);
  });
});
