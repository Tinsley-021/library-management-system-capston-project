import { describe, expect, it, vi } from 'vitest';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../errors.ts';
import type {
  ReadingListEntryRecord,
  ReadingListRepository,
  ResourceRecord,
} from '../types.ts';
import {
  ReadingListService,
  normalizeReadingState,
} from './reading-list.service.ts';

function createSampleResource(id = 1): ResourceRecord {
  return {
    id,
    accessionCode: 'SDG-13-005',
    title: 'Sub-National Carbon Budgets',
    author: 'Elena Morales',
    publicationYear: 2025,
    sdgNumber: 13,
    sdgTarget: 'Target 13.2',
    resourceType: 'Policy Brief',
    readMinutes: 8,
    summary: 'Carbon budgeting framework.',
    keyTakeaway: 'Shadow carbon pricing shifts tenders.',
    sourceOrg: 'UNFCCC',
    imagePath: null,
  };
}

function createSampleEntry(
  overrides: Partial<ReadingListEntryRecord> = {}
): ReadingListEntryRecord {
  return {
    id: 10,
    userId: 100,
    resourceId: 1,
    status: 'to_read',
    priority: 'standard',
    progressPercent: 0,
    notes: '',
    updatedAt: new Date(),
    createdAt: new Date(),
    resource: createSampleResource(1),
    ...overrides,
  };
}

function createMockRepo(
  overrides: Partial<ReadingListRepository> = {}
): ReadingListRepository {
  return {
    findResourceById: vi.fn().mockResolvedValue(createSampleResource(1)),
    findEntryByUserAndResource: vi.fn().mockResolvedValue(null),
    findEntryById: vi.fn().mockResolvedValue(createSampleEntry()),
    listEntriesByUser: vi.fn().mockResolvedValue([]),
    createEntry: vi.fn().mockImplementation(async (input) =>
      createSampleEntry({
        userId: input.userId,
        resourceId: input.resourceId,
        status: input.status,
        priority: input.priority,
        progressPercent: input.progressPercent,
        notes: input.notes,
      })
    ),
    updateEntry: vi.fn().mockImplementation(async (_id, patch) =>
      createSampleEntry({
        status: patch.status ?? 'to_read',
        priority: patch.priority ?? 'standard',
        progressPercent: patch.progressPercent ?? 0,
        notes: patch.notes ?? '',
      })
    ),
    deleteEntry: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe('normalizeReadingState', () => {
  it('promotes status to completed when progress reaches 100%', () => {
    expect(normalizeReadingState('in_progress', 100)).toEqual({
      status: 'completed',
      progressPercent: 100,
    });
  });

  it('forces progress to 100% when status is set to completed', () => {
    expect(normalizeReadingState('completed', 40)).toEqual({
      status: 'completed',
      progressPercent: 100,
    });
  });

  it('resets progress to 0% when status moves to to_read without explicit progress', () => {
    expect(normalizeReadingState('to_read', undefined, 'in_progress', 50)).toEqual({
      status: 'to_read',
      progressPercent: 0,
    });
  });

  it('promotes to_read to in_progress when progress becomes positive', () => {
    expect(normalizeReadingState(undefined, 30, 'to_read', 0)).toEqual({
      status: 'in_progress',
      progressPercent: 30,
    });
  });

  it('rejects out-of-range progress values', () => {
    expect(() => normalizeReadingState('in_progress', 120)).toThrow(ValidationError);
    expect(() => normalizeReadingState('in_progress', -5)).toThrow(ValidationError);
  });
});

describe('ReadingListService', () => {
  it('creates a normalized entry when resource exists and is not duplicated', async () => {
    const repo = createMockRepo();
    const service = new ReadingListService(repo);

    const entry = await service.addEntry({
      userId: 100,
      resourceId: 1,
      priority: 'essential',
      notes: '  Review municipal tender appendix.  ',
    });

    expect(entry.status).toBe('to_read');
    expect(entry.progressPercent).toBe(0);
    expect(entry.priority).toBe('essential');
    expect(entry.notes).toBe('Review municipal tender appendix.');
    expect(repo.createEntry).toHaveBeenCalledOnce();
  });

  it('throws NotFoundError when referenced SDG publication does not exist', async () => {
    const repo = createMockRepo({
      findResourceById: vi.fn().mockResolvedValue(null),
    });
    const service = new ReadingListService(repo);

    await expect(
      service.addEntry({ userId: 100, resourceId: 999 })
    ).rejects.toThrow(NotFoundError);
  });

  it('throws ConflictError when publication is already saved by the user', async () => {
    const repo = createMockRepo({
      findEntryByUserAndResource: vi.fn().mockResolvedValue(createSampleEntry()),
    });
    const service = new ReadingListService(repo);

    await expect(
      service.addEntry({ userId: 100, resourceId: 1 })
    ).rejects.toThrow(ConflictError);
  });

  it('throws ForbiddenError when another user attempts to update an entry', async () => {
    const repo = createMockRepo({
      findEntryById: vi.fn().mockResolvedValue(createSampleEntry({ userId: 100 })),
    });
    const service = new ReadingListService(repo);

    await expect(
      service.updateEntry(202, 10, { status: 'completed' })
    ).rejects.toThrow(ForbiddenError);
  });

  it('throws ForbiddenError when another user attempts to delete an entry', async () => {
    const repo = createMockRepo({
      findEntryById: vi.fn().mockResolvedValue(createSampleEntry({ userId: 100 })),
    });
    const service = new ReadingListService(repo);

    await expect(service.removeEntry(202, 10)).rejects.toThrow(ForbiddenError);
  });
});
