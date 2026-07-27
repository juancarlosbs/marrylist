create type gift_type as enum ('vaquinha', 'item');

create table gifts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  image_url text,
  type gift_type not null,
  goal_cents integer,
  price_cents integer,
  store_url text,
  created_at timestamptz not null default now()
);

create table contributions (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid not null references gifts(id) on delete cascade,
  guest_name text not null,
  message text not null default '',
  amount_cents integer not null check (amount_cents > 0),
  client_token uuid not null unique,
  created_at timestamptz not null default now()
);

create table reservations (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid not null unique references gifts(id) on delete cascade,
  guest_name text not null,
  message text not null default '',
  client_token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now()
);

-- RLS is enabled with no policies: every table is fully deny-by-default for
-- the anon/authenticated roles. The app never talks to Supabase from the
-- browser — all reads and writes go through Next.js server code using the
-- service role key, which bypasses RLS. This keeps guest names/messages and
-- full table contents from being readable via a direct REST call using the
-- public anon key.
alter table gifts enable row level security;
alter table contributions enable row level security;
alter table reservations enable row level security;
