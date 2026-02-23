# System Architecture Designer
System Architecture Designer is a monorepo app for creating infrastructure diagrams with a drag-and-drop canvas, versioning, and export tools.

It supports two usage modes:
- Local mode (default): no Supabase required, autosaves to browser localStorage.
- Cloud mode: Supabase auth + database with API persistence/versioning.

## Live Deployment
- Web: `https://system-architecture-designer-web.vercel.app`
- API: `https://system-architecture-designer-api.vercel.app` (requires API env vars)

## Main Features
- Drag-and-drop infrastructure component palette by category.
- Custom nodes and directional edges with labels and animated flow.
- Canvas controls: zoom, fit view, snap-to-grid, alignment, distribution.
- Inspector for node/edge editing.
- Delete selected node/edge from toolbar, inspector, or keyboard (`Delete`/`Backspace`).
- Autosave behavior:
  - Local mode: save draft to localStorage.
  - Cloud mode: save diagram to API/Supabase.
- Save immutable diagram versions (cloud mode).
- Export diagram as JSON and PNG.
- Responsive editor layout (desktop side panels + mobile drawers).

## Monorepo Structure
```text
system-architecture-designer/
|- apps/
|  |- web/        # Next.js frontend (editor UI)
|  |- api/        # Fastify API (Vercel serverless entry)
|- packages/
|  |- shared/     # Shared schemas/types
|- infra/
|  |- supabase/
|     |- migrations/001_init.sql
|     |- seed_component_catalog.sql
|- .env.example
|- package.json
```

## Tech Stack
- Frontend: Next.js 15, React 19, Tailwind CSS, React Flow, Zustand.
- Backend: Fastify 5, Zod, JOSE, Supabase JS.
- Data/Auth: Supabase Postgres + Supabase Auth.
- Deployment: Vercel (separate `apps/web` and `apps/api` projects).

## Architecture
```mermaid
flowchart LR
  U[User Browser] --> W[Next.js Web App]
  W -->|Local Mode| L[(localStorage Draft)]
  W -->|Cloud Mode| A[Fastify API]
  A --> S[(Supabase Postgres)]
  W --> SA[Supabase Auth]
```

## Prerequisites
- Node.js `>=20`
- npm `>=10`
- Optional for cloud mode: Supabase project

## Environment Variables
Copy `.env.example` to `.env` in repo root.

### Web Variables
| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_LOCAL_ONLY` | Yes | `true` by default. Set `false` to enable cloud auth/API mode. |
| `NEXT_PUBLIC_API_BASE_URL` | Cloud mode | API base URL (for web to call backend). |
| `NEXT_PUBLIC_SUPABASE_URL` | Cloud mode | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Cloud mode | Supabase anon/publishable key. |

### API Variables
| Variable | Required | Description |
|---|---|---|
| `PORT` | Local run | API port (default `4000`). |
| `CORS_ORIGIN` | Cloud mode | Allowed frontend origin (for CORS). |
| `SUPABASE_URL` | Cloud mode | Supabase project URL. |
| `SUPABASE_SERVICE_ROLE_KEY` | Cloud mode | Supabase service role/secret key. |
| `SUPABASE_JWKS_URL` | Cloud mode | Supabase JWKS endpoint. |

## Quick Start

### Option A: Local Mode (No Supabase, easiest)
1. Install dependencies:
   ```bash
   npm install
   ```
2. Ensure env has:
   ```bash
   NEXT_PUBLIC_LOCAL_ONLY=true
   ```
3. Start web app:
   ```bash
   npm run dev:web
   ```
4. Open `http://localhost:3000`.

Notes:
- Data is stored in browser localStorage.
- API and Supabase are not required in this mode.

### Option B: Cloud Mode (Supabase + API)
1. Install dependencies:
   ```bash
   npm install
   ```
2. Set env values in `.env`:
   - `NEXT_PUBLIC_LOCAL_ONLY=false`
   - Web vars (`NEXT_PUBLIC_*`)
   - API vars (`SUPABASE_*`, `CORS_ORIGIN`, `PORT`)
3. Apply Supabase SQL:
   - `infra/supabase/migrations/001_init.sql`
   - `infra/supabase/seed_component_catalog.sql`
4. Start API and web in separate terminals:
   ```bash
   npm run dev:api
   npm run dev:web
   ```
5. Open `http://localhost:3000` and sign in.

## NPM Scripts
### Root
```bash
npm run dev:web
npm run dev:api
npm run build
npm run lint
npm run typecheck
```

### Workspace scripts
- `@arch/web`: `dev`, `build`, `start`, `lint`, `typecheck`
- `@arch/api`: `dev`, `build`, `start`, `typecheck`
- `@arch/shared`: `build`, `typecheck`

## API Reference
Base path: `/api/v1`

Public routes:
- `GET /health`
- `GET /components`

Authenticated routes (Bearer token):
- `GET /diagrams`
- `POST /diagrams`
- `GET /diagrams/:id`
- `PUT /diagrams/:id`
- `DELETE /diagrams/:id`
- `POST /diagrams/:id/versions`
- `GET /diagrams/:id/versions`
- `GET /diagrams/:id/versions/:versionNumber`
- `GET /diagrams/:id/export/json`

## Database Schema (Supabase)
Defined in `infra/supabase/migrations/001_init.sql`:
- `profiles`
- `diagrams`
- `diagram_versions`
- `component_catalog`

Includes:
- UUID primary keys
- ownership constraints
- indexes for diagram/version listing
- RLS policies for per-user isolation

## Deployment (Vercel)
Deploy each app as its own Vercel project:

- Web project root: `apps/web`
- API project root: `apps/api`

### Required Vercel env vars
Web project:
- `NEXT_PUBLIC_LOCAL_ONLY`
- `NEXT_PUBLIC_API_BASE_URL`
- `NEXT_PUBLIC_SUPABASE_URL` (cloud mode)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (cloud mode)

API project:
- `CORS_ORIGIN`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_JWKS_URL`

### Deploy commands
```bash
vercel --cwd apps/web --prod --yes
vercel --cwd apps/api --prod --yes
```

## Troubleshooting
### Vercel CLI fails with `ECONNREFUSED 127.0.0.1:9`
Your shell has invalid proxy env values. Clear them before running `vercel`:
```powershell
$env:HTTP_PROXY=''
$env:HTTPS_PROXY=''
$env:ALL_PROXY=''
$env:GIT_HTTP_PROXY=''
$env:GIT_HTTPS_PROXY=''
$env:VERCEL_DISABLE_AUTO_UPDATE='1'
$env:NO_UPDATE_NOTIFIER='1'
```

### API returns `500 Missing required environment variable`
Set missing `SUPABASE_*` env vars on Vercel API project, then redeploy.

### Web login page says auth is disabled
Set `NEXT_PUBLIC_LOCAL_ONLY=false` and provide `NEXT_PUBLIC_SUPABASE_*` vars.

## Development Notes
- TypeScript is strict across workspaces.
- API is ESM with NodeNext resolution.
- Shared schemas/types are under `packages/shared` and mirrored in app usage.

## License
No license file has been added yet. Add a `LICENSE` file before open-source distribution.
