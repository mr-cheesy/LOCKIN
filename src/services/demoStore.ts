import { addDays, setHours, setMinutes, subDays, subMinutes } from 'date-fns'
import {
  DEFAULT_USER_SETTINGS_VALUES,
  type AppNotification,
  type FocusSession,
  type Profile,
  type RankingEvent,
  type Task,
  type UserSettings,
} from '@/types/database'

const DEMO_STORAGE_KEY = 'lockin_demo_workspace_v1'
const DEMO_AUTH_KEY = 'lockin_demo_authenticated'
const DEMO_CONTACTS_KEY = 'lockin_demo_contact_submissions'

export const DEMO_USER_ID = '00000000-0000-4000-8000-000000000001'
export const DEMO_USER_EMAIL = 'demo.student@lockin.local'

export interface DemoPeer {
  id: string
  full_name: string
  username: string
  avatar_url: string | null
  daily_seconds: number
  sessions_count: number
  last_session_at: string
  is_global_public: boolean
}

export interface DemoStudyGroup {
  id: string
  name: string
  description: string
  invite_code: string
  created_by: string
  created_at: string
  updated_at: string
  member_ids: string[]
}

export interface DemoDatabase {
  profile: Profile
  settings: UserSettings
  tasks: Task[]
  focus_sessions: FocusSession[]
  notifications: AppNotification[]
  demo_peers: DemoPeer[]
  study_groups: DemoStudyGroup[]
  ranking_events: RankingEvent[]
}

function atTime(base: Date, hour: number, minute: number): string {
  return setMinutes(setHours(base, hour), minute).toISOString()
}

export function createSeedSocialData(now: Date = new Date()): {
  demo_peers: DemoPeer[]
  study_groups: DemoStudyGroup[]
  ranking_events: RankingEvent[]
} {
  const peerIds = {
    maya: '50000000-0000-4000-8000-000000000001',
    priya: '50000000-0000-4000-8000-000000000002',
    jordan: '50000000-0000-4000-8000-000000000003',
    samira: '50000000-0000-4000-8000-000000000004',
    ethan: '50000000-0000-4000-8000-000000000005',
    liam: '50000000-0000-4000-8000-000000000006',
  }

  const demo_peers: DemoPeer[] = [
    {
      id: peerIds.maya,
      full_name: 'Maya Lin',
      username: 'maya.lin',
      avatar_url: null,
      daily_seconds: 105 * 60, // 1h 45m
      sessions_count: 2,
      last_session_at: subMinutes(now, 24).toISOString(),
      is_global_public: true,
    },
    {
      id: peerIds.priya,
      full_name: 'Priya Nair',
      username: 'priya.n',
      avatar_url: null,
      daily_seconds: 92 * 60, // 1h 32m
      sessions_count: 2,
      last_session_at: subMinutes(now, 41).toISOString(),
      is_global_public: true,
    },
    {
      id: peerIds.jordan,
      full_name: 'Jordan Cole',
      username: 'jcole',
      avatar_url: null,
      daily_seconds: 75 * 60, // 1h 15m
      sessions_count: 2,
      last_session_at: subMinutes(now, 65).toISOString(),
      is_global_public: true,
    },
    {
      id: peerIds.samira,
      full_name: 'Samira Patel',
      username: 'samira.p',
      avatar_url: null,
      daily_seconds: 60 * 60, // 1h
      sessions_count: 1,
      last_session_at: subMinutes(now, 95).toISOString(),
      is_global_public: true,
    },
    {
      id: peerIds.ethan,
      full_name: 'Ethan Brooks',
      username: 'ebrooks',
      avatar_url: null,
      daily_seconds: 48 * 60, // 48m
      sessions_count: 1,
      last_session_at: subMinutes(now, 118).toISOString(),
      is_global_public: true,
    },
    {
      id: peerIds.liam,
      full_name: 'Liam Park',
      username: 'liam.park',
      avatar_url: null,
      daily_seconds: 30 * 60, // 30m
      sessions_count: 1,
      last_session_at: subMinutes(now, 145).toISOString(),
      is_global_public: true,
    },
  ]

  const groupIds = {
    csCircle: '60000000-0000-4000-8000-000000000001',
    examSprint: '60000000-0000-4000-8000-000000000002',
    joinableDemo: '60000000-0000-4000-8000-000000000003',
  }

  const study_groups: DemoStudyGroup[] = [
    {
      id: groupIds.csCircle,
      name: 'CS & Math Study Circle',
      description: 'Daily deep-work check-in for Linear Algebra and Algorithms.',
      invite_code: 'LOCK-CS26',
      created_by: DEMO_USER_ID,
      created_at: subDays(now, 14).toISOString(),
      updated_at: now.toISOString(),
      member_ids: [DEMO_USER_ID, peerIds.maya, peerIds.jordan, peerIds.samira],
    },
    {
      id: groupIds.examSprint,
      name: 'Finals Focus Pod',
      description: 'Quiet accountability group for afternoon & evening blocks.',
      invite_code: 'LOCK-EXAM',
      created_by: peerIds.priya,
      created_at: subDays(now, 9).toISOString(),
      updated_at: now.toISOString(),
      member_ids: [DEMO_USER_ID, peerIds.priya, peerIds.ethan],
    },
    {
      // Not joined initially so users can test joining via invite code "LOCK-DEMO"
      id: groupIds.joinableDemo,
      name: 'Library Quiet Club',
      description: 'Sample study group you can join using invite code LOCK-DEMO.',
      invite_code: 'LOCK-DEMO',
      created_by: peerIds.liam,
      created_at: subDays(now, 6).toISOString(),
      updated_at: now.toISOString(),
      member_ids: [peerIds.liam, peerIds.maya, peerIds.ethan],
    },
  ]

  const ranking_events: RankingEvent[] = [
    {
      id: '70000000-0000-4000-8000-000000000001',
      scope: 'global',
      group_id: null,
      group_name: null,
      actor_user_id: peerIds.maya,
      actor_name: 'Maya Lin',
      overtaken_user_id: peerIds.priya,
      overtaken_name: 'Priya Nair',
      event_type: 'new_leader',
      new_rank: 1,
      daily_seconds: 105 * 60,
      created_at: subMinutes(now, 24).toISOString(),
    },
    {
      id: '70000000-0000-4000-8000-000000000002',
      scope: 'group',
      group_id: groupIds.csCircle,
      group_name: 'CS & Math Study Circle',
      actor_user_id: peerIds.maya,
      actor_name: 'Maya Lin',
      overtaken_user_id: DEMO_USER_ID,
      overtaken_name: 'Alex Rivera',
      event_type: 'new_leader',
      new_rank: 1,
      daily_seconds: 105 * 60,
      created_at: subMinutes(now, 24).toISOString(),
    },
    {
      id: '70000000-0000-4000-8000-000000000003',
      scope: 'group',
      group_id: groupIds.csCircle,
      group_name: 'CS & Math Study Circle',
      actor_user_id: DEMO_USER_ID,
      actor_name: 'Alex Rivera',
      overtaken_user_id: peerIds.jordan,
      overtaken_name: 'Jordan Cole',
      event_type: 'overtake',
      new_rank: 2,
      daily_seconds: 85 * 60,
      created_at: subMinutes(now, 52).toISOString(),
    },
    {
      id: '70000000-0000-4000-8000-000000000004',
      scope: 'group',
      group_id: groupIds.examSprint,
      group_name: 'Finals Focus Pod',
      actor_user_id: peerIds.priya,
      actor_name: 'Priya Nair',
      overtaken_user_id: DEMO_USER_ID,
      overtaken_name: 'Alex Rivera',
      event_type: 'new_leader',
      new_rank: 1,
      daily_seconds: 92 * 60,
      created_at: subMinutes(now, 41).toISOString(),
    },
  ]

  return { demo_peers, study_groups, ranking_events }
}

export function createSeedDemoDatabase(): DemoDatabase {
  const now = new Date()
  const createdAt = subDays(now, 21).toISOString()

  const taskIds = {
    calculus: '10000000-0000-4000-8000-000000000001',
    algorithms: '10000000-0000-4000-8000-000000000002',
    physics: '10000000-0000-4000-8000-000000000003',
    economics: '10000000-0000-4000-8000-000000000004',
    history: '10000000-0000-4000-8000-000000000005',
    systems: '10000000-0000-4000-8000-000000000006',
    completed1: '10000000-0000-4000-8000-000000000007',
    completed2: '10000000-0000-4000-8000-000000000008',
  }

  const tasks: Task[] = [
    {
      id: taskIds.calculus,
      user_id: DEMO_USER_ID,
      title: 'Solve Linear Algebra eigenvalue problem set',
      description: 'Complete problems 4.1 through 4.8 and verify proofs for symmetric matrices.',
      subject: 'Mathematics',
      priority: 'high',
      status: 'in_progress',
      due_date: atTime(now, 19, 0),
      estimated_duration: 60,
      completed_at: null,
      created_at: subDays(now, 2).toISOString(),
      updated_at: now.toISOString(),
    },
    {
      id: taskIds.algorithms,
      user_id: DEMO_USER_ID,
      title: 'Implement Dijkstra shortest-path lab in TypeScript',
      description: 'Add binary heap priority queue and test edge cases with disconnected graphs.',
      subject: 'Computer Science',
      priority: 'high',
      status: 'pending',
      due_date: atTime(now, 21, 30),
      estimated_duration: 90,
      completed_at: null,
      created_at: subDays(now, 1).toISOString(),
      updated_at: now.toISOString(),
    },
    {
      id: taskIds.physics,
      user_id: DEMO_USER_ID,
      title: 'Review thermodynamics lecture notes (Ch. 6)',
      description: 'Summarize entropy laws and heat engine efficiency equations.',
      subject: 'Physics',
      priority: 'medium',
      status: 'pending',
      due_date: atTime(now, 17, 0),
      estimated_duration: 45,
      completed_at: null,
      created_at: subDays(now, 1).toISOString(),
      updated_at: now.toISOString(),
    },
    {
      id: taskIds.economics,
      user_id: DEMO_USER_ID,
      title: 'Draft macroeconomics monetary policy outline',
      description: 'Outline three main thesis arguments and cite two empirical papers.',
      subject: 'Economics',
      priority: 'medium',
      status: 'pending',
      due_date: atTime(addDays(now, 1), 16, 0),
      estimated_duration: 50,
      completed_at: null,
      created_at: subDays(now, 2).toISOString(),
      updated_at: now.toISOString(),
    },
    {
      id: taskIds.systems,
      user_id: DEMO_USER_ID,
      title: 'Read Operating Systems chapter on virtual memory',
      description: 'Focus on page tables, TLB caching, and page replacement algorithms.',
      subject: 'Computer Science',
      priority: 'low',
      status: 'pending',
      due_date: atTime(addDays(now, 3), 18, 0),
      estimated_duration: 60,
      completed_at: null,
      created_at: subDays(now, 3).toISOString(),
      updated_at: now.toISOString(),
    },
    {
      id: taskIds.history,
      user_id: DEMO_USER_ID,
      title: 'Prepare seminar discussion questions',
      description: 'Write 4 open-ended questions based on primary source readings.',
      subject: 'History',
      priority: 'low',
      status: 'pending',
      due_date: atTime(addDays(now, 4), 14, 0),
      estimated_duration: 30,
      completed_at: null,
      created_at: subDays(now, 2).toISOString(),
      updated_at: now.toISOString(),
    },
    {
      id: taskIds.completed1,
      user_id: DEMO_USER_ID,
      title: 'Finish Discrete Math induction worksheet',
      description: 'Checked all strong induction steps before submission.',
      subject: 'Mathematics',
      priority: 'high',
      status: 'completed',
      due_date: atTime(now, 12, 0),
      estimated_duration: 50,
      completed_at: atTime(now, 11, 20),
      created_at: subDays(now, 3).toISOString(),
      updated_at: atTime(now, 11, 20),
    },
    {
      id: taskIds.completed2,
      user_id: DEMO_USER_ID,
      title: 'Clean up Physics lab data tables',
      description: 'Calculated uncertainty margins and exported final plots.',
      subject: 'Physics',
      priority: 'medium',
      status: 'completed',
      due_date: atTime(subDays(now, 1), 18, 0),
      estimated_duration: 40,
      completed_at: atTime(subDays(now, 1), 17, 10),
      created_at: subDays(now, 4).toISOString(),
      updated_at: atTime(subDays(now, 1), 17, 10),
    },
  ]

  const sessionTemplates: Array<{
    daysAgo: number
    hour: number
    minutes: number
    taskId: string | null
    status: 'completed' | 'interrupted'
  }> = [
    { daysAgo: 0, hour: 9, minutes: 50, taskId: taskIds.completed1, status: 'completed' },
    { daysAgo: 0, hour: 11, minutes: 35, taskId: taskIds.calculus, status: 'completed' },
    { daysAgo: 1, hour: 10, minutes: 50, taskId: taskIds.algorithms, status: 'completed' },
    { daysAgo: 1, hour: 14, minutes: 50, taskId: taskIds.completed2, status: 'completed' },
    { daysAgo: 1, hour: 16, minutes: 45, taskId: taskIds.calculus, status: 'completed' },
    { daysAgo: 2, hour: 9, minutes: 50, taskId: taskIds.physics, status: 'completed' },
    { daysAgo: 2, hour: 15, minutes: 50, taskId: taskIds.economics, status: 'completed' },
    { daysAgo: 3, hour: 11, minutes: 50, taskId: taskIds.systems, status: 'completed' },
    { daysAgo: 3, hour: 16, minutes: 25, taskId: taskIds.calculus, status: 'interrupted' },
    { daysAgo: 4, hour: 10, minutes: 50, taskId: taskIds.algorithms, status: 'completed' },
    { daysAgo: 4, hour: 14, minutes: 50, taskId: taskIds.algorithms, status: 'completed' },
    { daysAgo: 5, hour: 13, minutes: 50, taskId: taskIds.history, status: 'completed' },
    { daysAgo: 6, hour: 10, minutes: 40, taskId: taskIds.physics, status: 'completed' },
    { daysAgo: 8, hour: 11, minutes: 50, taskId: taskIds.calculus, status: 'completed' },
    { daysAgo: 9, hour: 15, minutes: 50, taskId: taskIds.economics, status: 'completed' },
    { daysAgo: 11, hour: 9, minutes: 50, taskId: taskIds.algorithms, status: 'completed' },
    { daysAgo: 12, hour: 14, minutes: 50, taskId: taskIds.calculus, status: 'completed' },
  ]

  const focus_sessions: FocusSession[] = sessionTemplates.map((item, idx) => {
    const startDate = setMinutes(setHours(subDays(now, item.daysAgo), item.hour), 0)
    const endDate = new Date(startDate.getTime() + item.minutes * 60 * 1000)
    return {
      id: `20000000-0000-4000-8000-${String(idx + 1).padStart(12, '0')}`,
      user_id: DEMO_USER_ID,
      task_id: item.taskId,
      session_type: 'focus',
      started_at: startDate.toISOString(),
      ended_at: endDate.toISOString(),
      duration_seconds: item.minutes * 60,
      status: item.status,
      distractions_count: item.status === 'interrupted' ? 2 : 0,
      created_at: endDate.toISOString(),
    }
  })

  const notifications: AppNotification[] = [
    {
      id: '30000000-0000-4000-8000-000000000001',
      user_id: DEMO_USER_ID,
      title: 'New leader in CS & Math Study Circle',
      message: 'Maya Lin passed your daily focus time (1h 45m today) to take #1.',
      type: 'new_leader',
      is_read: false,
      dedupe_key: 'demo-seed-leader-1',
      created_at: subMinutes(now, 24).toISOString(),
    },
    {
      id: '30000000-0000-4000-8000-000000000002',
      user_id: DEMO_USER_ID,
      title: 'Focus session completed',
      message: 'You completed a 50-minute focus session on "Finish Discrete Math induction worksheet".',
      type: 'focus_completed',
      is_read: false,
      dedupe_key: 'demo-seed-focus-1',
      created_at: atTime(now, 9, 50),
    },
    {
      id: '30000000-0000-4000-8000-000000000003',
      user_id: DEMO_USER_ID,
      title: 'Weekly progress ready',
      message: 'Your focus activity for the past 7 days is updated in Progress.',
      type: 'weekly_summary',
      is_read: true,
      dedupe_key: 'demo-seed-weekly-1',
      created_at: subDays(now, 1).toISOString(),
    },
  ]

  const social = createSeedSocialData(now)

  return {
    profile: {
      id: DEMO_USER_ID,
      full_name: 'Alex Rivera',
      username: 'alex.demo',
      bio: 'Computer Science & Applied Math student. Exploring LOCKIN in local Demo Mode.',
      avatar_url: null,
      created_at: createdAt,
      updated_at: now.toISOString(),
    },
    settings: {
      id: '40000000-0000-4000-8000-000000000001',
      user_id: DEMO_USER_ID,
      ...DEFAULT_USER_SETTINGS_VALUES,
      profile_visibility: 'public',
      created_at: createdAt,
      updated_at: now.toISOString(),
    },
    tasks,
    focus_sessions,
    notifications,
    ...social,
  }
}

export function loadDemoDatabase(): DemoDatabase {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DemoDatabase>
      if (parsed && parsed.profile && parsed.settings && Array.isArray(parsed.tasks)) {
        // Gracefully upgrade existing localStorage demo snapshots with social/ranking tables
        if (
          !Array.isArray(parsed.demo_peers) ||
          !Array.isArray(parsed.study_groups) ||
          !Array.isArray(parsed.ranking_events)
        ) {
          const social = createSeedSocialData(new Date())
          const upgraded: DemoDatabase = {
            ...(parsed as DemoDatabase),
            demo_peers: parsed.demo_peers || social.demo_peers,
            study_groups: parsed.study_groups || social.study_groups,
            ranking_events: parsed.ranking_events || social.ranking_events,
          }
          saveDemoDatabase(upgraded)
          return upgraded
        }
        return parsed as DemoDatabase
      }
    }
  } catch {
    // Fall back to fresh seed
  }
  const seeded = createSeedDemoDatabase()
  saveDemoDatabase(seeded)
  return seeded
}

export function saveDemoDatabase(db: DemoDatabase): void {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(db))
  } catch {
    // Storage quota exceeded or restricted
  }
}

export function resetDemoDatabase(): DemoDatabase {
  const seeded = createSeedDemoDatabase()
  saveDemoDatabase(seeded)
  return seeded
}

export function clearDemoDatabase(): void {
  localStorage.removeItem(DEMO_STORAGE_KEY)
  localStorage.removeItem(DEMO_AUTH_KEY)
}

export function isDemoSessionActive(): boolean {
  return localStorage.getItem(DEMO_AUTH_KEY) === 'true'
}

export function setDemoSessionActive(active: boolean): void {
  if (active) {
    localStorage.setItem(DEMO_AUTH_KEY, 'true')
  } else {
    localStorage.removeItem(DEMO_AUTH_KEY)
  }
}

export function saveDemoContactSubmission(payload: {
  name: string
  email: string
  subject: string
  message: string
}): void {
  try {
    const existingRaw = localStorage.getItem(DEMO_CONTACTS_KEY)
    const existing = existingRaw ? (JSON.parse(existingRaw) as unknown[]) : []
    existing.unshift({
      ...payload,
      created_at: new Date().toISOString(),
    })
    localStorage.setItem(DEMO_CONTACTS_KEY, JSON.stringify(existing.slice(0, 20)))
  } catch {
    // Ignore storage issues
  }
}
