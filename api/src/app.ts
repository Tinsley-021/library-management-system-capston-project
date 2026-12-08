import express from 'express';
import type { RequestHandler } from 'express';
import { z } from 'zod';
import { AppError } from './errors.ts';
import { CatalogService } from './services/catalog.service.ts';
import {
  ImpactPledgeService,
  buildSdgImpactMatrix,
} from './services/impact-pledge.service.ts';
import type { ActionCategory, MetricUnit, PledgeStatus } from './services/impact-pledge.service.ts';
import { ReadingListService } from './services/reading-list.service.ts';
import type { ReadingPriority, ReadingStatus } from './services/reading-list.service.ts';
import type {
  CatalogRepository,
  ImpactPledgeRepository,
  ReadingListRepository,
} from './types.ts';

export interface AuthenticatedUserRecord {
  id: number;
  uid: string;
  email: string;
  displayName: string;
}

export interface AppDependencies {
  catalogRepo: CatalogRepository;
  readingListRepo: ReadingListRepository;
  impactPledgeRepo: ImpactPledgeRepository;
  requireAuth: RequestHandler;
  optionalAuth: RequestHandler;
  syncUser: (uid: string, email: string, displayName?: string) => Promise<AuthenticatedUserRecord>;
}

const createReadingEntrySchema = z.object({
  resourceId: z.number().int().positive(),
  status: z.enum(['to_read', 'in_progress', 'completed']).optional(),
  priority: z.enum(['essential', 'standard']).optional(),
  progressPercent: z.number().min(0).max(100).optional(),
  notes: z.string().max(2000).optional(),
});

const updateReadingEntrySchema = z.object({
  status: z.enum(['to_read', 'in_progress', 'completed']).optional(),
  priority: z.enum(['essential', 'standard']).optional(),
  progressPercent: z.number().min(0).max(100).optional(),
  notes: z.string().max(2000).optional(),
});

const createPledgeSchema = z.object({
  resourceId: z.number().int().positive().nullable().optional(),
  sdgNumber: z.number().int().min(1).max(17),
  sdgTarget: z.string().trim().min(6).max(32),
  title: z.string().trim().min(4).max(160),
  actionCategory: z.enum(['Energy', 'Mobility', 'Circularity', 'Watershed', 'Education']),
  metricValue: z.number().positive().max(10_000_000),
  metricUnit: z.enum([
    'kg CO2e/yr',
    'kWh/yr',
    'L water/yr',
    'km cycled/yr',
    'kg waste/yr',
    'hours/yr',
  ]),
  isPublic: z.boolean().optional(),
});

const updatePledgeStatusSchema = z.object({
  status: z.enum(['planned', 'active', 'completed']),
});

interface AuthedRequest extends express.Request {
  user?: {
    uid: string;
    email?: string;
    name?: string;
  };
}

function handleError(res: express.Response, error: unknown, fallbackMessage: string) {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({ error: error.message });
  }
  if (error instanceof z.ZodError) {
    return res.status(400).json({
      error: error.issues[0]?.message || 'Invalid request payload.',
    });
  }
  console.error(fallbackMessage, error);
  return res.status(500).json({ error: fallbackMessage });
}

export function createApiRouter(deps: AppDependencies): express.Router {
  const router = express.Router();
  const catalogService = new CatalogService(deps.catalogRepo);
  const readingListService = new ReadingListService(deps.readingListRepo);
  const impactPledgeService = new ImpactPledgeService(deps.impactPledgeRepo);

  const resolveUser = async (req: AuthedRequest): Promise<AuthenticatedUserRecord> => {
    const uid = req.user?.uid;
    const email = req.user?.email || `${uid}@researcher.local`;
    if (!uid) {
      throw new AppError('Authentication required.', 401);
    }
    return deps.syncUser(uid, email, req.user?.name);
  };

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'meridian-2030-api' });
  });

  router.get('/auth/me', deps.requireAuth, async (req: AuthedRequest, res) => {
    try {
      const user = await resolveUser(req);
      res.json({ user });
    } catch (error) {
      handleError(res, error, 'Unable to load user profile.');
    }
  });

  router.get('/resources', async (req, res) => {
    try {
      const sdgParam = req.query.sdg ? Number(req.query.sdg) : undefined;
      const resourceType =
        typeof req.query.type === 'string' ? req.query.type : undefined;
      const search =
        typeof req.query.q === 'string' ? req.query.q : undefined;

      const items = await catalogService.getCatalog({
        sdgNumber: sdgParam && Number.isInteger(sdgParam) ? sdgParam : undefined,
        resourceType,
        search,
      });
      res.json({ resources: items });
    } catch (error) {
      handleError(res, error, 'Unable to load SDG catalog.');
    }
  });

  router.get('/reading-list', deps.requireAuth, async (req: AuthedRequest, res) => {
    try {
      const user = await resolveUser(req);
      const entries = await readingListService.listForUser(user.id);
      res.json({ entries });
    } catch (error) {
      handleError(res, error, 'Unable to load reading list.');
    }
  });

  router.post('/reading-list', deps.requireAuth, async (req: AuthedRequest, res) => {
    try {
      const user = await resolveUser(req);
      const parsed = createReadingEntrySchema.parse(req.body);
      const entry = await readingListService.addEntry({
        userId: user.id,
        resourceId: parsed.resourceId,
        status: parsed.status as ReadingStatus | undefined,
        priority: parsed.priority as ReadingPriority | undefined,
        progressPercent: parsed.progressPercent,
        notes: parsed.notes,
      });
      res.status(201).json({ entry });
    } catch (error) {
      handleError(res, error, 'Unable to add item to reading list.');
    }
  });

  router.patch(
    '/reading-list/:id',
    deps.requireAuth,
    async (req: AuthedRequest, res) => {
      try {
        const entryId = Number(req.params.id);
        if (!Number.isInteger(entryId) || entryId <= 0) {
          return res.status(400).json({ error: 'Invalid reading list entry ID.' });
        }
        const user = await resolveUser(req);
        const parsed = updateReadingEntrySchema.parse(req.body);
        const entry = await readingListService.updateEntry(user.id, entryId, {
          status: parsed.status as ReadingStatus | undefined,
          priority: parsed.priority as ReadingPriority | undefined,
          progressPercent: parsed.progressPercent,
          notes: parsed.notes,
        });
        res.json({ entry });
      } catch (error) {
        handleError(res, error, 'Unable to update reading list entry.');
      }
    }
  );

  router.delete(
    '/reading-list/:id',
    deps.requireAuth,
    async (req: AuthedRequest, res) => {
      try {
        const entryId = Number(req.params.id);
        if (!Number.isInteger(entryId) || entryId <= 0) {
          return res.status(400).json({ error: 'Invalid reading list entry ID.' });
        }
        const user = await resolveUser(req);
        await readingListService.removeEntry(user.id, entryId);
        res.status(204).send();
      } catch (error) {
        handleError(res, error, 'Unable to remove reading list entry.');
      }
    }
  );

  router.get('/pledges', deps.optionalAuth, async (req: AuthedRequest, res) => {
    try {
      const publicPledges = await impactPledgeService.listPublic();
      let myPledges: Awaited<ReturnType<typeof impactPledgeService.listForUser>> =
        [];

      if (req.user?.uid) {
        const user = await resolveUser(req);
        myPledges = await impactPledgeService.listForUser(user.id);
      }

      res.json({ publicPledges, myPledges });
    } catch (error) {
      handleError(res, error, 'Unable to load impact pledges.');
    }
  });

  router.post('/pledges', deps.requireAuth, async (req: AuthedRequest, res) => {
    try {
      const user = await resolveUser(req);
      const parsed = createPledgeSchema.parse(req.body);
      const pledge = await impactPledgeService.createPledge({
        userId: user.id,
        resourceId: parsed.resourceId ?? null,
        sdgNumber: parsed.sdgNumber,
        sdgTarget: parsed.sdgTarget,
        title: parsed.title,
        actionCategory: parsed.actionCategory as ActionCategory,
        metricValue: parsed.metricValue,
        metricUnit: parsed.metricUnit as MetricUnit,
        isPublic: parsed.isPublic,
      });
      res.status(201).json({ pledge });
    } catch (error) {
      handleError(res, error, 'Unable to create impact pledge.');
    }
  });

  router.patch(
    '/pledges/:id/status',
    deps.requireAuth,
    async (req: AuthedRequest, res) => {
      try {
        const pledgeId = Number(req.params.id);
        if (!Number.isInteger(pledgeId) || pledgeId <= 0) {
          return res.status(400).json({ error: 'Invalid pledge ID.' });
        }
        const user = await resolveUser(req);
        const parsed = updatePledgeStatusSchema.parse(req.body);
        const pledge = await impactPledgeService.transitionStatus(
          user.id,
          pledgeId,
          parsed.status as PledgeStatus
        );
        res.json({ pledge });
      } catch (error) {
        handleError(res, error, 'Unable to update pledge status.');
      }
    }
  );

  router.delete(
    '/pledges/:id',
    deps.requireAuth,
    async (req: AuthedRequest, res) => {
      try {
        const pledgeId = Number(req.params.id);
        if (!Number.isInteger(pledgeId) || pledgeId <= 0) {
          return res.status(400).json({ error: 'Invalid pledge ID.' });
        }
        const user = await resolveUser(req);
        await impactPledgeService.deletePledge(user.id, pledgeId);
        res.status(204).send();
      } catch (error) {
        handleError(res, error, 'Unable to delete pledge.');
      }
    }
  );

  router.get(
    '/analytics/sdg-impact',
    deps.optionalAuth,
    async (req: AuthedRequest, res) => {
      try {
        const publicPledges = await impactPledgeService.listPublic();
        let readingEntries: Awaited<
          ReturnType<typeof readingListService.listForUser>
        > = [];
        let userPledges = publicPledges;

        if (req.user?.uid) {
          const user = await resolveUser(req);
          readingEntries = await readingListService.listForUser(user.id);
          userPledges = await impactPledgeService.listForUser(user.id);
        }

        const matrix = buildSdgImpactMatrix(readingEntries, userPledges);
        const communityCo2eKg = publicPledges.reduce(
          (sum, p) => sum + p.annualCo2eKg,
          0
        );
        const personalCo2eKg = req.user?.uid
          ? userPledges.reduce((sum, p) => sum + p.annualCo2eKg, 0)
          : 0;

        res.json({
          matrix,
          summary: {
            communityPledgeCount: publicPledges.length,
            communityCo2eKg,
            personalPledgeCount: req.user?.uid ? userPledges.length : 0,
            personalCo2eKg,
            readingSavedCount: readingEntries.length,
            readingCompletedCount: readingEntries.filter(
              (entry) => entry.status === 'completed'
            ).length,
          },
        });
      } catch (error) {
        handleError(res, error, 'Unable to compute SDG impact matrix.');
      }
    }
  );

  return router;
}

export function createApp(deps: AppDependencies): express.Express {
  const app = express();
  app.use(express.json({ limit: '256kb' }));
  app.use('/api', createApiRouter(deps));
  return app;
}
