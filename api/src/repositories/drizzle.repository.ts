import { and, desc, eq, ilike, or } from 'drizzle-orm';
import { db } from '../../../src/db/index.ts';
import {
  impactPledges,
  readingListEntries,
  resources,
  users,
} from '../../../src/db/schema.ts';
import type {
  CatalogFilter,
  CatalogRepository,
  ImpactPledgeRecord,
  ImpactPledgeRepository,
  ReadingListEntryRecord,
  ReadingListRepository,
  ResourceRecord,
} from '../types.ts';

const SEED_RESOURCES = [
  {
    accessionCode: 'SDG-11-001',
    title: 'Mass-Timber Civic Infrastructure and Net-Zero Urban Densification',
    author: 'Dr. Helena Lindqvist & Nordic Urban Lab',
    publicationYear: 2025,
    sdgNumber: 11,
    sdgTarget: 'Target 11.6',
    resourceType: 'Monograph',
    readMinutes: 14,
    summary:
      'Comparative lifecycle assessment of cross-laminated timber civic hubs across twelve European municipalities, measuring embodied carbon displacement against reinforced concrete baselines.',
    keyTakeaway:
      'Replacing concrete structural frames with certified mass timber cuts upfront building embodied emissions by 42% while cutting construction schedules by 28%.',
    sourceOrg: 'UN-Habitat Urban Policy Archive',
    imagePath: '/src/assets/images/hero_sdg_archive_1796736708898.jpg',
  },
  {
    accessionCode: 'SDG-07-002',
    title: 'North Sea Offshore Wind Integration and Grid Storage Flexibility',
    author: 'Marek Kowalski & European Energy Transition Panel',
    publicationYear: 2026,
    sdgNumber: 7,
    sdgTarget: 'Target 7.2',
    resourceType: 'Field Study',
    readMinutes: 11,
    summary:
      'Operational telemetry from 14 GW of offshore wind interconnectors paired with utility-scale lithium-iron-phosphate balancing reserves and cross-border transmission.',
    keyTakeaway:
      'Co-locating 4-hour storage buffers with offshore wind terminals reduces curtailment losses from 11.4% to under 2.1% annually.',
    sourceOrg: 'International Renewable Energy Observatory',
    imagePath: '/src/assets/images/sdg_climate_energy_1796736709388.jpg',
  },
  {
    accessionCode: 'SDG-06-003',
    title: 'Terraced Wetland Restoration for Municipal Watershed Resilience',
    author: 'Prof. Amara Okafor & Basin Hydrology Consortium',
    publicationYear: 2025,
    sdgNumber: 6,
    sdgTarget: 'Target 6.6',
    resourceType: 'Policy Brief',
    readMinutes: 9,
    summary:
      'Longitudinal hydrological monitoring of restored riparian terraces showing dramatic reductions in nitrate runoff, storm-surge peak flow, and downstream treatment chemical demand.',
    keyTakeaway:
      'Restoring 18% of headwater wetland acreage reduces municipal water treatment energy demand by 26% during seasonal flood events.',
    sourceOrg: 'UN-Water Global Synthesis Series',
    imagePath: '/src/assets/images/sdg_water_biodiversity_1796736710365.jpg',
  },
  {
    accessionCode: 'SDG-12-004',
    title: 'Modal Shift Corridors: Transit-Oriented Libraries and Circular Goods Hubs',
    author: 'Kenji Takahashi & Civic Mobility Institute',
    publicationYear: 2026,
    sdgNumber: 12,
    sdgTarget: 'Target 12.5',
    resourceType: 'Report',
    readMinutes: 12,
    summary:
      'An empirical evaluation of combining public libraries, tool-lending archives, and protected cycle-tram interchanges inside neighborhood civic plazas.',
    keyTakeaway:
      'Co-locating repair libraries at light-rail stations doubled neighborhood tool reuse rates and displaced 1.4 million private vehicle kilometers per district yearly.',
    sourceOrg: 'UNEP Circular Cities Coalition',
    imagePath: '/src/assets/images/sdg_circular_cities_1796736710234.jpg',
  },
  {
    accessionCode: 'SDG-13-005',
    title: 'Sub-National Carbon Budgets and Municipal Procurement Standards',
    author: 'Elena Morales & Climate Governance Lab',
    publicationYear: 2025,
    sdgNumber: 13,
    sdgTarget: 'Target 13.2',
    resourceType: 'Policy Brief',
    readMinutes: 8,
    summary:
      'Framework for binding municipal green procurement clauses across steel, asphalt, and public fleet electrification contracts without expanding capital budgets.',
    keyTakeaway:
      'Shadow carbon pricing of EUR 95/tCO2e in public tenders shifts contractor material sourcing within two procurement cycles.',
    sourceOrg: 'UNFCCC Local Action Network',
    imagePath: null,
  },
  {
    accessionCode: 'SDG-04-006',
    title: 'Open Climate Literacy Curricula in Secondary STEM Classrooms',
    author: 'Dr. Priya Nair & Global Education Futures',
    publicationYear: 2025,
    sdgNumber: 4,
    sdgTarget: 'Target 4.7',
    resourceType: 'Report',
    readMinutes: 10,
    summary:
      'Multi-country assessment of project-based sustainability modules across 140 public secondary schools, measuring student systems-thinking mastery and civic agency.',
    keyTakeaway:
      'Hands-on local watershed and energy auditing projects improve STEM retention by 19% among first-generation learners.',
    sourceOrg: 'UNESCO Education for Sustainable Development',
    imagePath: null,
  },
  {
    accessionCode: 'SDG-15-007',
    title: 'Agroforestry Buffer Zones and Pollinator Corridor Connectivity',
    author: 'Tomasz Zielinski & Boreal Ecology Center',
    publicationYear: 2024,
    sdgNumber: 15,
    sdgTarget: 'Target 15.1',
    resourceType: 'Field Study',
    readMinutes: 13,
    summary:
      'Five-year field study across 64 mixed-crop farms quantifying soil organic carbon accrual and native pollinator richness when 8% of acreage is planted as hedgerow corridors.',
    keyTakeaway:
      'Hedgerow connectivity increased adjacent crop pollination yields by 16% while sequestering 3.2 tonnes CO2e per hectare annually.',
    sourceOrg: 'FAO Terrestrial Ecosystems Archive',
    imagePath: null,
  },
  {
    accessionCode: 'SDG-14-008',
    title: 'Kelp Mariculture and Coastal Blue Carbon Accounting Protocols',
    author: 'Dr. Soren Halvorsen & Marine Commons Group',
    publicationYear: 2026,
    sdgNumber: 14,
    sdgTarget: 'Target 14.2',
    resourceType: 'Monograph',
    readMinutes: 15,
    summary:
      'Standardized measurement protocols for nitrogen uptake, ocean de-acidification buffering, and durable deep-sediment carbon export in temperate kelp farms.',
    keyTakeaway:
      'Integrated multi-trophic aquaculture absorbs up to 65% of excess coastal nitrogen runoff while generating regenerative bio-packaging feedstocks.',
    sourceOrg: 'IOC-UNESCO Ocean Decade Archive',
    imagePath: null,
  },
  {
    accessionCode: 'SDG-09-009',
    title: 'Industrial Heat Pumps and Low-Carbon District Thermal Networks',
    author: 'Lukas Weber & Fraunhofer Process Collective',
    publicationYear: 2025,
    sdgNumber: 9,
    sdgTarget: 'Target 9.4',
    resourceType: 'Report',
    readMinutes: 10,
    summary:
      'Engineering and economic analysis of 140C high-temperature industrial heat pumps recovering waste thermal energy from food processing and paper mills.',
    keyTakeaway:
      'Industrial waste-heat recovery achieves a 3.4 coefficient of performance, cutting natural gas boiler demand by 71% with a 3.8-year payback.',
    sourceOrg: 'UNIDO Clean Industry Digest',
    imagePath: null,
  },
  {
    accessionCode: 'SDG-02-010',
    title: 'Cold-Chain Solar Microgrids for Smallholder Post-Harvest Preservation',
    author: 'Grace Mensah & Sahel Agritech Cooperative',
    publicationYear: 2026,
    sdgNumber: 2,
    sdgTarget: 'Target 2.3',
    resourceType: 'Field Study',
    readMinutes: 9,
    summary:
      'Deployment outcomes from 32 pay-per-crate solar cold-storage rooms serving rural horticulture cooperatives, dramatically curbing spoilage before market transport.',
    keyTakeaway:
      'Shared solar cooling cut post-harvest tomato and leafy-green spoilage from 38% to 7% and raised smallholder net seasonal income by 31%.',
    sourceOrg: 'IFAD Rural Resilience Library',
    imagePath: null,
  },
];

export class DrizzleCatalogRepository implements CatalogRepository {
  private seeded = false;

  async ensureSeeded(): Promise<void> {
    if (this.seeded) return;
    try {
      const existing = await db.select({ id: resources.id }).from(resources).limit(1);
      if (existing.length === 0) {
        await db.insert(resources).values(SEED_RESOURCES).onConflictDoNothing();
      }
      this.seeded = true;
    } catch (error) {
      console.error('Failed to ensure SDG resources seed:', error);
      throw new Error('Unable to load SDG resource archive.', { cause: error });
    }
  }

  async listResources(filter?: CatalogFilter): Promise<ResourceRecord[]> {
    try {
      const conditions = [];
      if (filter?.sdgNumber && Number.isInteger(filter.sdgNumber)) {
        conditions.push(eq(resources.sdgNumber, filter.sdgNumber));
      }
      if (filter?.resourceType && filter.resourceType !== 'All') {
        conditions.push(eq(resources.resourceType, filter.resourceType));
      }
      if (filter?.search && filter.search.trim().length > 0) {
        const pattern = `%${filter.search.trim()}%`;
        conditions.push(
          or(
            ilike(resources.title, pattern),
            ilike(resources.author, pattern),
            ilike(resources.summary, pattern),
            ilike(resources.sdgTarget, pattern)
          )
        );
      }

      const query =
        conditions.length > 0
          ? db
              .select()
              .from(resources)
              .where(and(...conditions))
              .orderBy(resources.id)
          : db.select().from(resources).orderBy(resources.id);

      return await query;
    } catch (error) {
      console.error('Failed to list SDG resources:', error);
      throw new Error('Unable to query SDG resource catalog.', { cause: error });
    }
  }

  async findResourceById(id: number): Promise<ResourceRecord | null> {
    try {
      const rows = await db
        .select()
        .from(resources)
        .where(eq(resources.id, id))
        .limit(1);
      return rows[0] ?? null;
    } catch (error) {
      console.error('Failed to fetch resource by ID:', error);
      throw new Error('Unable to fetch SDG resource.', { cause: error });
    }
  }
}

export class DrizzleReadingListRepository implements ReadingListRepository {
  async findResourceById(resourceId: number): Promise<ResourceRecord | null> {
    try {
      const rows = await db
        .select()
        .from(resources)
        .where(eq(resources.id, resourceId))
        .limit(1);
      return rows[0] ?? null;
    } catch (error) {
      console.error('Error finding resource:', error);
      throw new Error('Unable to verify publication.', { cause: error });
    }
  }

  async findEntryByUserAndResource(
    userId: number,
    resourceId: number
  ): Promise<ReadingListEntryRecord | null> {
    try {
      const rows = await db
        .select()
        .from(readingListEntries)
        .where(
          and(
            eq(readingListEntries.userId, userId),
            eq(readingListEntries.resourceId, resourceId)
          )
        )
        .limit(1);
      return rows[0] ?? null;
    } catch (error) {
      console.error('Error checking reading list entry:', error);
      throw new Error('Unable to check reading list.', { cause: error });
    }
  }

  async findEntryById(entryId: number): Promise<ReadingListEntryRecord | null> {
    try {
      const rows = await db
        .select()
        .from(readingListEntries)
        .where(eq(readingListEntries.id, entryId))
        .limit(1);
      return rows[0] ?? null;
    } catch (error) {
      console.error('Error finding reading list entry:', error);
      throw new Error('Unable to load reading list entry.', { cause: error });
    }
  }

  async listEntriesByUser(userId: number): Promise<ReadingListEntryRecord[]> {
    try {
      const rows = await db
        .select({
          entry: readingListEntries,
          resource: resources,
        })
        .from(readingListEntries)
        .innerJoin(resources, eq(readingListEntries.resourceId, resources.id))
        .where(eq(readingListEntries.userId, userId))
        .orderBy(desc(readingListEntries.updatedAt));

      return rows.map((row) => ({
        ...row.entry,
        resource: row.resource,
      }));
    } catch (error) {
      console.error('Error listing user reading list:', error);
      throw new Error('Unable to load your reading list.', { cause: error });
    }
  }

  async createEntry(input: {
    userId: number;
    resourceId: number;
    status: string;
    priority: string;
    progressPercent: number;
    notes: string;
  }): Promise<ReadingListEntryRecord> {
    try {
      const [inserted] = await db
        .insert(readingListEntries)
        .values({
          userId: input.userId,
          resourceId: input.resourceId,
          status: input.status,
          priority: input.priority,
          progressPercent: input.progressPercent,
          notes: input.notes,
        })
        .returning();

      const resource = await this.findResourceById(input.resourceId);
      return {
        ...inserted,
        resource: resource ?? undefined,
      };
    } catch (error) {
      console.error('Error creating reading list entry:', error);
      throw new Error('Unable to save publication to reading list.', {
        cause: error,
      });
    }
  }

  async updateEntry(
    entryId: number,
    patch: {
      status?: string;
      priority?: string;
      progressPercent?: number;
      notes?: string;
    }
  ): Promise<ReadingListEntryRecord> {
    try {
      const [updated] = await db
        .update(readingListEntries)
        .set({
          ...patch,
          updatedAt: new Date(),
        })
        .where(eq(readingListEntries.id, entryId))
        .returning();

      const resource = await this.findResourceById(updated.resourceId);
      return {
        ...updated,
        resource: resource ?? undefined,
      };
    } catch (error) {
      console.error('Error updating reading list entry:', error);
      throw new Error('Unable to update reading list entry.', { cause: error });
    }
  }

  async deleteEntry(entryId: number): Promise<void> {
    try {
      await db
        .delete(readingListEntries)
        .where(eq(readingListEntries.id, entryId));
    } catch (error) {
      console.error('Error deleting reading list entry:', error);
      throw new Error('Unable to remove reading list entry.', { cause: error });
    }
  }
}

export class DrizzleImpactPledgeRepository implements ImpactPledgeRepository {
  async listPublicPledges(limit = 30): Promise<ImpactPledgeRecord[]> {
    try {
      const rows = await db
        .select({
          pledge: impactPledges,
          authorName: users.displayName,
        })
        .from(impactPledges)
        .innerJoin(users, eq(impactPledges.userId, users.id))
        .where(eq(impactPledges.isPublic, true))
        .orderBy(desc(impactPledges.createdAt))
        .limit(limit);

      return rows.map((row) => ({
        ...row.pledge,
        authorName: row.authorName,
      }));
    } catch (error) {
      console.error('Error listing public pledges:', error);
      throw new Error('Unable to load community pledges.', { cause: error });
    }
  }

  async listPledgesByUser(userId: number): Promise<ImpactPledgeRecord[]> {
    try {
      return await db
        .select()
        .from(impactPledges)
        .where(eq(impactPledges.userId, userId))
        .orderBy(desc(impactPledges.createdAt));
    } catch (error) {
      console.error('Error listing user pledges:', error);
      throw new Error('Unable to load your pledges.', { cause: error });
    }
  }

  async findPledgeById(pledgeId: number): Promise<ImpactPledgeRecord | null> {
    try {
      const rows = await db
        .select()
        .from(impactPledges)
        .where(eq(impactPledges.id, pledgeId))
        .limit(1);
      return rows[0] ?? null;
    } catch (error) {
      console.error('Error finding pledge:', error);
      throw new Error('Unable to load impact pledge.', { cause: error });
    }
  }

  async createPledge(input: {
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
  }): Promise<ImpactPledgeRecord> {
    try {
      const [inserted] = await db
        .insert(impactPledges)
        .values(input)
        .returning();
      return inserted;
    } catch (error) {
      console.error('Error creating impact pledge:', error);
      throw new Error('Unable to commit impact pledge.', { cause: error });
    }
  }

  async updatePledgeStatus(
    pledgeId: number,
    status: string,
    verifiedAt: Date | null
  ): Promise<ImpactPledgeRecord> {
    try {
      const [updated] = await db
        .update(impactPledges)
        .set({ status, verifiedAt })
        .where(eq(impactPledges.id, pledgeId))
        .returning();
      return updated;
    } catch (error) {
      console.error('Error updating pledge status:', error);
      throw new Error('Unable to update pledge status.', { cause: error });
    }
  }

  async deletePledge(pledgeId: number): Promise<void> {
    try {
      await db.delete(impactPledges).where(eq(impactPledges.id, pledgeId));
    } catch (error) {
      console.error('Error deleting pledge:', error);
      throw new Error('Unable to delete impact pledge.', { cause: error });
    }
  }
}
