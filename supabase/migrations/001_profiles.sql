-- Run this in your Supabase SQL Editor (Dashboard → SQL Editor → New Query)
-- or via: supabase db push (if using Supabase CLI)

create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  user_type   text not null check (user_type in ('cyclist', 'walker', 'aqi_avoider', 'casual')),
  created_at  timestamptz default now()
);

-- Row-level security: each user can only read/write their own row
alter table public.profiles enable row level security;

create policy "Users can manage own profile"
  on public.profiles
  for all
  using  (auth.uid() = id)
  with check (auth.uid() = id);

-- Optional: auto-create profile row on new signup with a default type
-- (The app's onboarding will upsert this with the real type)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  -- Profile is intentionally NOT inserted here; onboarding does it.
  return new;
end;
$$;
