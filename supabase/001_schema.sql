-- =============================================================
-- Quran Hifdh App — Supabase Migration 001
-- Creates all tables, indexes, and Row-Level Security policies
-- Run this in Supabase SQL Editor or via migration tooling
-- =============================================================

-- 0. Extensions
create extension if not exists "pgcrypto";

-- 1. Profiles (extends auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  timezone text default 'UTC',
  locale text default 'en',
  onboarding_completed boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. Memorisation goals
create table public.memorisation_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  goal_type text not null check (goal_type in ('surah','juz','juz-amma','whole-quran','custom-range')),
  start_reference jsonb,           -- {surahId, ayahNumber} or {juzNumber}
  end_reference jsonb,             -- {surahId, ayahNumber}
  target_date date,
  study_days text[] default array['mon','tue','wed','thu','fri','sat','sun'],
  daily_minutes int default 20,
  max_new_ayat int default 3,
  revision_only boolean default false,
  active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 3. Ayah progress
create table public.ayah_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  surah_number smallint not null check (surah_number between 1 and 114),
  ayah_number smallint not null,
  status text not null default 'learning' check (status in ('learning','reviewing','memorised')),
  best_accuracy smallint check (best_accuracy between 0 and 100),
  latest_accuracy smallint check (latest_accuracy between 0 and 100),
  attempt_count int default 0,
  next_review_at timestamptz,
  last_reviewed_at timestamptz,
  memorised_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, surah_number, ayah_number)
);

-- 4. Recitation attempts
create table public.recitation_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  surah_number smallint not null,
  ayah_number smallint not null,
  transcript text,
  accuracy smallint check (accuracy between 0 and 100),
  word_results_json jsonb,
  duration_seconds int,
  audio_path text,                  -- Supabase Storage path, nullable
  created_at timestamptz default now()
);

-- 5. Study sessions
create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz default now(),
  completed_at timestamptz,
  reviewed_count int default 0,
  new_count int default 0,
  average_accuracy smallint,
  session_plan_json jsonb,
  created_at timestamptz default now()
);

-- 6. Daily lessons
create table public.daily_lessons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_date date not null,
  plan_json jsonb,
  completion_json jsonb,
  status text default 'planned' check (status in ('planned','in-progress','completed','missed')),
  created_at timestamptz default now(),
  unique(user_id, lesson_date)
);

-- 7. Teacher preferences
create table public.teacher_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references public.profiles(id) on delete cascade,
  enabled boolean default true,
  teacher_name text default 'Noor',
  guidance_level text default 'normal' check (guidance_level in ('minimal','normal','detailed')),
  animation_enabled boolean default true,
  sound_enabled boolean default false,
  updated_at timestamptz default now()
);

-- 8. User settings (audio, data)
create table public.user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references public.profiles(id) on delete cascade,
  audio_retention text default 'latest' check (audio_retention in ('none','latest','all')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- =============================================================
-- Indexes
-- =============================================================
create index idx_ayah_progress_user on public.ayah_progress(user_id);
create index idx_ayah_progress_status on public.ayah_progress(user_id, status);
create index idx_attempts_user on public.recitation_attempts(user_id);
create index idx_sessions_user on public.study_sessions(user_id);
create index idx_daily_lessons_user_date on public.daily_lessons(user_id, lesson_date);
create index idx_goals_user on public.memorisation_goals(user_id);

-- =============================================================
-- Row Level Security
-- =============================================================
alter table public.profiles enable row level security;
alter table public.memorisation_goals enable row level security;
alter table public.ayah_progress enable row level security;
alter table public.recitation_attempts enable row level security;
alter table public.study_sessions enable row level security;
alter table public.daily_lessons enable row level security;
alter table public.teacher_preferences enable row level security;
alter table public.user_settings enable row level security;

-- Profiles: users can read/update their own
create policy "Profiles select own" on public.profiles
  for select using (auth.uid() = id);
create policy "Profiles insert own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "Profiles update own" on public.profiles
  for update using (auth.uid() = id);

-- Memorisation goals: users own their goals
create policy "Goals select own" on public.memorisation_goals
  for select using (auth.uid() = user_id);
create policy "Goals insert own" on public.memorisation_goals
  for insert with check (auth.uid() = user_id);
create policy "Goals update own" on public.memorisation_goals
  for update using (auth.uid() = user_id);
create policy "Goals delete own" on public.memorisation_goals
  for delete using (auth.uid() = user_id);

-- Ayah progress: users own their progress
create policy "Progress select own" on public.ayah_progress
  for select using (auth.uid() = user_id);
create policy "Progress insert own" on public.ayah_progress
  for insert with check (auth.uid() = user_id);
create policy "Progress update own" on public.ayah_progress
  for update using (auth.uid() = user_id);
create policy "Progress delete own" on public.ayah_progress
  for delete using (auth.uid() = user_id);

-- Recitation attempts: users own their attempts
create policy "Attempts select own" on public.recitation_attempts
  for select using (auth.uid() = user_id);
create policy "Attempts insert own" on public.recitation_attempts
  for insert with check (auth.uid() = user_id);
create policy "Attempts delete own" on public.recitation_attempts
  for delete using (auth.uid() = user_id);

-- Study sessions
create policy "Sessions select own" on public.study_sessions
  for select using (auth.uid() = user_id);
create policy "Sessions insert own" on public.study_sessions
  for insert with check (auth.uid() = user_id);

-- Daily lessons
create policy "Lessons select own" on public.daily_lessons
  for select using (auth.uid() = user_id);
create policy "Lessons insert or update own" on public.daily_lessons
  for insert with check (auth.uid() = user_id);
create policy "Lessons update own" on public.daily_lessons
  for update using (auth.uid() = user_id);

-- Teacher prefs
create policy "Teacher prefs select own" on public.teacher_preferences
  for select using (auth.uid() = user_id);
create policy "Teacher prefs upsert own" on public.teacher_preferences
  for insert with check (auth.uid() = user_id);
create policy "Teacher prefs update own" on public.teacher_preferences
  for update using (auth.uid() = user_id);

-- User settings
create policy "Settings select own" on public.user_settings
  for select using (auth.uid() = user_id);
create policy "Settings upsert own" on public.user_settings
  for insert with check (auth.uid() = user_id);
create policy "Settings update own" on public.user_settings
  for update using (auth.uid() = user_id);

-- =============================================================
-- Auto-create profile on signup
-- =============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', new.email));
  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
