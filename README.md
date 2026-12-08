# Meridian 2030 — UN SDG Research & Action Hub

Meridian 2030 is a full-stack web application aligned with the **17 United Nations Sustainable Development Goals (SDGs)**. It combines a curated sustainability bibliography, a synchronized personal reading queue, and a quantified **SDG Impact Pledge Simulator** backed by PostgreSQL and Firebase Authentication.

---

## Live Deployed URLs

- **Production / Shared Preview:** `https://ais-pre-bc3gwtybubvz3mgmxzi3ew-632183438966.europe-west2.run.app`
- **Development App URL:** `https://ais-dev-bc3gwtybubvz3mgmxzi3ew-632183438966.europe-west2.run.app`

---

## Key Features

1. **Curated UN SDG Research Archive (`/api/resources`)**
   - Browse peer-reviewed monographs, field studies, policy briefs, and institutional reports indexed across the UN 2030 Agenda.
   - Live client-server filtering by UN SDG Goal (`1–17`), document format (`Monograph`, `Field Study`, `Policy Brief`, `Report`), and keyword search.
   - Asymmetric Publication Dossier modal displaying accession metadata, empirical takeaways, and direct links to draft action pledges.
2. **Standardized Authentication Flow (Firebase Auth + PostgreSQL User Sync)**
   - Google Sign-In via `signInWithPopup` on the client; Bearer ID tokens are held in memory (never `localStorage`) and verified server-side on every protected endpoint using `firebase-admin`.
   - Concurrency-safe user synchronization (`getOrCreateUser` via `onConflictDoUpdate` on `users.uid`).
3. **Unified Personal Reading List (`/api/reading-list`)**
   - Save monographs, toggle `Essential` vs. `Standard` priority, track completion percentage (`0%–100%`) with automatic status normalization (`to_read` → `in_progress` → `completed`), and persist research synthesis notes.
   - Duplicate prevention via composite unique constraint `(user_id, resource_id)` and strict ownership enforcement.
4. **Advanced Feature — SDG Impact Pledge Simulator & 17-Goal Matrix (`/api/pledges`, `/api/analytics/sdg-impact`)**
   - Converts real-world sustainability commitments across `kWh/yr`, `km cycled/yr`, `kg waste/yr`, `L water/yr`, `hours/yr`, and `kg CO2e/yr` into standardized annual CO2e abatement estimates (`computeAnnualCo2eKg`).
   - Supports status transitions (`Planned` → `Active` → `Verified Complete` with server timestamping) and aggregates user reading coverage + pledge impact across all 17 UN SDGs.

---

## Core Architectural Decisions

- **Unified Full-Stack Express + Vite Architecture:** A single Express server (`server.ts`) mounts `/api/*` routes alongside Vite's middleware in development and serves the compiled static SPA (`dist/`) in production, preventing CORS/cookie fragmentation.
- **PostgreSQL + Drizzle ORM (Cloud SQL):** Cloud SQL in AI Studio provisions PostgreSQL natively and standardizes on Drizzle ORM (`src/db/schema.ts`) with connection pooling via the `pg` Object Method rather than Prisma. Repository interfaces (`api/src/types.ts`) decouple Express controllers and domain services (`api/src/services/*.ts`) from Drizzle queries, allowing deterministic unit testing with mocked repositories and Supertest E2E verification.
- **Strict Input & Error Boundaries:** All API payloads are validated with `zod`, domain rules throw typed errors (`ValidationError`, `ConflictError`, `ForbiddenError`, `NotFoundError`), and database failures are sanitized before returning HTTP responses.
- **Editorial Visual System:** Built on an archival paper palette (`#FBF9F5`) with `Fraunces`, `Plus Jakarta Sans`, and `IBM Plex Mono` (`tabular-nums`) for clean reading rhythm and tabular metric alignment.

---

## Tech Stack

- **Frontend (`client/`):** React 19, TypeScript, Tailwind CSS v4, Lucide React, Firebase Web SDK
- **Backend (`api/`):** Node.js 22, Express 4, Zod, Firebase Admin SDK
- **Database:** Cloud SQL for PostgreSQL, Drizzle ORM, `pg`
- **Testing:** Vitest, Supertest

---

## Local Setup & Running Tests

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Configure environment variables**
   Ensure `.env` includes Cloud SQL credentials (`SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`) and `firebase-applet-config.json` is present in the project root.
3. **Push schema & start the full-stack server**
   ```bash
   npx drizzle-kit push --config=src/db/drizzle.config.ts
   npm run dev
   ```
4. **Run unit & E2E tests**
   ```bash
   npm test
   ```
5. **Type-check & build for production**
   ```bash
   npm run lint
   npm run build
   ```

---

## Visual Showcase

Generated documentary visual assets bundled into the application:
- `src/assets/images/hero_sdg_archive_1796736708898.jpg` — Hero Civic Mass-Timber Pavilion (SDG 11)
- `src/assets/images/sdg_climate_energy_1796736709388.jpg` — North Sea Offshore Wind Monograph (SDG 7)
- `src/assets/images/sdg_water_biodiversity_1796736710365.jpg` — Terraced Wetland Watershed Study (SDG 6)
- `src/assets/images/sdg_circular_cities_1796736710234.jpg` — Circular Cities Transit & Library Hub (SDG 12)
