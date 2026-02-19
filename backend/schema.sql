create extension if not exists "pgcrypto";

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text not null,
  verified boolean not null default false,
  verification_token text,
  reset_token text,
  created_at timestamptz not null default now()
);

create table if not exists favorites (
  user_id uuid not null references users(id) on delete cascade,
  pair text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, pair)
);
