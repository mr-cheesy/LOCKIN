import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { useWorkspace } from '@/contexts/WorkspaceContext'
import type { SessionType } from '@/types/database'
import { formatMinutes, generateUuid } from '@/utils/formatters'
import { focusAudio, type AmbientSoundType } from '@/utils/sound'

const TIMER_STORAGE_KEY = 'lockin_active_timer_v1'
const MIN_INTERRUPTED_RECORD_SECONDS = 15

export type TimerRunStatus = 'idle' | 'running' | 'paused'

interface PersistedTimerState {
  ownerUserId: string
  sessionId: string | null
  sessionType: SessionType
  selectedTaskId: string | null
  plannedDurationSeconds: number
  remainingSeconds: number
  status: TimerRunStatus
  startedAtIso: string | null
  endTimestampMs: number | null
  distractionsCount: number
  completedFocusCycles: number
  persistedSessionIds: string[]
}

interface FocusTimerContextValue {
  sessionType: SessionType
  selectedTaskId: string | null
  status: TimerRunStatus
  remainingSeconds: number
  plannedDurationSeconds: number
  progressPercent: number
  distractionsCount: number
  ambientSound: AmbientSoundType
  ambientVolume: number
  setSessionType: (type: SessionType) => Promise<void>
  setSelectedTaskId: (taskId: string | null) => void
  setCustomDurationMinutes: (minutes: number) => void
  start: () => void
  pause: () => void
  resume: () => void
  reset: () => Promise<void>
  skip: () => Promise<void>
  incrementDistraction: () => void
  setAmbientSound: (sound: AmbientSoundType) => void
  setAmbientVolume: (vol: number) => void
}

const FocusTimerContext = createContext<FocusTimerContextValue | undefined>(
  undefined,
)

function getDurationForType(
  type: SessionType,
  settings?: {
    focus_duration: number
    short_break_duration: number
    long_break_duration: number
  } | null,
): number {
  const focusMin = settings?.focus_duration ?? 50
  const shortMin = settings?.short_break_duration ?? 10
  const longMin = settings?.long_break_duration ?? 20
  if (type === 'short_break') return shortMin * 60
  if (type === 'long_break') return longMin * 60
  return focusMin * 60
}

function readStoredTimer(userId: string): PersistedTimerState | null {
  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PersistedTimerState
    if (parsed.ownerUserId !== userId) return null
    return parsed
  } catch {
    return null
  }
}

function writeStoredTimer(state: PersistedTimerState | null) {
  try {
    if (!state) {
      localStorage.removeItem(TIMER_STORAGE_KEY)
    } else {
      localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(state))
    }
  } catch {
    // Ignore storage issues
  }
}

export function FocusTimerProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const { user, settings } = useAuth()
  const { tasks, recordFocusSession, addNotification } = useWorkspace()

  const defaultPlanned = getDurationForType('focus', settings)

  const [sessionId, setSessionId] = useState<string | null>(null)
  const [sessionType, setSessionTypeState] = useState<SessionType>('focus')
  const [selectedTaskId, setSelectedTaskIdState] = useState<string | null>(null)
  const [plannedDurationSeconds, setPlannedDurationSeconds] =
    useState<number>(defaultPlanned)
  const [remainingSeconds, setRemainingSeconds] =
    useState<number>(defaultPlanned)
  const [status, setStatus] = useState<TimerRunStatus>('idle')
  const [startedAtIso, setStartedAtIso] = useState<string | null>(null)
  const [endTimestampMs, setEndTimestampMs] = useState<number | null>(null)
  const [distractionsCount, setDistractionsCount] = useState<number>(0)
  const [completedFocusCycles, setCompletedFocusCycles] = useState<number>(0)

  const [ambientSound, setAmbientSoundState] = useState<AmbientSoundType>('off')
  const [ambientVolume, setAmbientVolumeState] = useState<number>(0.35)

  // Track already-persisted session UUIDs in-memory + storage to eliminate duplicates
  const persistedIdsRef = useRef<Set<string>>(new Set())
  const completingRef = useRef<boolean>(false)

  // Hydrate timer state when user logs in or page refreshes
  useEffect(() => {
    if (!user) {
      setStatus('idle')
      setSessionId(null)
      setStartedAtIso(null)
      setEndTimestampMs(null)
      focusAudio.stopAmbient()
      setAmbientSoundState('off')
      return
    }

    const stored = readStoredTimer(user.id)
    if (stored) {
      persistedIdsRef.current = new Set(stored.persistedSessionIds || [])
      setSessionId(stored.sessionId)
      setSessionTypeState(stored.sessionType)
      setSelectedTaskIdState(stored.selectedTaskId)
      setPlannedDurationSeconds(stored.plannedDurationSeconds)
      setStartedAtIso(stored.startedAtIso)
      setDistractionsCount(stored.distractionsCount || 0)
      setCompletedFocusCycles(stored.completedFocusCycles || 0)

      if (stored.status === 'running' && stored.endTimestampMs) {
        const diff = Math.ceil((stored.endTimestampMs - Date.now()) / 1000)
        setEndTimestampMs(stored.endTimestampMs)
        setRemainingSeconds(Math.max(0, diff))
        setStatus('running')
      } else {
        setEndTimestampMs(null)
        setRemainingSeconds(stored.remainingSeconds)
        setStatus(stored.status)
      }
    } else {
      const dur = getDurationForType('focus', settings)
      setSessionTypeState('focus')
      setPlannedDurationSeconds(dur)
      setRemainingSeconds(dur)
      setStatus('idle')
      setSessionId(null)
      setStartedAtIso(null)
      setEndTimestampMs(null)
      setDistractionsCount(0)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  // Sync idle duration when user changes Focus settings
  useEffect(() => {
    if (status === 'idle' && settings) {
      const dur = getDurationForType(sessionType, settings)
      setPlannedDurationSeconds(dur)
      setRemainingSeconds(dur)
    }
  }, [
    settings?.focus_duration,
    settings?.short_break_duration,
    settings?.long_break_duration,
    sessionType,
    status,
    settings,
  ])

  // Persist authoritative timer snapshot on every state change
  useEffect(() => {
    if (!user) return
    writeStoredTimer({
      ownerUserId: user.id,
      sessionId,
      sessionType,
      selectedTaskId,
      plannedDurationSeconds,
      remainingSeconds,
      status,
      startedAtIso,
      endTimestampMs,
      distractionsCount,
      completedFocusCycles,
      persistedSessionIds: Array.from(persistedIdsRef.current).slice(-30),
    })
  }, [
    user,
    sessionId,
    sessionType,
    selectedTaskId,
    plannedDurationSeconds,
    remainingSeconds,
    status,
    startedAtIso,
    endTimestampMs,
    distractionsCount,
    completedFocusCycles,
  ])

  // Save a session record idempotently
  const persistSessionOnce = useCallback(
    async (params: {
      id: string
      type: SessionType
      taskId: string | null
      startedAt: string
      endedAt: string
      durationSeconds: number
      outcome: 'completed' | 'interrupted'
      distractions: number
    }) => {
      if (!user) return
      if (persistedIdsRef.current.has(params.id)) return
      persistedIdsRef.current.add(params.id)

      try {
        await recordFocusSession({
          id: params.id,
          task_id: params.taskId,
          session_type: params.type,
          started_at: params.startedAt,
          ended_at: params.endedAt,
          duration_seconds: params.durationSeconds,
          status: params.outcome,
          distractions_count: params.distractions,
        })
      } catch (err) {
        persistedIdsRef.current.delete(params.id)
        console.error('Could not save focus session:', err)
        toast.error('Session finished, but could not be synced to the server.')
      }
    },
    [recordFocusSession, user],
  )

  const handleSessionComplete = useCallback(
    async (finishTimestampMs: number) => {
      if (completingRef.current) return
      completingRef.current = true

      try {
        const activeId = sessionId || generateUuid()
        const startIso =
          startedAtIso ||
          new Date(finishTimestampMs - plannedDurationSeconds * 1000).toISOString()
        const endIso = new Date(finishTimestampMs).toISOString()

        await persistSessionOnce({
          id: activeId,
          type: sessionType,
          taskId: sessionType === 'focus' ? selectedTaskId : null,
          startedAt: startIso,
          endedAt: endIso,
          durationSeconds: plannedDurationSeconds,
          outcome: 'completed',
          distractions: distractionsCount,
        })

        if (settings?.sound_enabled !== false) {
          focusAudio.playCompletionChime()
        }

        const linkedTask = selectedTaskId
          ? tasks.find((t) => t.id === selectedTaskId)
          : null

        const minsLabel = formatMinutes(Math.round(plannedDurationSeconds / 60))
        const completionTitle =
          sessionType === 'focus'
            ? 'Focus session completed'
            : sessionType === 'short_break'
              ? 'Short break finished'
              : 'Long break finished'

        const completionMessage =
          sessionType === 'focus'
            ? linkedTask
              ? `Completed ${minsLabel} of focus on "${linkedTask.title}".`
              : `Completed a ${minsLabel} focus session.`
            : 'Ready to begin your next focus session.'

        toast.success(completionTitle, { description: completionMessage })

        if (
          sessionType === 'focus' &&
          settings?.notification_preferences.focus_completion !== false
        ) {
          await addNotification({
            title: completionTitle,
            message: completionMessage,
            type: 'focus_completed',
            dedupe_key: `focus-done:${activeId}`,
          })
        }

        // Browser notification if permission already granted
        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted' &&
          settings?.notification_preferences.focus_completion !== false
        ) {
          try {
            new Notification(`LOCKIN — ${completionTitle}`, {
              body: completionMessage,
            })
          } catch {
            // Ignore browser notification restrictions
          }
        }

        // Determine next session type cleanly
        let nextType: SessionType = 'focus'
        let nextCycles = completedFocusCycles
        if (sessionType === 'focus') {
          nextCycles = completedFocusCycles + 1
          setCompletedFocusCycles(nextCycles)
          nextType = nextCycles % 4 === 0 ? 'long_break' : 'short_break'
        }

        const nextDuration = getDurationForType(nextType, settings)
        setSessionTypeState(nextType)
        setPlannedDurationSeconds(nextDuration)
        setDistractionsCount(0)

        if (settings?.auto_start_breaks && nextType !== 'focus') {
          const nowMs = Date.now()
          setSessionId(generateUuid())
          setStartedAtIso(new Date(nowMs).toISOString())
          setEndTimestampMs(nowMs + nextDuration * 1000)
          setRemainingSeconds(nextDuration)
          setStatus('running')
        } else {
          setSessionId(null)
          setStartedAtIso(null)
          setEndTimestampMs(null)
          setRemainingSeconds(nextDuration)
          setStatus('idle')
        }
      } finally {
        completingRef.current = false
      }
    },
    [
      addNotification,
      completedFocusCycles,
      distractionsCount,
      persistSessionOnce,
      plannedDurationSeconds,
      selectedTaskId,
      sessionId,
      sessionType,
      settings,
      startedAtIso,
      tasks,
    ],
  )

  // Authoritative timestamp sync loop + tab visibility listener
  useEffect(() => {
    if (status !== 'running' || !endTimestampMs) return

    const syncClock = () => {
      const now = Date.now()
      const left = Math.ceil((endTimestampMs - now) / 1000)
      if (left <= 0) {
        setRemainingSeconds(0)
        void handleSessionComplete(endTimestampMs)
      } else {
        setRemainingSeconds(left)
      }
    }

    syncClock()
    const interval = window.setInterval(syncClock, 250)
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncClock()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [endTimestampMs, handleSessionComplete, status])

  // Update browser tab title subtly while a timer is running
  useEffect(() => {
    if (status === 'running') {
      const mins = Math.floor(remainingSeconds / 60)
      const secs = remainingSeconds % 60
      const label = sessionType === 'focus' ? 'Focus' : 'Break'
      document.title = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} · ${label} — LOCKIN`
    } else {
      document.title = 'LOCKIN — Focus on what matters.'
    }
  }, [remainingSeconds, sessionType, status])

  const recordInterruptedIfMeaningful = useCallback(async () => {
    if (status === 'idle' || !sessionId || !startedAtIso) return
    const currentRemaining =
      status === 'running' && endTimestampMs
        ? Math.max(0, Math.ceil((endTimestampMs - Date.now()) / 1000))
        : remainingSeconds
    const elapsedSeconds = Math.max(0, plannedDurationSeconds - currentRemaining)

    if (elapsedSeconds >= MIN_INTERRUPTED_RECORD_SECONDS) {
      await persistSessionOnce({
        id: sessionId,
        type: sessionType,
        taskId: sessionType === 'focus' ? selectedTaskId : null,
        startedAt: startedAtIso,
        endedAt: new Date().toISOString(),
        durationSeconds: elapsedSeconds,
        outcome: 'interrupted',
        distractions: distractionsCount,
      })
      toast.info('Session logged as interrupted', {
        description: `Recorded ${formatMinutes(Math.max(1, Math.round(elapsedSeconds / 60)))} elapsed.`,
      })
    }
  }, [
    distractionsCount,
    endTimestampMs,
    persistSessionOnce,
    plannedDurationSeconds,
    remainingSeconds,
    selectedTaskId,
    sessionId,
    sessionType,
    startedAtIso,
    status,
  ])

  const start = useCallback(() => {
    const now = Date.now()
    const newId = generateUuid()
    setSessionId(newId)
    setStartedAtIso(new Date(now).toISOString())
    setEndTimestampMs(now + plannedDurationSeconds * 1000)
    setRemainingSeconds(plannedDurationSeconds)
    setDistractionsCount(0)
    setStatus('running')

    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'default' &&
      settings?.notification_preferences.focus_completion
    ) {
      void Notification.requestPermission().catch(() => {})
    }
  }, [plannedDurationSeconds, settings?.notification_preferences.focus_completion])

  const pause = useCallback(() => {
    if (status !== 'running' || !endTimestampMs) return
    const left = Math.max(1, Math.ceil((endTimestampMs - Date.now()) / 1000))
    setRemainingSeconds(left)
    setEndTimestampMs(null)
    setStatus('paused')
  }, [endTimestampMs, status])

  const resume = useCallback(() => {
    if (status !== 'paused') return
    const now = Date.now()
    setEndTimestampMs(now + remainingSeconds * 1000)
    setStatus('running')
  }, [remainingSeconds, status])

  const reset = useCallback(async () => {
    await recordInterruptedIfMeaningful()
    const dur = getDurationForType(sessionType, settings)
    setStatus('idle')
    setSessionId(null)
    setStartedAtIso(null)
    setEndTimestampMs(null)
    setPlannedDurationSeconds(dur)
    setRemainingSeconds(dur)
    setDistractionsCount(0)
  }, [recordInterruptedIfMeaningful, sessionType, settings])

  const skip = useCallback(async () => {
    await recordInterruptedIfMeaningful()
    const nextType: SessionType =
      sessionType === 'focus' ? 'short_break' : 'focus'
    const nextDur = getDurationForType(nextType, settings)
    setSessionTypeState(nextType)
    setStatus('idle')
    setSessionId(null)
    setStartedAtIso(null)
    setEndTimestampMs(null)
    setPlannedDurationSeconds(nextDur)
    setRemainingSeconds(nextDur)
    setDistractionsCount(0)
  }, [recordInterruptedIfMeaningful, sessionType, settings])

  const setSessionType = useCallback(
    async (type: SessionType) => {
      if (type === sessionType && status === 'idle') return
      await recordInterruptedIfMeaningful()
      const dur = getDurationForType(type, settings)
      setSessionTypeState(type)
      setStatus('idle')
      setSessionId(null)
      setStartedAtIso(null)
      setEndTimestampMs(null)
      setPlannedDurationSeconds(dur)
      setRemainingSeconds(dur)
      setDistractionsCount(0)
    },
    [recordInterruptedIfMeaningful, sessionType, settings, status],
  )

  const setCustomDurationMinutes = useCallback(
    (minutes: number) => {
      const clamped = Math.min(180, Math.max(1, Math.round(minutes)))
      const seconds = clamped * 60
      if (status === 'idle') {
        setPlannedDurationSeconds(seconds)
        setRemainingSeconds(seconds)
      }
    },
    [status],
  )

  const setSelectedTaskId = useCallback((taskId: string | null) => {
    setSelectedTaskIdState(taskId)
  }, [])

  const incrementDistraction = useCallback(() => {
    setDistractionsCount((c) => c + 1)
  }, [])

  const setAmbientSound = useCallback(
    (sound: AmbientSoundType) => {
      setAmbientSoundState(sound)
      focusAudio.setAmbientSound(sound, ambientVolume)
    },
    [ambientVolume],
  )

  const setAmbientVolume = useCallback(
    (vol: number) => {
      setAmbientVolumeState(vol)
      if (ambientSound !== 'off') {
        focusAudio.setAmbientSound(ambientSound, vol)
      }
    },
    [ambientSound],
  )

  useEffect(() => {
    return () => {
      focusAudio.stopAmbient()
    }
  }, [])

  const progressPercent =
    plannedDurationSeconds > 0
      ? Math.min(
          100,
          Math.max(
            0,
            ((plannedDurationSeconds - remainingSeconds) /
              plannedDurationSeconds) *
              100,
          ),
        )
      : 0

  return (
    <FocusTimerContext.Provider
      value={{
        sessionType,
        selectedTaskId,
        status,
        remainingSeconds,
        plannedDurationSeconds,
        progressPercent,
        distractionsCount,
        ambientSound,
        ambientVolume,
        setSessionType,
        setSelectedTaskId,
        setCustomDurationMinutes,
        start,
        pause,
        resume,
        reset,
        skip,
        incrementDistraction,
        setAmbientSound,
        setAmbientVolume,
      }}
    >
      {children}
    </FocusTimerContext.Provider>
  )
}

export function useFocusTimer() {
  const ctx = useContext(FocusTimerContext)
  if (!ctx) {
    throw new Error('useFocusTimer must be used within a FocusTimerProvider')
  }
  return ctx
}
