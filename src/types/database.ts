export type TaskPriority = 'low' | 'medium' | 'high'
export type TaskStatus = 'pending' | 'in_progress' | 'completed'
export type SessionType = 'focus' | 'short_break' | 'long_break'
export type SessionStatus = 'completed' | 'interrupted'
export type ThemeMode = 'dark' | 'light' | 'system'
export type AccentColor = 'lime' | 'sky' | 'amber' | 'coral' | 'violet'
export type TimeFormat = '12h' | '24h'
export type FirstDayOfWeek = 'monday' | 'sunday'
export type ProfileVisibility = 'private' | 'public'
export type NotificationType =
  | 'task_reminder'
  | 'focus_completed'
  | 'weekly_summary'
  | 'rank_overtake'
  | 'new_leader'
  | 'system'

export interface RankingEntry {
  user_id: string
  full_name: string
  username: string | null
  avatar_url: string | null
  total_seconds: number
  sessions_count: number
  last_session_at: string | null
  rank: number
  is_current_user?: boolean
  role?: 'owner' | 'member'
}

export interface StudyGroup {
  id: string
  name: string
  description: string
  invite_code: string
  created_by: string
  created_at: string
  updated_at: string
  member_count: number
  members: RankingEntry[]
  leader: RankingEntry | null
  my_role: 'owner' | 'member'
}

export interface CreateGroupInput {
  name: string
  description?: string
}

export interface RankingEvent {
  id: string
  scope: 'global' | 'group'
  group_id: string | null
  group_name: string | null
  actor_user_id: string
  actor_name: string
  overtaken_user_id: string | null
  overtaken_name: string | null
  event_type: 'new_leader' | 'overtake'
  new_rank: number
  daily_seconds: number
  created_at: string
}

export interface Profile {
  id: string
  full_name: string
  username: string | null
  bio: string
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export interface Task {
  id: string
  user_id: string
  title: string
  description: string
  subject: string
  priority: TaskPriority
  status: TaskStatus
  due_date: string | null
  estimated_duration: number | null
  completed_at: string | null
  created_at: string
  updated_at: string
}

export interface FocusSession {
  id: string
  user_id: string
  task_id: string | null
  session_type: SessionType
  started_at: string
  ended_at: string
  duration_seconds: number
  status: SessionStatus
  distractions_count: number
  created_at: string
}

export interface NotificationPreferences {
  task_reminders: boolean
  focus_completion: boolean
  daily_reminders: boolean
  weekly_summary: boolean
}

export interface UserSettings {
  id: string
  user_id: string
  theme: ThemeMode
  accent_color: AccentColor
  daily_focus_goal: number // minutes
  focus_duration: number // minutes
  short_break_duration: number // minutes
  long_break_duration: number // minutes
  default_task_priority: TaskPriority
  language: string
  time_format: TimeFormat
  first_day_of_week: FirstDayOfWeek
  timezone: string
  auto_start_breaks: boolean
  sound_enabled: boolean
  profile_visibility: ProfileVisibility
  analytics_enabled: boolean
  notification_preferences: NotificationPreferences
  created_at: string
  updated_at: string
}

export interface AppNotification {
  id: string
  user_id: string
  title: string
  message: string
  type: NotificationType
  is_read: boolean
  dedupe_key: string | null
  created_at: string
}

export interface ContactSubmissionInput {
  name: string
  email: string
  subject: string
  message: string
  user_id?: string | null
}

export interface AuthUser {
  id: string
  email: string
  provider: 'email' | 'google' | 'demo'
  emailConfirmed: boolean
  createdAt: string
}

export interface CreateTaskInput {
  title: string
  description?: string
  subject?: string
  priority?: TaskPriority
  status?: TaskStatus
  due_date?: string | null
  estimated_duration?: number | null
}

export interface UpdateTaskInput {
  title?: string
  description?: string
  subject?: string
  priority?: TaskPriority
  status?: TaskStatus
  due_date?: string | null
  estimated_duration?: number | null
  completed_at?: string | null
}

export interface CreateFocusSessionInput {
  id: string
  task_id: string | null
  session_type: SessionType
  started_at: string
  ended_at: string
  duration_seconds: number
  status: SessionStatus
  distractions_count?: number
}

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  task_reminders: true,
  focus_completion: true,
  daily_reminders: true,
  weekly_summary: true,
}

export const DEFAULT_USER_SETTINGS_VALUES = {
  theme: 'dark' as ThemeMode,
  accent_color: 'lime' as AccentColor,
  daily_focus_goal: 180,
  focus_duration: 50,
  short_break_duration: 10,
  long_break_duration: 20,
  default_task_priority: 'medium' as TaskPriority,
  language: 'en',
  time_format: '12h' as TimeFormat,
  first_day_of_week: 'monday' as FirstDayOfWeek,
  timezone:
    typeof Intl !== 'undefined'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
      : 'UTC',
  auto_start_breaks: false,
  sound_enabled: true,
  profile_visibility: 'private' as ProfileVisibility,
  analytics_enabled: true,
  notification_preferences: DEFAULT_NOTIFICATION_PREFERENCES,
}

export const SUBJECT_PRESETS = [
  'Mathematics',
  'Computer Science',
  'Physics',
  'Biology',
  'Chemistry',
  'History',
  'Literature',
  'Economics',
  'Design',
  'General',
] as const
