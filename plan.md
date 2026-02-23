# System Architecture Workflow Designer - Implementation Plan

## 1) Project Overview
Build a web application for designing and visualizing system architecture workflows, inspired by Excalidraw, but specialized for infrastructure diagrams.

Primary goals:
- Fast architecture diagram creation for engineering teams.
- Infrastructure-specific component library grouped by category.
- Clean, professional, dark-mode-only interface.
- End-to-end persistence and export.

Final v1 stack decisions:
- Frontend: Next.js (App Router) + Tailwind CSS + TypeScript.
- Backend API: Fastify on Vercel Serverless adapter.
- Database/Auth: Supabase Postgres + Supabase Auth.

Product style constraints:
- Dark mode only.
- No gradients.
- No emojis.
- No glow effects.
- No excessive hover animation.

## 2) Feature List

### MVP Features
- Categorized architecture components:
  - Compute: VM, container, autoscaling group, serverless function.
  - Storage: SQL DB, NoSQL DB, object storage, cache.
  - Network: VPC, subnet, router, gateway, load balancer, CDN.
  - Security: firewall, WAF, IAM, secrets manager.
  - API: API gateway, service endpoint, webhook.
  - Messaging: queue, topic, event bus, stream.
  - DevOps: CI/CD, logs, metrics, alerts.
- Drag-and-drop components onto canvas.
- Directional connectors with:
  - smooth animated flow,
  - editable labels.
- Canvas interactions:
  - zoom,
  - pan,
  - snap-to-grid,
  - auto alignment/distribute tools.
- Save and load diagrams from backend.
- Export as PNG and JSON.
- Autosave draft + manual save versioning.

### Out of Scope for v1
- Real-time collaborative editing.
- Public share links.
- Version branching/merge.

## 3) System Architecture

### High-Level
1. `apps/web` (Next.js) for UI/editor.
2. `apps/api` (Fastify) for authenticated CRUD API.
3. `packages/shared` for shared types and Zod schemas.
4. Supabase for auth and persistent data.

### Runtime Flow
1. User logs in with Supabase Auth (email/password).
2. User drags components from palette to canvas.
3. User creates directed edges and labels them.
4. Frontend autosaves draft state with debounce.
5. Manual save creates numbered immutable version.
6. Load fetches latest draft or chosen version.
7. PNG export runs client-side; JSON export from state/API.

### Diagram State Model
- `nodes[]`: id, type, category, label, position, size, data.
- `edges[]`: id, source, target, markerEnd, label, animated, style.
- `viewport`: x, y, zoom.
- `grid`: enabled, size.
- `meta`: schemaVersion.

## 4) Database Schema (Supabase Postgres)

```sql
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists diagrams (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text,
  current_state jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists diagram_versions (
  id uuid primary key default gen_random_uuid(),
  diagram_id uuid not null references diagrams(id) on delete cascade,
  version_number integer not null check (version_number > 0),
  state jsonb not null,
  created_at timestamptz not null default now(),
  unique (diagram_id, version_number)
);

create table if not exists component_catalog (
  id text primary key,
  category text not null,
  label text not null,
  icon_key text not null,
  default_data jsonb not null default '{}'::jsonb,
  is_active boolean not null default true
);

create index if not exists idx_diagrams_owner_updated
  on diagrams(owner_id, updated_at desc);

create index if not exists idx_versions_diagram_version
  on diagram_versions(diagram_id, version_number desc);
```

### Row Level Security
- Enable RLS on `diagrams`, `diagram_versions`, `profiles`.
- Owner-only access for `diagrams`.
- `diagram_versions` access via ownership of parent diagram.
- `component_catalog` read-only for authenticated users.

## 5) API Design

Base path: `/api/v1`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Health check |
| GET | `/components` | Catalog grouped by category |
| GET | `/diagrams` | List user diagrams with cursor pagination |
| POST | `/diagrams` | Create diagram |
| GET | `/diagrams/:id` | Fetch diagram |
| PUT | `/diagrams/:id` | Update title/description/current draft |
| DELETE | `/diagrams/:id` | Delete diagram |
| POST | `/diagrams/:id/versions` | Create manual version snapshot |
| GET | `/diagrams/:id/versions` | List versions |
| GET | `/diagrams/:id/versions/:versionNumber` | Get version snapshot |
| GET | `/diagrams/:id/export/json` | Download JSON |

### Validation and Limits
- Max nodes: 500.
- Max edges: 1000.
- Edge label length: up to 80 characters.
- Request payload limit: 1.5MB.
- All payloads validated by shared Zod schema.

## 6) Frontend Structure

```text
apps/web/src/
  app/
    layout.tsx
    page.tsx
    auth/login/page.tsx
  components/
    editor/
      architecture-editor.tsx
      palette-panel.tsx
      toolbar.tsx
      inspector.tsx
      custom-node.tsx
      custom-edge.tsx
  features/
    diagrams/
      diagram-store.ts
      diagram-api.ts
      export-utils.ts
  lib/
    supabase/
      client.ts
      auth.ts
    api-client.ts
    constants.ts
    schema.ts
```

### UI/UX Rules
- Dark-only design tokens in Tailwind.
- Flat neutral palette.
- Minimal motion, functional transitions only.
- No visual effects violating constraints.

## 7) Tech Stack

### Frontend
- Next.js App Router + TypeScript.
- Tailwind CSS.
- `@xyflow/react`.
- Zustand.
- Zod.
- `html-to-image`.

### Backend
- Node.js 20+.
- Fastify + `@fastify/cors` + `@fastify/rate-limit`.
- Supabase JS client + JWT verification.
- Zod.

### Tooling
- ESLint + Prettier.
- Vitest + React Testing Library.
- Playwright.

## 8) Development Phases

### Phase 1 (Week 1)
- Monorepo scaffold (`apps/web`, `apps/api`, `packages/shared`).
- Supabase project setup and SQL migrations.
- Auth flow skeleton (login/logout/session guard).
- Health endpoint + shared schemas.

### Phase 2 (Week 2-3)
- Canvas and palette implementation.
- Node drag/drop and edge connections.
- Arrow labels and smooth animation.
- Zoom/pan/grid/alignment.

### Phase 3 (Week 4)
- Diagram CRUD and list views.
- Autosave draft behavior.
- Manual version snapshots.
- JSON/PNG export.

### Phase 4 (Week 5)
- Error handling and edge-case UX.
- Performance tuning for large diagrams.
- Accessibility and keyboard improvements.

### Phase 5 (Week 6)
- Automated tests and QA.
- Deployment hardening (Vercel + Supabase).
- Release documentation and rollout.

## 9) Timeline

| Week | Milestone | Deliverables |
|---|---|---|
| 1 | Foundation | Monorepo, auth, migrations, health/API baseline |
| 2 | Editor Core 1 | Palette, node drag/drop, basic connectors |
| 3 | Editor Core 2 | Labels, animation, zoom/pan/grid/alignment |
| 4 | Persistence | CRUD, autosave, versions, JSON/PNG export |
| 5 | Quality | Error UX, tests, accessibility, perf pass |
| 6 | Release | Deployment, docs, final QA |

## 10) Test Scenarios and Acceptance

### Core Tests
- Create/edit/delete diagram under authenticated user.
- Drag/drop categorized components to canvas.
- Connect nodes with directed labeled animated edges.
- Zoom/pan/snap-grid/alignment behavior.
- Autosave updates current state with debounce.
- Manual save increases version number.
- Export PNG and JSON successfully.

### Security/Ownership Tests
- User cannot access another user diagram.
- Invalid payloads rejected with clear errors.
- Expired token handled with login redirect.

### Acceptance Criteria
- End-to-end workflow runs in production:
  - login,
  - create diagram,
  - edit on canvas,
  - save/load,
  - export PNG/JSON.
- UI constraints fully respected.
- Tests pass for critical flows.
