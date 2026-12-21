import {
  format,
  isToday,
  isTomorrow,
  isYesterday,
  startOfDay,
  subDays,
  isSameDay,
  parseISO,
} from 'date-fns'
import type { FocusSession, Task, TimeFormat } from '@/types/database'

export function formatMinutes(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes))
  if (safe < 60) return `${safe}m`
  const hours = Math.floor(safe / 60)
  const minutes = safe % 60
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`
}

export function formatSecondsToClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function formatSecondsHuman(totalSeconds: number): string {
  const minutes = Math.round(totalSeconds / 60)
  if (totalSeconds > 0 && minutes === 0) {
    return `${totalSeconds}s`
  }
  return formatMinutes(minutes)
}

export function formatTimePreference(
  dateInput: string | Date,
  timeFormat: TimeFormat = '12h',
): string {
  const date = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput
  if (Number.isNaN(date.getTime())) return ''
  return format(date, timeFormat === '24h' ? 'HH:mm' : 'h:mm a')
}

export function formatDueDateLabel(
  dueDateStr: string | null,
  timeFormat: TimeFormat = '12h',
): string {
  if (!dueDateStr) return 'No due date'
  const date = parseISO(dueDateStr)
  if (Number.isNaN(date.getTime())) return 'No due date'

  const hasExplicitTime =
    date.getHours() !== 23 || date.getMinutes() !== 59

  const timeSuffix = hasExplicitTime
    ? ` · ${formatTimePreference(date, timeFormat)}`
    : ''

  if (isToday(date)) return `Today${timeSuffix}`
  if (isTomorrow(date)) return `Tomorrow${timeSuffix}`
  if (isYesterday(date)) return `Yesterday${timeSuffix}`
  return `${format(date, 'MMM d')}${timeSuffix}`
}

export function getGreetingByLocalTime(date: Date = new Date()): string {
  const hour = date.getHours()
  if (hour < 5) return 'Late night focus'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function getFirstName(fullName?: string | null, email?: string | null): string {
  const clean = (fullName || '').trim()
  if (clean) {
    return clean.split(/\s+/)[0]
  }
  if (email) {
    return email.split('@')[0]
  }
  return 'there'
}

export function getInitials(fullName?: string | null, email?: string | null): string {
  const clean = (fullName || '').trim()
  if (clean) {
    const parts = clean.split(/\s+/)
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    }
    return clean.slice(0, 2).toUpperCase()
  }
  if (email) {
    return email.slice(0, 2).toUpperCase()
  }
  return 'LI'
}

/**
 * Calculates consecutive consistency streak (days with either a completed
 * focus session or a completed task). Counts from today backwards, or from
 * yesterday if today has no activity yet so a morning user doesn't see 0.
 */
export function calculateConsistencyStreak(
  sessions: FocusSession[],
  tasks: Task[],
): number {
  const activeDayTimestamps = new Set<number>()

  for (const s of sessions) {
    if (s.session_type === 'focus' && s.status === 'completed' && s.duration_seconds > 0) {
      activeDayTimestamps.add(startOfDay(parseISO(s.started_at)).getTime())
    }
  }

  for (const t of tasks) {
    if (t.status === 'completed' && t.completed_at) {
      activeDayTimestamps.add(startOfDay(parseISO(t.completed_at)).getTime())
    }
  }

  if (activeDayTimestamps.size === 0) return 0

  const today = startOfDay(new Date())
  const hasToday = activeDayTimestamps.has(today.getTime())
  let cursor = hasToday ? today : subDays(today, 1)

  if (!activeDayTimestamps.has(cursor.getTime())) {
    return 0
  }

  let streak = 0
  while (activeDayTimestamps.has(cursor.getTime())) {
    streak += 1
    cursor = subDays(cursor, 1)
  }

  return streak
}

export function getTodaysFocusMinutes(sessions: FocusSession[]): number {
  const today = new Date()
  const totalSeconds = sessions
    .filter(
      (s) =>
        s.session_type === 'focus' &&
        s.duration_seconds > 0 &&
        isSameDay(parseISO(s.started_at), today),
    )
    .reduce((acc, s) => acc + s.duration_seconds, 0)
  return Math.round(totalSeconds / 60)
}

export function downloadJsonFile(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}
