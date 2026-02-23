create extension if not exists pgcrypto;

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

alter table diagrams enable row level security;
alter table diagram_versions enable row level security;
alter table profiles enable row level security;
alter table component_catalog enable row level security;

drop policy if exists "diagrams_owner_select" on diagrams;
create policy "diagrams_owner_select"
  on diagrams for select using (auth.uid() = owner_id);

drop policy if exists "diagrams_owner_insert" on diagrams;
create policy "diagrams_owner_insert"
  on diagrams for insert with check (auth.uid() = owner_id);

drop policy if exists "diagrams_owner_update" on diagrams;
create policy "diagrams_owner_update"
  on diagrams for update using (auth.uid() = owner_id);

drop policy if exists "diagrams_owner_delete" on diagrams;
create policy "diagrams_owner_delete"
  on diagrams for delete using (auth.uid() = owner_id);

drop policy if exists "versions_owner_select" on diagram_versions;
create policy "versions_owner_select"
  on diagram_versions for select
  using (
    exists (
      select 1 from diagrams d
      where d.id = diagram_versions.diagram_id
      and d.owner_id = auth.uid()
    )
  );

drop policy if exists "versions_owner_insert" on diagram_versions;
create policy "versions_owner_insert"
  on diagram_versions for insert
  with check (
    exists (
      select 1 from diagrams d
      where d.id = diagram_versions.diagram_id
      and d.owner_id = auth.uid()
    )
  );

drop policy if exists "profiles_owner_select" on profiles;
create policy "profiles_owner_select"
  on profiles for select using (auth.uid() = id);

drop policy if exists "profiles_owner_insert" on profiles;
create policy "profiles_owner_insert"
  on profiles for insert with check (auth.uid() = id);

drop policy if exists "profiles_owner_update" on profiles;
create policy "profiles_owner_update"
  on profiles for update using (auth.uid() = id);

drop policy if exists "catalog_read_authenticated" on component_catalog;
create policy "catalog_read_authenticated"
  on component_catalog for select using (auth.role() = 'authenticated');
