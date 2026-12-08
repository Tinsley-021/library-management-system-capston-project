import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { createApiRouter } from './api/src/app.ts';
import {
  DrizzleCatalogRepository,
  DrizzleImpactPledgeRepository,
  DrizzleReadingListRepository,
} from './api/src/repositories/drizzle.repository.ts';
import { getOrCreateUser } from './src/db/users.ts';
import { optionalAuth, requireAuth } from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  const apiRouter = createApiRouter({
    catalogRepo: new DrizzleCatalogRepository(),
    readingListRepo: new DrizzleReadingListRepository(),
    impactPledgeRepo: new DrizzleImpactPledgeRepository(),
    requireAuth,
    optionalAuth,
    syncUser: getOrCreateUser,
  });

  app.use('/api', apiRouter);

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Meridian 2030 server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
