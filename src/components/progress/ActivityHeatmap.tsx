import { useMemo } from 'react'
import { eachDayOfInterval, format, startOfDay, subDays, parseISO } from 'date-fns'
import type { FocusSession } from '@/types/database'
import { formatMinutes } from '@/utils/formatters'
import { cn } from '@/lib/utils'

interface ActivityHeatmapProps {
  sessions: FocusSession[]
  days: number
}

export function ActivityHeatmap({ sessions, days }: ActivityHeatmapProps) {
  const cells = useMemo(() => {
    const today = startOfDay(new Date())
    const start = subDays(today, days - 1)
    const interval = eachDayOfInterval({ start, end: today })

    const secondsByDay = new Map<string, number>()
    for (const s of sessions) {
      if (s.session_type !== 'focus' || s.duration_seconds <= 0) continue
      const key = format(parseISO(s.started_at), 'yyyy-MM-dd')
      secondsByDay.set(key, (secondsByDay.get(key) || 0) + s.duration_seconds)
    }

    const raw = interval.map((date) => {
      const key = format(date, 'yyyy-MM-dd')
      const minutes = Math.round((secondsByDay.get(key) || 0) / 60)
      return {
        date,
        key,
        label: format(date, 'EEE, MMM d'),
        minutes,
      }
    })

    const maxMinutes = Math.max(60, ...raw.map((r) => r.minutes))

    return raw.map((r) => {
      let level: 0 | 1 | 2 | 3 | 4 = 0
      if (r.minutes > 0) {
        const ratio = r.minutes / maxMinutes
        if (ratio >= 0.75) level = 4
        else if (ratio >= 0.5) level = 3
        else if (ratio >= 0.25) level = 2
        else level = 1
      }
      return { ...r, level }
    })
  }, [days, sessions])

  const levelClasses = {
    0: 'bg-elevated/80 border-border/60',
    1: 'bg-accent/25 border-accent/25',
    2: 'bg-accent/50 border-accent/40',
    3: 'bg-accent/75 border-accent/60',
    4: 'bg-accent border-accent',
  } as const

  return (
    <div className="space-y-3">
      <div
        className="grid gap-1.5"
        style={{
          gridTemplateColumns: `repeat(${days <= 7 ? 7 : days <= 30 ? 10 : 15}, minmax(0, 1fr))`,
        }}
        role="grid"
        aria-label={`Daily focus activity over the last ${days} days`}
      >
        {cells.map((cell) => (
          <div
            key={cell.key}
            title={`${cell.label}: ${cell.minutes > 0 ? formatMinutes(cell.minutes) : 'No focus logged'}`}
            className={cn(
              'aspect-square rounded-[6px] border transition-transform hover:scale-110',
              levelClasses[cell.level],
            )}
            role="gridcell"
            aria-label={`${cell.label}, ${cell.minutes} minutes`}
          />
        ))}
      </div>

      <div className="flex items-center justify-between text-[11px] text-muted">
        <span>{cells[0]?.label}</span>
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className={cn(
                'h-2.5 w-2.5 rounded-[3px] border',
                levelClasses[lvl],
              )}
            />
          ))}
          <span>More</span>
        </div>
        <span>Today</span>
      </div>
    </div>
  )
}
