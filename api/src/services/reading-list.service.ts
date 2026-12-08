import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../errors.ts';
import type { ReadingListEntryRecord, ReadingListRepository } from '../types.ts';

export type ReadingStatus = 'to_read' | 'in_progress' | 'completed';
export type ReadingPriority = 'essential' | 'standard';

export interface CreateReadingEntryInput {
  userId: number;
  resourceId: number;
  status?: ReadingStatus;
  priority?: ReadingPriority;
  progressPercent?: number;
  notes?: string;
}

export interface UpdateReadingEntryInput {
  status?: ReadingStatus;
  priority?: ReadingPriority;
  progressPercent?: number;
  notes?: string;
}

const VALID_STATUSES: readonly ReadingStatus[] = [
  'to_read',
  'in_progress',
  'completed',
];
const VALID_PRIORITIES: readonly ReadingPriority[] = ['essential', 'standard'];

export function normalizeReadingState(
  requestedStatus: ReadingStatus | undefined,
  requestedProgress: number | undefined,
  currentStatus: ReadingStatus = 'to_read',
  currentProgress = 0
): { status: ReadingStatus; progressPercent: number } {
  const status = requestedStatus ?? currentStatus;
  if (!VALID_STATUSES.includes(status)) {
    throw new ValidationError('Invalid reading status.');
  }

  let progress =
    requestedProgress !== undefined ? requestedProgress : currentProgress;

  if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
    throw new ValidationError('Progress percentage must be between 0 and 100.');
  }
  progress = Math.round(progress);

  // If caller explicitly moves status to completed, progress becomes 100.
  if (requestedStatus === 'completed') {
    return { status: 'completed', progressPercent: 100 };
  }

  // If caller explicitly moves status back to to_read, progress resets to 0.
  if (requestedStatus === 'to_read' && requestedProgress === undefined) {
    return { status: 'to_read', progressPercent: 0 };
  }

  // If progress hits 100 via slider/input, automatically promote status to completed.
  if (progress === 100) {
    return { status: 'completed', progressPercent: 100 };
  }

  // If progress is > 0 and status was to_read, promote to in_progress.
  if (progress > 0 && status === 'to_read') {
    return { status: 'in_progress', progressPercent: progress };
  }

  // If explicitly in_progress with 0% so far, start at 10% for clear visual progress.
  if (requestedStatus === 'in_progress' && progress === 0) {
    return { status: 'in_progress', progressPercent: 10 };
  }

  return { status, progressPercent: progress };
}

export class ReadingListService {
  private readonly repo: ReadingListRepository;

  constructor(repo: ReadingListRepository) {
    this.repo = repo;
  }

  async listForUser(userId: number): Promise<ReadingListEntryRecord[]> {
    return this.repo.listEntriesByUser(userId);
  }

  async addEntry(input: CreateReadingEntryInput): Promise<ReadingListEntryRecord> {
    if (!Number.isInteger(input.resourceId) || input.resourceId <= 0) {
      throw new ValidationError('A valid resource ID is required.');
    }

    const priority = input.priority ?? 'standard';
    if (!VALID_PRIORITIES.includes(priority)) {
      throw new ValidationError('Invalid priority level.');
    }

    const resource = await this.repo.findResourceById(input.resourceId);
    if (!resource) {
      throw new NotFoundError('Referenced SDG publication does not exist.');
    }

    const existing = await this.repo.findEntryByUserAndResource(
      input.userId,
      input.resourceId
    );
    if (existing) {
      throw new ConflictError(
        'This publication is already saved in your reading list.'
      );
    }

    const normalized = normalizeReadingState(
      input.status ?? 'to_read',
      input.progressPercent
    );
    const notes = (input.notes ?? '').trim().slice(0, 2000);

    return this.repo.createEntry({
      userId: input.userId,
      resourceId: input.resourceId,
      status: normalized.status,
      priority,
      progressPercent: normalized.progressPercent,
      notes,
    });
  }

  async updateEntry(
    userId: number,
    entryId: number,
    patch: UpdateReadingEntryInput
  ): Promise<ReadingListEntryRecord> {
    const existing = await this.repo.findEntryById(entryId);
    if (!existing) {
      throw new NotFoundError('Reading list entry not found.');
    }
    if (existing.userId !== userId) {
      throw new ForbiddenError();
    }

    if (patch.priority !== undefined && !VALID_PRIORITIES.includes(patch.priority)) {
      throw new ValidationError('Invalid priority level.');
    }

    const normalized = normalizeReadingState(
      patch.status,
      patch.progressPercent,
      existing.status as ReadingStatus,
      existing.progressPercent
    );

    const sanitizedNotes =
      patch.notes !== undefined
        ? patch.notes.trim().slice(0, 2000)
        : existing.notes;

    return this.repo.updateEntry(entryId, {
      status: normalized.status,
      priority: patch.priority ?? existing.priority,
      progressPercent: normalized.progressPercent,
      notes: sanitizedNotes,
    });
  }

  async removeEntry(userId: number, entryId: number): Promise<void> {
    const existing = await this.repo.findEntryById(entryId);
    if (!existing) {
      throw new NotFoundError('Reading list entry not found.');
    }
    if (existing.userId !== userId) {
      throw new ForbiddenError();
    }
    await this.repo.deleteEntry(entryId);
  }
}
