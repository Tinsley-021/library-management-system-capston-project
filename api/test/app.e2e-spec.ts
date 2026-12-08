import type { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import type {
  CatalogFilter,
  CatalogRepository,
  ImpactPledgeRecord,
  ImpactPledgeRepository,
  ReadingListEntryRecord,
  ReadingListRepository,
  ResourceRecord,
} from '../src/types.ts';

class InMemoryTestHarness {
  resources: ResourceRecord[] = [
    {
      id: 1,
      accessionCode: 'SDG-11-001',
      title: 'Mass-Timber Civic Infrastructure',
      author: 'Dr. Helena Lindqvist',
      publicationYear: 2025,
      sdgNumber: 11,
      sdgTarget: 'Target 11.6',
      resourceType: 'Monograph',
      readMinutes: 14,
      summary: 'Lifecycle assessment of timber civic buildings.',
      keyTakeaway: 'Cuts embodied emissions by 42%.',
      sourceOrg: 'UN-Habitat',
      imagePath: null,
    },
    {
      id: 2,
      accessionCode: 'SDG-07-002',
      title: 'North Sea Offshore Wind Integration',
      author: 'Marek Kowalski',
      publicationYear: 2026,
      sdgNumber: 7,
      sdgTarget: 'Target 7.2',
      resourceType: 'Field Study',
      readMinutes: 11,
      summary: 'Offshore wind telemetry and grid storage.',
      keyTakeaway: 'Reduces curtailment below 2.1%.',
      sourceOrg: 'IRENA',
      imagePath: null,
    },
  ];

  entries: ReadingListEntryRecord[] = [];
  pledges: ImpactPledgeRecord[] = [];
  nextEntryId = 1;
  nextPledgeId = 1;

  catalogRepo: CatalogRepository = {
    ensureSeeded: async () => {},
    listResources: async (filter?: CatalogFilter) =>
      this.resources.filter((r) => {
        if (filter?.sdgNumber && r.sdgNumber !== filter.sdgNumber) return false;
        if (
          filter?.resourceType &&
          filter.resourceType !== 'All' &&
          r.resourceType !== filter.resourceType
        ) {
          return false;
        }
        if (filter?.search) {
          const q = filter.search.toLowerCase();
          return (
            r.title.toLowerCase().includes(q) ||
            r.author.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    findResourceById: async (id) =>
      this.resources.find((r) => r.id === id) ?? null,
  };

  readingListRepo: ReadingListRepository = {
    findResourceById: async (resourceId) =>
      this.resources.find((r) => r.id === resourceId) ?? null,
    findEntryByUserAndResource: async (userId, resourceId) =>
      this.entries.find(
        (e) => e.userId === userId && e.resourceId === resourceId
      ) ?? null,
    findEntryById: async (entryId) =>
      this.entries.find((e) => e.id === entryId) ?? null,
    listEntriesByUser: async (userId) =>
      this.entries.filter((e) => e.userId === userId),
    createEntry: async (input) => {
      const resource = this.resources.find((r) => r.id === input.resourceId);
      const entry: ReadingListEntryRecord = {
        id: this.nextEntryId++,
        userId: input.userId,
        resourceId: input.resourceId,
        status: input.status,
        priority: input.priority,
        progressPercent: input.progressPercent,
        notes: input.notes,
        createdAt: new Date(),
        updatedAt: new Date(),
        resource,
      };
      this.entries.push(entry);
      return entry;
    },
    updateEntry: async (entryId, patch) => {
      const idx = this.entries.findIndex((e) => e.id === entryId);
      const existing = this.entries[idx];
      const updated: ReadingListEntryRecord = {
        ...existing,
        ...patch,
        updatedAt: new Date(),
      };
      this.entries[idx] = updated;
      return updated;
    },
    deleteEntry: async (entryId) => {
      this.entries = this.entries.filter((e) => e.id !== entryId);
    },
  };

  impactPledgeRepo: ImpactPledgeRepository = {
    listPublicPledges: async () => this.pledges.filter((p) => p.isPublic),
    listPledgesByUser: async (userId) =>
      this.pledges.filter((p) => p.userId === userId),
    findPledgeById: async (pledgeId) =>
      this.pledges.find((p) => p.id === pledgeId) ?? null,
    createPledge: async (input) => {
      const pledge: ImpactPledgeRecord = {
        id: this.nextPledgeId++,
        ...input,
        verifiedAt: null,
        createdAt: new Date(),
        authorName: input.userId === 1 ? 'Alice' : 'Bob',
      };
      this.pledges.push(pledge);
      return pledge;
    },
    updatePledgeStatus: async (pledgeId, status, verifiedAt) => {
      const idx = this.pledges.findIndex((p) => p.id === pledgeId);
      const updated = { ...this.pledges[idx], status, verifiedAt };
      this.pledges[idx] = updated;
      return updated;
    },
    deletePledge: async (pledgeId) => {
      this.pledges = this.pledges.filter((p) => p.id !== pledgeId);
    },
  };
}

function buildTestApp(harness: InMemoryTestHarness) {
  type MockAuthedRequest = Request & {
    user?: { uid: string; email?: string; name?: string };
  };

  const parseMockToken = (req: MockAuthedRequest) => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) return null;
    const token = authHeader.slice('Bearer '.length);
    if (token === 'token-alice') {
      return { uid: 'uid-alice', email: 'alice@sdg.org', name: 'Alice' };
    }
    if (token === 'token-bob') {
      return { uid: 'uid-bob', email: 'bob@sdg.org', name: 'Bob' };
    }
    return null;
  };

  return createApp({
    catalogRepo: harness.catalogRepo,
    readingListRepo: harness.readingListRepo,
    impactPledgeRepo: harness.impactPledgeRepo,
    requireAuth: (req: MockAuthedRequest, res: Response, next: NextFunction) => {
      const user = parseMockToken(req);
      if (!user) {
        return res.status(401).json({ error: 'Authentication required.' });
      }
      req.user = user;
      next();
    },
    optionalAuth: (req: MockAuthedRequest, _res: Response, next: NextFunction) => {
      const user = parseMockToken(req);
      if (user) req.user = user;
      next();
    },
    syncUser: async (uid, email, displayName) => ({
      id: uid === 'uid-alice' ? 1 : 2,
      uid,
      email,
      displayName: displayName || 'Researcher',
    }),
  });
}

describe('Meridian 2030 API E2E Flows', () => {
  let harness: InMemoryTestHarness;

  beforeEach(() => {
    harness = new InMemoryTestHarness();
  });

  it('serves health check and filters SDG catalog resources', async () => {
    const app = buildTestApp(harness);

    const healthRes = await request(app).get('/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.status).toBe('ok');

    const filtered = await request(app).get('/api/resources?sdg=7');
    expect(filtered.status).toBe(200);
    expect(filtered.body.resources).toHaveLength(1);
    expect(filtered.body.resources[0].accessionCode).toBe('SDG-07-002');
  });

  it('enforces authentication and ownership across the reading list lifecycle', async () => {
    const app = buildTestApp(harness);

    const unauthRes = await request(app).get('/api/reading-list');
    expect(unauthRes.status).toBe(401);

    const createRes = await request(app)
      .post('/api/reading-list')
      .set('Authorization', 'Bearer token-alice')
      .send({ resourceId: 1, priority: 'essential' });
    expect(createRes.status).toBe(201);
    expect(createRes.body.entry.status).toBe('to_read');

    const dupRes = await request(app)
      .post('/api/reading-list')
      .set('Authorization', 'Bearer token-alice')
      .send({ resourceId: 1 });
    expect(dupRes.status).toBe(409);

    const entryId = createRes.body.entry.id;

    // Bob cannot update Alice's entry
    const forbiddenRes = await request(app)
      .patch(`/api/reading-list/${entryId}`)
      .set('Authorization', 'Bearer token-bob')
      .send({ progressPercent: 100 });
    expect(forbiddenRes.status).toBe(403);

    // Alice updates progress to 100% -> automatically promotes to completed
    const patchRes = await request(app)
      .patch(`/api/reading-list/${entryId}`)
      .set('Authorization', 'Bearer token-alice')
      .send({ progressPercent: 100, notes: 'Key urban timber benchmark.' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.entry.status).toBe('completed');
    expect(patchRes.body.entry.progressPercent).toBe(100);

    const delRes = await request(app)
      .delete(`/api/reading-list/${entryId}`)
      .set('Authorization', 'Bearer token-alice');
    expect(delRes.status).toBe(204);
  });

  it('creates, verifies, and aggregates SDG impact pledges into the 17-goal matrix', async () => {
    const app = buildTestApp(harness);

    const invalidRes = await request(app)
      .post('/api/pledges')
      .set('Authorization', 'Bearer token-alice')
      .send({
        sdgNumber: 13,
        sdgTarget: 'invalid',
        title: 'Solar roof',
        actionCategory: 'Energy',
        metricValue: 1000,
        metricUnit: 'kWh/yr',
      });
    expect(invalidRes.status).toBe(400);

    const createRes = await request(app)
      .post('/api/pledges')
      .set('Authorization', 'Bearer token-alice')
      .send({
        resourceId: 2,
        sdgNumber: 7,
        sdgTarget: 'Target 7.2',
        title: 'Switch studio electricity to solar cooperative',
        actionCategory: 'Energy',
        metricValue: 2000,
        metricUnit: 'kWh/yr',
        isPublic: true,
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.pledge.annualCo2eKg).toBe(820);

    const pledgeId = createRes.body.pledge.id;

    const verifyRes = await request(app)
      .patch(`/api/pledges/${pledgeId}/status`)
      .set('Authorization', 'Bearer token-alice')
      .send({ status: 'completed' });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.pledge.status).toBe('completed');
    expect(verifyRes.body.pledge.verifiedAt).toBeTruthy();

    const matrixRes = await request(app)
      .get('/api/analytics/sdg-impact')
      .set('Authorization', 'Bearer token-alice');
    expect(matrixRes.status).toBe(200);
    expect(matrixRes.body.matrix).toHaveLength(17);
    expect(matrixRes.body.summary.personalCo2eKg).toBe(820);
  });
});
