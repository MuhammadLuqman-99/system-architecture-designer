# System Architecture Designer

Web application for creating and visualizing system architecture workflows with infrastructure-specific components.

## Stack
- `apps/web`: Next.js + Tailwind + React Flow + Supabase Auth
- `apps/api`: Fastify API + Supabase Postgres
- `packages/shared`: shared types and Zod schemas

## Prerequisites
- Node.js 20+
- npm 10+
- Supabase project

## Setup
1. Copy `.env.example` to `.env` and fill all values.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run Supabase SQL:
   - `infra/supabase/migrations/001_init.sql`
   - `infra/supabase/seed_component_catalog.sql`
4. Run apps in separate terminals:
   ```bash
   npm run dev:api
   npm run dev:web
   ```

## API Base Path
- `http://localhost:4000/api/v1`

## Key Features Implemented
- Categorized component palette (Compute, Storage, Network, Security, API, Messaging, DevOps)
- Drag/drop nodes on canvas
- Directional labeled animated connectors
- Zoom, pan, snap-to-grid
- Selection inspector for node/edge edits
- Autosave draft + manual version save
- Export JSON and PNG

## Deployment Targets
- Web: Vercel
- API: Vercel Serverless (Fastify adapter entry: `apps/api/api/index.ts`)
- Data/Auth: Supabase
