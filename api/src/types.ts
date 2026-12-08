export interface ResourceRecord {
  id: number;
  accessionCode: string;
  title: string;
  author: string;
  publicationYear: number;
  sdgNumber: number;
  sdgTarget: string;
  resourceType: string;
  readMinutes: number;
  summary: string;
  keyTakeaway: string;
  sourceOrg: string;
  imagePath: string | null;
}

export interface ReadingListEntryRecord {
  id: number;
  userId: number;
  resourceId: number;
  status: string;
  priority: string;
  progressPercent: number;
  notes: string;
  updatedAt: Date;
  createdAt: Date;
  resource?: ResourceRecord;
}

export interface ImpactPledgeRecord {
  id: number;
  userId: number;
  resourceId: number | null;
  sdgNumber: number;
  sdgTarget: string;
  title: string;
  actionCategory: string;
  metricValue: number;
  metricUnit: string;
  annualCo2eKg: number;
  status: string;
  isPublic: boolean;
  verifiedAt: Date | null;
  createdAt: Date;
  authorName?: string;
}

export interface CatalogFilter {
  sdgNumber?: number;
  resourceType?: string;
  search?: string;
}

export interface ReadingListRepository {
  findResourceById(resourceId: number): Promise<ResourceRecord | null>;
  findEntryByUserAndResource(
    userId: number,
    resourceId: number
  ): Promise<ReadingListEntryRecord | null>;
  findEntryById(entryId: number): Promise<ReadingListEntryRecord | null>;
  listEntriesByUser(userId: number): Promise<ReadingListEntryRecord[]>;
  createEntry(input: {
    userId: number;
    resourceId: number;
    status: string;
    priority: string;
    progressPercent: number;
    notes: string;
  }): Promise<ReadingListEntryRecord>;
  updateEntry(
    entryId: number,
    patch: {
      status?: string;
      priority?: string;
      progressPercent?: number;
      notes?: string;
    }
  ): Promise<ReadingListEntryRecord>;
  deleteEntry(entryId: number): Promise<void>;
}

export interface ImpactPledgeRepository {
  listPublicPledges(limit?: number): Promise<ImpactPledgeRecord[]>;
  listPledgesByUser(userId: number): Promise<ImpactPledgeRecord[]>;
  findPledgeById(pledgeId: number): Promise<ImpactPledgeRecord | null>;
  createPledge(input: {
    userId: number;
    resourceId: number | null;
    sdgNumber: number;
    sdgTarget: string;
    title: string;
    actionCategory: string;
    metricValue: number;
    metricUnit: string;
    annualCo2eKg: number;
    status: string;
    isPublic: boolean;
  }): Promise<ImpactPledgeRecord>;
  updatePledgeStatus(
    pledgeId: number,
    status: string,
    verifiedAt: Date | null
  ): Promise<ImpactPledgeRecord>;
  deletePledge(pledgeId: number): Promise<void>;
}

export interface CatalogRepository {
  ensureSeeded(): Promise<void>;
  listResources(filter?: CatalogFilter): Promise<ResourceRecord[]>;
  findResourceById(id: number): Promise<ResourceRecord | null>;
}
