import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { format, isPast, isToday, parseISO, subDays } from 'date-fns'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import {
  focusService,
  notificationsService,
  tasksService,
} from '@/services/dataService'
import {
  getUserTodayFocusStats,
  rankingsService,
} from '@/services/rankingsService'
import type {
  AppNotification,
  CreateFocusSessionInput,
  CreateTaskInput,
  FocusSession,
  NotificationType,
  Task,
  UpdateTaskInput,
} from '@/types/database'

interface WorkspaceContextValue {
  tasks: Task[]
  focusSessions: FocusSession[]
  notifications: AppNotification[]
  unreadNotificationCount: number
  loading: boolean
  refreshAll: () => Promise<void>
  createTask: (input: CreateTaskInput) => Promise<Task>
  updateTask: (taskId: string, updates: UpdateTaskInput) => Promise<Task>
  toggleTaskCompleted: (task: Task) => Promise<Task>
  deleteTask: (taskId: string) => Promise<void>
  recordFocusSession: (input: CreateFocusSessionInput) => Promise<FocusSession>
  addNotification: (input: {
    title: string
    message: string
    type: NotificationType
    dedupe_key?: string | null
  }) => Promise<void>
  markNotificationRead: (id: string) => Promise<void>
  markAllNotificationsRead: () => Promise<void>
  clearAllNotifications: () => Promise<void>
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(
  undefined,
)

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { user, profile, settings, isDemoMode } = useAuth()
  const [tasks, setTasks] = useState<Task[]>([])
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([])
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const generatedEventCheckRef = useRef<string | null>(null)

  const refreshAll = useCallback(async () => {
    if (!user) {
      setTasks([])
      setFocusSessions([])
      setNotifications([])
      return
    }
    setLoading(true)
    try {
      const [loadedTasks, loadedSessions, loadedNotifications] =
        await Promise.all([
          tasksService.list(user.id, isDemoMode),
          focusService.list(user.id, isDemoMode),
          notificationsService.list(user.id, isDemoMode),
        ])
      setTasks(loadedTasks)
      setFocusSessions(loadedSessions)
      setNotifications(loadedNotifications)
    } catch (err) {
      console.error('Failed to load workspace data:', err)
    } finally {
      setLoading(false)
    }
  }, [isDemoMode, user])

  useEffect(() => {
    generatedEventCheckRef.current = null
    void refreshAll()
  }, [refreshAll])

  // Generate real, deduplicated event notifications for tasks due today / overdue
  // and weekly summaries when actual user activity exists.
  useEffect(() => {
    if (!user || !settings || loading) return
    const todayKey = format(new Date(), 'yyyy-MM-dd')
    const checkSignature = `${user.id}:${todayKey}:${tasks.length}:${focusSessions.length}`
    if (generatedEventCheckRef.current === checkSignature) return
    generatedEventCheckRef.current = checkSignature

    const prefs = settings.notification_preferences
    const runEventChecks = async () => {
      const created: AppNotification[] = []

      if (prefs.task_reminders) {
        const dueTasks = tasks.filter((t) => {
          if (t.status === 'completed' || !t.due_date) return false
          const d = parseISO(t.due_date)
          return isToday(d) || isPast(d)
        })

        for (const task of dueTasks.slice(0, 2)) {
          const isOverdue =
            task.due_date &&
            !isToday(parseISO(task.due_date)) &&
            isPast(parseISO(task.due_date))
          const dedupeKey = `task-reminder:${task.id}:${todayKey}`
          const alreadyExists = notifications.some(
            (n) => n.dedupe_key === dedupeKey,
          )
          if (!alreadyExists) {
            const notif = await notificationsService.create(
              user.id,
              {
                title: isOverdue ? 'Task past due' : 'Task due today',
                message: `"${task.title}" (${task.subject}) is ${isOverdue ? 'overdue' : 'scheduled for today'}.`,
                type: 'task_reminder',
                dedupe_key: dedupeKey,
              },
              isDemoMode,
            )
            if (notif) created.push(notif)
          }
        }
      }

      if (prefs.weekly_summary) {
        const weekAgo = subDays(new Date(), 7)
        const weekSessions = focusSessions.filter(
          (s) =>
            s.session_type === 'focus' &&
            s.status === 'completed' &&
            parseISO(s.started_at) >= weekAgo,
        )
        if (weekSessions.length > 0) {
          const weekKey = `weekly-summary:${format(new Date(), 'yyyy-II')}`
          const alreadyExists = notifications.some(
            (n) => n.dedupe_key === weekKey,
          )
          if (!alreadyExists) {
            const totalMin = Math.round(
              weekSessions.reduce((acc, s) => acc + s.duration_seconds, 0) / 60,
            )
            const notif = await notificationsService.create(
              user.id,
              {
                title: 'Weekly summary available',
                message: `You logged ${totalMin} minutes across ${weekSessions.length} completed focus ${weekSessions.length === 1 ? 'session' : 'sessions'} in the last 7 days.`,
                type: 'weekly_summary',
                dedupe_key: weekKey,
              },
              isDemoMode,
            )
            if (notif) created.push(notif)
          }
        }
      }

      if (created.length > 0) {
        setNotifications((prev) => [...created, ...prev])
      }
    }

    void runEventChecks()
  }, [focusSessions, isDemoMode, loading, notifications, settings, tasks, user])

  const createTask = useCallback(
    async (input: CreateTaskInput) => {
      if (!user) throw new Error('Not signed in.')
      const created = await tasksService.create(user.id, input, isDemoMode)
      setTasks((prev) => [created, ...prev])
      return created
    },
    [isDemoMode, user],
  )

  const updateTask = useCallback(
    async (taskId: string, updates: UpdateTaskInput) => {
      if (!user) throw new Error('Not signed in.')
      const updated = await tasksService.update(
        user.id,
        taskId,
        updates,
        isDemoMode,
      )
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)))
      return updated
    },
    [isDemoMode, user],
  )

  const toggleTaskCompleted = useCallback(
    async (task: Task) => {
      const nextStatus = task.status === 'completed' ? 'pending' : 'completed'
      return updateTask(task.id, {
        status: nextStatus,
        completed_at:
          nextStatus === 'completed' ? new Date().toISOString() : null,
      })
    },
    [updateTask],
  )

  const deleteTask = useCallback(
    async (taskId: string) => {
      if (!user) throw new Error('Not signed in.')
      await tasksService.remove(user.id, taskId, isDemoMode)
      setTasks((prev) => prev.filter((t) => t.id !== taskId))
    },
    [isDemoMode, user],
  )

  const recordFocusSession = useCallback(
    async (input: CreateFocusSessionInput) => {
      if (!user) throw new Error('Not signed in.')
      const prevToday = getUserTodayFocusStats(focusSessions)
      const { session: saved, announcements: serverAnnouncements } =
        await focusService.record(user.id, input, isDemoMode)
      const nextSessions = focusSessions.some((s) => s.id === saved.id)
        ? focusSessions.map((s) => (s.id === saved.id ? saved : s))
        : [saved, ...focusSessions]
      setFocusSessions(nextSessions)

      if (saved.session_type === 'focus' && saved.duration_seconds > 0) {
        if (isDemoMode) {
          const nextToday = getUserTodayFocusStats(nextSessions)
          const announcements = rankingsService.evaluateDemoUserOvertakes({
            userId: user.id,
            actorName: profile?.full_name || 'You',
            prevTodaySeconds: prevToday.totalSeconds,
            newTodaySeconds: nextToday.totalSeconds,
            sessionId: saved.id,
          })

          for (const item of announcements) {
            toast.success(item.toastTitle, {
              description: item.toastDescription,
            })
            const notif = await notificationsService.create(
              user.id,
              item.notification,
              true,
            )
            if (notif) {
              setNotifications((prev) => [notif, ...prev])
            }
          }
        } else {
          for (const a of serverAnnouncements) {
            toast.success(a.toastTitle, { description: a.toastDescription })
          }
          if (serverAnnouncements.length > 0) {
            const latestNotifs = await notificationsService
              .list(user.id, false)
              .catch(() => null)
            if (latestNotifs) setNotifications(latestNotifs)
          }
        }
      }

      return saved
    },
    [focusSessions, isDemoMode, profile?.full_name, user],
  )

  const addNotification = useCallback(
    async (input: {
      title: string
      message: string
      type: NotificationType
      dedupe_key?: string | null
    }) => {
      if (!user) return
      const created = await notificationsService.create(
        user.id,
        input,
        isDemoMode,
      )
      if (created) {
        setNotifications((prev) => [created, ...prev])
      }
    },
    [isDemoMode, user],
  )

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (!user) return
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
      )
      await notificationsService.markAsRead(user.id, id, isDemoMode)
    },
    [isDemoMode, user],
  )

  const markAllNotificationsRead = useCallback(async () => {
    if (!user) return
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
    await notificationsService.markAllAsRead(user.id, isDemoMode)
  }, [isDemoMode, user])

  const clearAllNotifications = useCallback(async () => {
    if (!user) return
    setNotifications([])
    await notificationsService.clearAll(user.id, isDemoMode)
  }, [isDemoMode, user])

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications],
  )

  return (
    <WorkspaceContext.Provider
      value={{
        tasks,
        focusSessions,
        notifications,
        unreadNotificationCount,
        loading,
        refreshAll,
        createTask,
        updateTask,
        toggleTaskCompleted,
        deleteTask,
        recordFocusSession,
        addNotification,
        markNotificationRead,
        markAllNotificationsRead,
        clearAllNotifications,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  )
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext)
  if (!ctx) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider')
  }
  return ctx
}
