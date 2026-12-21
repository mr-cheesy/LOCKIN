-- ============================================================================
-- LOCKIN PostgreSQL Schema (Auto-applied on boot for Render PostgreSQL)
-- Uses PostgreSQL 13+ built-in gen_random_uuid() (no superuser extensions needed)
-- ============================================================================

create or replace function handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. USERS & PROFILES
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  full_name text not null default '',
  username text unique,
  bio text not null default '',
  avatar_url text,
  email_verified boolean not null default true,
  reset_token_hash text,
  reset_token_expires_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint users_username_format check (
    username is null or (
      char_length(username) between 3 and 30
      and username ~ '^[a-z0-9_.-]+$'
    )
  )
);

create index if not exists idx_users_email on users (lower(email));
create index if not exists idx_users_username on users (username);

drop trigger if exists trg_users_updated_at on users;
create trigger trg_users_updated_at
  before update on users
  for each row execute function handle_updated_at();

-- 2. USER SETTINGS
create table if not exists user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references users (id) on delete cascade,
  theme text not null default 'dark' check (theme in ('dark', 'light', 'system')),
  accent_color text not null default 'lime' check (accent_color in ('lime', 'sky', 'amber', 'coral', 'violet')),
  daily_focus_goal integer not null default 180 check (daily_focus_goal between 15 and 960),
  focus_duration integer not null default 50 check (focus_duration between 5 and 180),
  short_break_duration integer not null default 10 check (short_break_duration between 1 and 60),
  long_break_duration integer not null default 20 check (long_break_duration between 5 and 90),
  default_task_priority text not null default 'medium' check (default_task_priority in ('low', 'medium', 'high')),
  language text not null default 'en',
  time_format text not null default '12h' check (time_format in ('12h', '24h')),
  first_day_of_week text not null default 'monday' check (first_day_of_week in ('monday', 'sunday')),
  timezone text not null default 'UTC',
  auto_start_breaks boolean not null default false,
  sound_enabled boolean not null default true,
  profile_visibility text not null default 'private' check (profile_visibility in ('private', 'public')),
  analytics_enabled boolean not null default true,
  notification_preferences jsonb not null default '{
    "task_reminders": true,
    "focus_completion": true,
    "daily_reminders": true,
    "weekly_summary": true
  }'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_user_settings_updated_at on user_settings;
create trigger trg_user_settings_updated_at
  before update on user_settings
  for each row execute function handle_updated_at();

-- 3. TASKS
create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0 and char_length(title) <= 200),
  description text not null default '' check (char_length(description) <= 2000),
  subject text not null default 'General' check (char_length(subject) <= 60),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed')),
  due_date timestamptz,
  estimated_duration integer check (estimated_duration is null or (estimated_duration > 0 and estimated_duration <= 1440)),
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_tasks_user_id on tasks (user_id);
create index if not exists idx_tasks_user_status on tasks (user_id, status);
create index if not exists idx_tasks_user_due_date on tasks (user_id, due_date);

drop trigger if exists trg_tasks_updated_at on tasks;
create trigger trg_tasks_updated_at
  before update on tasks
  for each row execute function handle_updated_at();

-- 4. FOCUS SESSIONS
create table if not exists focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  task_id uuid references tasks (id) on delete set null,
  session_type text not null default 'focus' check (session_type in ('focus', 'short_break', 'long_break')),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  duration_seconds integer not null check (duration_seconds >= 0 and duration_seconds <= 86400),
  status text not null check (status in ('completed', 'interrupted')),
  distractions_count integer not null default 0 check (distractions_count >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  constraint focus_sessions_time_order check (ended_at >= started_at)
);

create index if not exists idx_focus_sessions_user_started on focus_sessions (user_id, started_at desc);
create index if not exists idx_focus_sessions_task_id on focus_sessions (task_id);

-- 5. NOTIFICATIONS
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0 and char_length(title) <= 160),
  message text not null check (char_length(message) <= 600),
  type text not null default 'system' check (
    type in ('task_reminder', 'focus_completed', 'weekly_summary', 'rank_overtake', 'new_leader', 'system')
  ),
  is_read boolean not null default false,
  dedupe_key text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_notifications_user_created on notifications (user_id, created_at desc);
create unique index if not exists idx_notifications_user_dedupe on notifications (user_id, dedupe_key) where dedupe_key is not null;

-- 6. STUDY GROUPS & MEMBERS
create table if not exists study_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 60),
  description text not null default '' check (char_length(description) <= 240),
  invite_code text not null unique check (char_length(invite_code) between 4 and 16),
  created_by uuid not null references users (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_study_groups_invite_code on study_groups (upper(invite_code));

drop trigger if exists trg_study_groups_updated_at on study_groups;
create trigger trg_study_groups_updated_at
  before update on study_groups
  for each row execute function handle_updated_at();

create table if not exists study_group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references study_groups (id) on delete cascade,
  user_id uuid not null references users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default timezone('utc', now()),
  unique (group_id, user_id)
);

create index if not exists idx_study_group_members_group on study_group_members (group_id);
create index if not exists idx_study_group_members_user on study_group_members (user_id);

-- 7. RANKING EVENTS (OVERTAKES & NEW LEADERS)
create table if not exists ranking_events (
  id uuid primary key default gen_random_uuid(),
  scope text not null check (scope in ('global', 'group')),
  group_id uuid references study_groups (id) on delete cascade,
  actor_user_id uuid not null references users (id) on delete cascade,
  overtaken_user_id uuid references users (id) on delete set null,
  event_type text not null check (event_type in ('new_leader', 'overtake')),
  new_rank integer not null check (new_rank >= 1),
  daily_seconds integer not null check (daily_seconds >= 0),
  day_key date not null default (timezone('utc', now()))::date,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_ranking_events_scope_day on ranking_events (scope, day_key, created_at desc);
create index if not exists idx_ranking_events_group_day on ranking_events (group_id, day_key, created_at desc);

-- 8. CONTACT SUBMISSIONS
create table if not exists contact_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users (id) on delete set null,
  name text not null check (char_length(trim(name)) between 2 and 120),
  email text not null check (char_length(trim(email)) between 3 and 254),
  subject text not null check (char_length(trim(subject)) between 3 and 200),
  message text not null check (char_length(trim(message)) between 10 and 4000),
  created_at timestamptz not null default timezone('utc', now())
);
