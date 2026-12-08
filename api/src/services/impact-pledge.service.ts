import { ForbiddenError, NotFoundError, ValidationError } from '../errors.ts';
import type {
  ImpactPledgeRecord,
  ImpactPledgeRepository,
  ReadingListEntryRecord,
} from '../types.ts';

export type PledgeStatus = 'planned' | 'active' | 'completed';
export type ActionCategory =
  | 'Energy'
  | 'Mobility'
  | 'Circularity'
  | 'Watershed'
  | 'Education';

export type MetricUnit =
  | 'kg CO2e/yr'
  | 'kWh/yr'
  | 'L water/yr'
  | 'km cycled/yr'
  | 'kg waste/yr'
  | 'hours/yr';

export interface CreatePledgeInput {
  userId: number;
  resourceId?: number | null;
  sdgNumber: number;
  sdgTarget: string;
  title: string;
  actionCategory: ActionCategory;
  metricValue: number;
  metricUnit: MetricUnit;
  isPublic?: boolean;
}

const VALID_CATEGORIES: readonly ActionCategory[] = [
  'Energy',
  'Mobility',
  'Circularity',
  'Watershed',
  'Education',
];

const VALID_UNITS: readonly MetricUnit[] = [
  'kg CO2e/yr',
  'kWh/yr',
  'L water/yr',
  'km cycled/yr',
  'kg waste/yr',
  'hours/yr',
];

const TRANSITIONS: Record<PledgeStatus, readonly PledgeStatus[]> = {
  planned: ['active', 'completed'],
  active: ['completed', 'planned'],
  completed: ['active'],
};

/**
 * Converts a quantified pledge metric into estimated annual CO2e reduction (kg CO2e/yr)
 * using standardized sustainability conversion factors:
 * - kWh/yr clean energy shift: 0.41 kg CO2e/kWh (global grid average)
 * - km cycled/yr modal shift from passenger vehicle: 0.192 kg CO2e/km
 * - kg waste/yr landfill diversion & circular reuse: 1.45 kg CO2e/kg
 * - L water/yr municipal treatment & heating conservation: 0.0018 kg CO2e/L
 * - hours/yr community literacy / policy advocacy: 4.5 kg CO2e/hour multiplier
 * - kg CO2e/yr direct emissions abatement: 1.0x
 */
export function computeAnnualCo2eKg(
  metricValue: number,
  metricUnit: MetricUnit
): number {
  if (!Number.isFinite(metricValue) || metricValue <= 0 || metricValue > 10_000_000) {
    throw new ValidationError(
      'Pledge target quantity must be between 1 and 10,000,000.'
    );
  }

  switch (metricUnit) {
    case 'kg CO2e/yr':
      return Math.round(metricValue);
    case 'kWh/yr':
      return Math.round(metricValue * 0.41);
    case 'km cycled/yr':
      return Math.round(metricValue * 0.192);
    case 'kg waste/yr':
      return Math.round(metricValue * 1.45);
    case 'L water/yr':
      return Math.max(1, Math.round(metricValue * 0.0018));
    case 'hours/yr':
      return Math.round(metricValue * 4.5);
    default:
      throw new ValidationError('Unsupported measurement unit.');
  }
}

export interface SdgGoalSummary {
  sdgNumber: number;
  readingCount: number;
  completedReadingCount: number;
  pledgeCount: number;
  completedPledgeCount: number;
  totalCo2eKg: number;
}

export function buildSdgImpactMatrix(
  readingEntries: ReadingListEntryRecord[],
  pledges: ImpactPledgeRecord[]
): SdgGoalSummary[] {
  const matrix = new Map<number, SdgGoalSummary>();
  for (let sdg = 1; sdg <= 17; sdg += 1) {
    matrix.set(sdg, {
      sdgNumber: sdg,
      readingCount: 0,
      completedReadingCount: 0,
      pledgeCount: 0,
      completedPledgeCount: 0,
      totalCo2eKg: 0,
    });
  }

  for (const entry of readingEntries) {
    const sdg = entry.resource?.sdgNumber;
    if (sdg && matrix.has(sdg)) {
      const cell = matrix.get(sdg)!;
      cell.readingCount += 1;
      if (entry.status === 'completed') {
        cell.completedReadingCount += 1;
      }
    }
  }

  for (const pledge of pledges) {
    if (matrix.has(pledge.sdgNumber)) {
      const cell = matrix.get(pledge.sdgNumber)!;
      cell.pledgeCount += 1;
      if (pledge.status === 'completed') {
        cell.completedPledgeCount += 1;
      }
      cell.totalCo2eKg += pledge.annualCo2eKg;
    }
  }

  return Array.from(matrix.values());
}

export class ImpactPledgeService {
  private readonly repo: ImpactPledgeRepository;

  constructor(repo: ImpactPledgeRepository) {
    this.repo = repo;
  }

  async listPublic(): Promise<ImpactPledgeRecord[]> {
    return this.repo.listPublicPledges(30);
  }

  async listForUser(userId: number): Promise<ImpactPledgeRecord[]> {
    return this.repo.listPledgesByUser(userId);
  }

  async createPledge(input: CreatePledgeInput): Promise<ImpactPledgeRecord> {
    if (!Number.isInteger(input.sdgNumber) || input.sdgNumber < 1 || input.sdgNumber > 17) {
      throw new ValidationError('SDG number must be between 1 and 17.');
    }

    const title = input.title.trim();
    if (title.length < 4 || title.length > 160) {
      throw new ValidationError('Pledge title must be between 4 and 160 characters.');
    }

    const sdgTarget = input.sdgTarget.trim();
    if (!/^Target\s+\d{1,2}\.(\d+|[a-c])$/i.test(sdgTarget)) {
      throw new ValidationError(
        'SDG target must follow the format "Target X.Y" (e.g., Target 13.2).'
      );
    }

    if (!VALID_CATEGORIES.includes(input.actionCategory)) {
      throw new ValidationError('Invalid action category.');
    }

    if (!VALID_UNITS.includes(input.metricUnit)) {
      throw new ValidationError('Invalid metric unit.');
    }

    const cleanMetricValue = Math.round(input.metricValue);
    const annualCo2eKg = computeAnnualCo2eKg(cleanMetricValue, input.metricUnit);

    return this.repo.createPledge({
      userId: input.userId,
      resourceId: input.resourceId ?? null,
      sdgNumber: input.sdgNumber,
      sdgTarget,
      title,
      actionCategory: input.actionCategory,
      metricValue: cleanMetricValue,
      metricUnit: input.metricUnit,
      annualCo2eKg,
      status: 'planned',
      isPublic: input.isPublic ?? true,
    });
  }

  async transitionStatus(
    userId: number,
    pledgeId: number,
    nextStatus: PledgeStatus
  ): Promise<ImpactPledgeRecord> {
    const existing = await this.repo.findPledgeById(pledgeId);
    if (!existing) {
      throw new NotFoundError('Impact pledge not found.');
    }
    if (existing.userId !== userId) {
      throw new ForbiddenError();
    }

    const currentStatus = existing.status as PledgeStatus;
    if (currentStatus === nextStatus) {
      return existing;
    }

    const allowed = TRANSITIONS[currentStatus] ?? [];
    if (!allowed.includes(nextStatus)) {
      throw new ValidationError(
        `Cannot transition pledge from ${currentStatus} to ${nextStatus}.`
      );
    }

    const verifiedAt = nextStatus === 'completed' ? new Date() : null;
    return this.repo.updatePledgeStatus(pledgeId, nextStatus, verifiedAt);
  }

  async deletePledge(userId: number, pledgeId: number): Promise<void> {
    const existing = await this.repo.findPledgeById(pledgeId);
    if (!existing) {
      throw new NotFoundError('Impact pledge not found.');
    }
    if (existing.userId !== userId) {
      throw new ForbiddenError();
    }
    await this.repo.deletePledge(pledgeId);
  }
}
