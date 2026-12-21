import { apiFetch, checkBackendReady, hasExplicitApiUrl } from '@/lib/api'
import {
  loadDemoDatabase,
  saveDemoContactSubmission,
  saveDemoDatabase,
} from '@/services/demoStore'
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  type AppNotification,
  type ContactSubmissionInput,
  type CreateFocusSessionInput,
  type CreateTaskInput,
  type FocusSession,
  type NotificationType,
  type Profile,
  type Task,
  type UpdateTaskInput,
  type UserSettings,
} from '@/types/database'
import { generateUuid } from '@/utils/formatters'

export interface ServerFocusAnnouncement {
  toastTitle: string
  toastDescription: string
  event_type: 'new_leader' | 'overtake'
}

// ============================================================================
// PROFILES
// ============================================================================
export const profileService = {
  async get(_userId: string, isDemoMode: boolean): Promise<Profile> {
    if (isDemoMode) {
      return loadDemoDatabase().profile
    }
    return apiFetch<Profile>('/api/profile')
  },

  async update(
    _userId: string,
    updates: Partial<
      Pick<Profile, 'full_name' | 'username' | 'bio' | 'avatar_url'>
    >,
    isDemoMode: boolean,
  ): Promise<Profile> {
    const cleanUpdates: Partial<
      Pick<Profile, 'full_name' | 'username' | 'bio' | 'avatar_url'>
    > = { ...updates }
    if (updates.username !== undefined) {
      cleanUpdates.username = updates.username?.trim().toLowerCase() || null
    }

    if (isDemoMode) {
      const dbLocal = loadDemoDatabase()
      dbLocal.profile = {
        ...dbLocal.profile,
        ...cleanUpdates,
        updated_at: new Date().toISOString(),
      }
      saveDemoDatabase(dbLocal)
      return dbLocal.profile
    }

    return apiFetch<Profile>('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(cleanUpdates),
    })
  },

  async uploadAvatar(
    _userId: string,
    file: File,
    _isDemoMode: boolean,
  ): Promise<string> {
    if (file.size > 2 * 1024 * 1024) {
      throw new Error('Avatar image must be smaller than 2 MB.')
    }
    if (!file.type.startsWith('image/')) {
      throw new Error(
        'Please upload a valid image file (PNG, JPG, WebP, or GIF).',
      )
    }

    // Store validated image data URL directly so avatars persist across Render deploys
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result)
        } else {
          reject(new Error('Could not read image file.'))
        }
      }
      reader.onerror = () => reject(new Error('Could not read image file.'))
      reader.readAsDataURL(file)
    })
  },
}

// ============================================================================
// USER SETTINGS
// ============================================================================
export const settingsService = {
  async get(_userId: string, isDemoMode: boolean): Promise<UserSettings> {
    if (isDemoMode) {
      return loadDemoDatabase().settings
    }
    const row = await apiFetch<UserSettings>('/api/settings')
    return {
      ...row,
      notification_preferences: {
        ...DEFAULT_NOTIFICATION_PREFERENCES,
        ...(row.notification_preferences || {}),
      },
    }
  },

  async update(
    _userId: string,
    updates: Partial<
      Omit<UserSettings, 'id' | 'user_id' | 'created_at' | 'updated_at'>
    >,
    isDemoMode: boolean,
  ): Promise<UserSettings> {
    if (isDemoMode) {
      const dbLocal = loadDemoDatabase()
      dbLocal.settings = {
        ...dbLocal.settings,
        ...updates,
        notification_preferences: updates.notification_preferences
          ? {
              ...dbLocal.settings.notification_preferences,
              ...updates.notification_preferences,
            }
          : dbLocal.settings.notification_preferences,
        updated_at: new Date().toISOString(),
      }
      saveDemoDatabase(dbLocal)
      return dbLocal.settings
    }

    return apiFetch<UserSettings>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    })
  },
}

// ============================================================================
// TASKS
// ============================================================================
export const tasksService = {
  async list(_userId: string, isDemoMode: boolean): Promise<Task[]> {
    if (isDemoMode) {
      return loadDemoDatabase().tasks
    }
    const res = await apiFetch<{ tasks: Task[] }>('/api/tasks')
    return res.tasks
  },

  async create(
    userId: string,
    input: CreateTaskInput,
    isDemoMode: boolean,
  ): Promise<Task> {
    if (isDemoMode) {
      const now = new Date().toISOString()
      const status = input.status || 'pending'
      const newTask: Task = {
        id: generateUuid(),
        user_id: userId,
        title: input.title.trim(),
        description: (input.description || '').trim(),
        subject: (input.subject || 'General').trim() || 'General',
        priority: input.priority || 'medium',
        status,
        due_date: input.due_date || null,
        estimated_duration: input.estimated_duration ?? null,
        completed_at: status === 'completed' ? now : null,
        created_at: now,
        updated_at: now,
      }
      const dbLocal = loadDemoDatabase()
      dbLocal.tasks = [newTask, ...dbLocal.tasks]
      saveDemoDatabase(dbLocal)
      return newTask
    }

    return apiFetch<Task>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  async update(
    _userId: string,
    taskId: string,
    updates: UpdateTaskInput,
    isDemoMode: boolean,
  ): Promise<Task> {
    const patch: UpdateTaskInput = { ...updates }
    if (patch.status === 'completed' && patch.completed_at === undefined) {
      patch.completed_at = new Date().toISOString()
    } else if (patch.status && patch.status !== 'completed') {
      patch.completed_at = null
    }

    if (isDemoMode) {
      const dbLocal = loadDemoDatabase()
      const index = dbLocal.tasks.findIndex((t) => t.id === taskId)
      if (index === -1) throw new Error('Task not found.')
      const updated: Task = {
        ...dbLocal.tasks[index],
        ...patch,
        updated_at: new Date().toISOString(),
      }
      dbLocal.tasks[index] = updated
      saveDemoDatabase(dbLocal)
      return updated
    }

    return apiFetch<Task>(`/api/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    })
  },

  async remove(
    _userId: string,
    taskId: string,
    isDemoMode: boolean,
  ): Promise<void> {
    if (isDemoMode) {
      const dbLocal = loadDemoDatabase()
      dbLocal.tasks = dbLocal.tasks.filter((t) => t.id !== taskId)
      saveDemoDatabase(dbLocal)
      return
    }

    await apiFetch(`/api/tasks/${taskId}`, { method: 'DELETE' })
  },
}

// ============================================================================
// FOCUS SESSIONS
// ============================================================================
export const focusService = {
  async list(_userId: string, isDemoMode: boolean): Promise<FocusSession[]> {
    if (isDemoMode) {
      return loadDemoDatabase().focus_sessions
    }
    const res = await apiFetch<{ sessions: FocusSession[] }>(
      '/api/focus-sessions',
    )
    return res.sessions
  },

  async record(
    userId: string,
    input: CreateFocusSessionInput,
    isDemoMode: boolean,
  ): Promise<{
    session: FocusSession
    announcements: ServerFocusAnnouncement[]
  }> {
    if (isDemoMode) {
      const session: FocusSession = {
        id: input.id,
        user_id: userId,
        task_id: input.task_id,
        session_type: input.session_type,
        started_at: input.started_at,
        ended_at: input.ended_at,
        duration_seconds: Math.max(0, Math.round(input.duration_seconds)),
        status: input.status,
        distractions_count: input.distractions_count ?? 0,
        created_at: new Date().toISOString(),
      }
      const dbLocal = loadDemoDatabase()
      const existingIdx = dbLocal.focus_sessions.findIndex(
        (s) => s.id === session.id,
      )
      if (existingIdx >= 0) {
        dbLocal.focus_sessions[existingIdx] = session
      } else {
        dbLocal.focus_sessions = [session, ...dbLocal.focus_sessions]
      }
      saveDemoDatabase(dbLocal)
      return { session, announcements: [] }
    }

    return apiFetch<{
      session: FocusSession
      announcements: ServerFocusAnnouncement[]
    }>('/api/focus-sessions', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },
}

// ============================================================================
// NOTIFICATIONS
// ============================================================================
export const notificationsService = {
  async list(_userId: string, isDemoMode: boolean): Promise<AppNotification[]> {
    if (isDemoMode) {
      return loadDemoDatabase().notifications
    }
    const res = await apiFetch<{ notifications: AppNotification[] }>(
      '/api/notifications',
    )
    return res.notifications
  },

  async create(
    userId: string,
    input: {
      title: string
      message: string
      type: NotificationType
      dedupe_key?: string | null
    },
    isDemoMode: boolean,
  ): Promise<AppNotification | null> {
    if (isDemoMode) {
      const dbLocal = loadDemoDatabase()
      if (
        input.dedupe_key &&
        dbLocal.notifications.some((n) => n.dedupe_key === input.dedupe_key)
      ) {
        return null
      }
      const created: AppNotification = {
        id: generateUuid(),
        user_id: userId,
        title: input.title,
        message: input.message,
        type: input.type,
        is_read: false,
        dedupe_key: input.dedupe_key || null,
        created_at: new Date().toISOString(),
      }
      dbLocal.notifications = [created, ...dbLocal.notifications]
      saveDemoDatabase(dbLocal)
      return created
    }

    const res = await apiFetch<{ notification: AppNotification | null }>(
      '/api/notifications',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    )
    return res.notification
  },

  async markAsRead(
    _userId: string,
    notificationId: string,
    isDemoMode: boolean,
  ): Promise<void> {
    if (isDemoMode) {
      const dbLocal = loadDemoDatabase()
      dbLocal.notifications = dbLocal.notifications.map((n) =>
        n.id === notificationId ? { ...n, is_read: true } : n,
      )
      saveDemoDatabase(dbLocal)
      return
    }
    await apiFetch(`/api/notifications/${notificationId}/read`, {
      method: 'PATCH',
    })
  },

  async markAllAsRead(_userId: string, isDemoMode: boolean): Promise<void> {
    if (isDemoMode) {
      const dbLocal = loadDemoDatabase()
      dbLocal.notifications = dbLocal.notifications.map((n) => ({
        ...n,
        is_read: true,
      }))
      saveDemoDatabase(dbLocal)
      return
    }
    await apiFetch('/api/notifications/read-all', { method: 'POST' })
  },

  async clearAll(_userId: string, isDemoMode: boolean): Promise<void> {
    if (isDemoMode) {
      const dbLocal = loadDemoDatabase()
      dbLocal.notifications = []
      saveDemoDatabase(dbLocal)
      return
    }
    await apiFetch('/api/notifications', { method: 'DELETE' })
  },
}

// ============================================================================
// CONTACT SUBMISSIONS
// ============================================================================
export const contactService = {
  async submit(
    input: ContactSubmissionInput,
  ): Promise<{ mode: 'server' | 'demo' }> {
    const backendLive = hasExplicitApiUrl || (await checkBackendReady())
    if (!backendLive) {
      saveDemoContactSubmission({
        name: input.name.trim(),
        email: input.email.trim(),
        subject: input.subject.trim(),
        message: input.message.trim(),
      })
      return { mode: 'demo' }
    }

    await apiFetch('/api/contact', {
      method: 'POST',
      body: JSON.stringify({
        name: input.name.trim(),
        email: input.email.trim(),
        subject: input.subject.trim(),
        message: input.message.trim(),
      }),
    })
    return { mode: 'server' }
  },
}

// ============================================================================
// ACCOUNT DATA EXPORT
// ============================================================================
export const accountService = {
  async exportData(userId: string, isDemoMode: boolean) {
    if (isDemoMode) {
      const dbLocal = loadDemoDatabase()
      return {
        exported_at: new Date().toISOString(),
        source: 'lockin-demo-local',
        user_id: userId,
        profile: dbLocal.profile,
        settings: dbLocal.settings,
        tasks: dbLocal.tasks,
        focus_sessions: dbLocal.focus_sessions,
        notifications: dbLocal.notifications,
      }
    }

    return apiFetch('/api/account/export')
  },
}
