# Individual & Module Contributions Log

This log documents the engineering responsibilities completed across the Meridian 2030 UN SDG Capstone workspace.

---

## Contribution Summary by Architecture Area

### 1. Database Schema, Cloud SQL & Auth Integration
- **Owner:** Backend & Infrastructure Lead (`tinsleyshakur@gmail.com`)
- **Built:**
  - Designed normalized PostgreSQL schema in `src/db/schema.ts` (`users`, `resources`, `reading_list_entries`, `impact_pledges`) with cascading foreign keys and composite uniqueness on `(user_id, resource_id)`.
  - Configured Cloud SQL connection pooling (`src/db/index.ts`), Drizzle Kit migrations (`src/db/drizzle.config.ts`), and concurrency-safe user upsert (`src/db/users.ts`).
  - Integrated Firebase Web Auth (`src/lib/firebase.ts`, `src/context/AuthContext.tsx`) and backend Bearer ID token verification middleware (`src/lib/firebase-admin.ts`, `src/middleware/auth.ts`).

### 2. Core API Contract & Reading List Standardization
- **Owner:** Full-Stack API Integration
- **Built:**
  - Unified the API contract under `/api/*` (`api/src/app.ts`) with Zod request validation and typed HTTP error classes (`api/src/errors.ts`).
  - Built `CatalogService` (`api/src/services/catalog.service.ts`) and `DrizzleCatalogRepository` (`api/src/repositories/drizzle.repository.ts`) with idempotent seeding of 10 curated UN SDG monographs, field studies, policy briefs, and reports.
  - Built `ReadingListService` (`api/src/services/reading-list.service.ts`) enforcing state normalization (`to_read` ↔ `in_progress` ↔ `completed`), duplicate conflict checks (`409`), and strict ownership guards (`403`).

### 3. Advanced Feature — SDG Impact Pledge Simulator & 17-Goal Matrix
- **Owner:** Feature Sprint Lead
- **Built:**
  - Implemented `ImpactPledgeService` (`api/src/services/impact-pledge.service.ts`) including the `computeAnnualCo2eKg` lifecycle conversion engine across 6 measurement units (`kWh/yr`, `km cycled/yr`, `kg waste/yr`, `L water/yr`, `hours/yr`, `kg CO2e/yr`).
  - Added pledge milestone transitions (`planned` → `active` → `completed` with server-side `verifiedAt` timestamps) and the 17-goal aggregation builder (`buildSdgImpactMatrix`).
  - Built the interactive `ImpactStudioView` (`src/components/ImpactStudioView.tsx`) and `SdgMatrixView` (`src/components/SdgMatrixView.tsx`) end-to-end.

### 4. Editorial UI/UX & Accessibility
- **Owner:** Frontend Design & Experience
- **Built:**
  - Designed the archival editorial interface (`src/index.css`, `src/components/TopBar.tsx`, `src/components/HeroSection.tsx`, `src/components/CatalogView.tsx`, `src/components/ResourceDossierModal.tsx`, `src/components/ReadingListView.tsx`) using `Fraunces`, `Plus Jakarta Sans`, and `IBM Plex Mono` (`tabular-nums`).
  - Generated four documentary visual assets for the hero pavilion and featured SDG monographs.

### 5. Automated Testing & QA
- **Owner:** Testing & Quality Assurance
- **Built:**
  - Wrote unit test suites with mocked repositories (`api/src/services/reading-list.service.spec.ts`, `api/src/services/impact-pledge.service.spec.ts`).
  - Wrote Supertest end-to-end API tests (`api/test/app.e2e-spec.ts`) covering auth gates, cross-user isolation, reading list normalization, and impact pledge aggregation.
