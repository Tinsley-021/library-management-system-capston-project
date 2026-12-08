# Deployment Guide (`api/` & `client/`)

This document records the deployment configuration and issues resolved for both the backend API (`api/` + `server.ts`) and frontend client (`client/` SPA in `src/`).

---

## 1. Backend (`api/` & Cloud SQL PostgreSQL)

### Provisioning & Database Setup
1. Provisioned a Cloud SQL PostgreSQL Developer Edition instance (`ai-studio-1993c368`) in region `europe-west3` under project `pacific-plexus-z9brs`.
2. Configured Drizzle Kit (`src/db/drizzle.config.ts`) with `SQL_ADMIN_USER` / `SQL_ADMIN_PASSWORD` and pushed `src/db/schema.ts` to create `users`, `resources`, `reading_list_entries`, and `impact_pledges`.
3. Verified all table columns against `information_schema.columns` via `ExecuteSql`.
4. Configured `src/db/index.ts` using the `pg` Pool Object Method (`SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`) with lazy connection acquisition so serverless cold starts do not fail on eager startup probes.

### Issues Resolved in `api/`
- **Node 22 Native TypeScript Stripping (`node server.ts`):** Replaced constructor parameter properties (`constructor(private readonly repo)`) with explicit field assignments and converted type-only imports (`Request`, `Response`, `NextFunction`, `DecodedIdToken`) to `import type` so `npm start` (`node server.ts`) executes cleanly in production without extra transpilation steps.
- **ES Module Static JSON Import:** Loaded `firebase-applet-config.json` via static ES module import in `src/lib/firebase-admin.ts` rather than dynamic `fs.readFileSync` paths, preventing `ERR_MODULE_NOT_FOUND` in bundled environments.
- **Race-Safe User Synchronization:** Implemented `onConflictDoUpdate` on `users.uid` inside `src/db/users.ts` to prevent duplicate-key errors when concurrent authenticated requests arrive immediately after sign-in.

---

## 2. Frontend (`client/` SPA)

### Build & Authentication Setup
1. Configured Google Sign-In OAuth (`openid`, `email`, `profile`) and generated `firebase-applet-config.json`.
2. Used `signInWithPopup` in `src/context/AuthContext.tsx` so authentication operates smoothly inside iframe-hosted preview and deployed Cloud Run domains without redirect URI mismatches.
3. Built the production bundle via `npm run build` (`vite build`), which compiles Tailwind CSS v4 styles and copies `src/assets/images/*` into `dist/src/assets/images/*`.

### Issues Resolved in `client/`
- **In-Memory Token Handling:** Avoided storing Firebase ID tokens in `localStorage` or `sessionStorage`; instead, `getIdToken()` retrieves fresh short-lived tokens directly from `auth.currentUser` before authenticated `/api/*` requests.
- **Asset Resolution in Production:** Verified that all documentary images reside under `/src/assets/images/` and include CSS/SVG fallback containers (`referrerPolicy="no-referrer"` and `onError` state) so zero broken image frames appear across environments.

---

## 3. Production Verification Checklist
- `npm run lint` (`tsc --noEmit`) — passes with 0 errors.
- `npm test` (`vitest run`) — executes `api/src/**/*.spec.ts` and `api/test/*.e2e-spec.ts`.
- `npm run build` (`vite build`) — outputs production bundle to `dist/`.
- Live server (`PORT=3000`) serves `/api/health` and the compiled SPA on both dev and shared Cloud Run URLs.
