import { ArrowUpRight, Crown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { RankingEvent, TimeFormat } from '@/types/database'
import { formatMinutes, formatTimePreference } from '@/utils/formatters'
import { cn } from '@/lib/utils'

interface RankEventsFeedProps {
  events: RankingEvent[]
  currentUserId: string
  timeFormat: TimeFormat
  emptyMessage?: string
}

export function RankEventsFeed({
  events,
  currentUserId,
  timeFormat,
  emptyMessage = 'Lead changes and overtakes will appear here as focus sessions are logged today.',
}: RankEventsFeedProps) {
  if (events.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-secondary/40 px-4 py-7 text-center">
        <p className="text-xs text-foreground-secondary">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="divide-y divide-border">
      {events.map((ev) => {
        const isLeaderEvent = ev.event_type === 'new_leader'
        const actorLabel =
          ev.actor_user_id === currentUserId ? 'You' : ev.actor_name
        const overtakenLabel =
          ev.overtaken_user_id === currentUserId
            ? 'you'
            : ev.overtaken_name || 'the previous leader'

        return (
          <div
            key={ev.id}
            className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={cn(
                  'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border',
                  isLeaderEvent
                    ? 'border-accent/35 bg-accent/15 text-accent-ink'
                    : 'border-border bg-secondary text-foreground-secondary',
                )}
              >
                {isLeaderEvent ? (
                  <Crown className="h-3.5 w-3.5" />
                ) : (
                  <ArrowUpRight className="h-3.5 w-3.5" />
                )}
              </div>
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs sm:text-sm text-foreground leading-snug">
                  <span className="font-semibold">{actorLabel}</span>{' '}
                  {ev.overtaken_name || ev.overtaken_user_id ? (
                    <>
                      passed{' '}
                      <span className="font-medium text-foreground">
                        {overtakenLabel}
                      </span>{' '}
                      {isLeaderEvent
                        ? 'to take the #1 lead'
                        : `for #${ev.new_rank}`}
                    </>
                  ) : (
                    <>took the #1 lead</>
                  )}
                </p>
                <p className="font-mono text-[11px] text-muted">
                  {formatMinutes(Math.round(ev.daily_seconds / 60))} focused
                  today · {formatTimePreference(ev.created_at, timeFormat)}
                </p>
              </div>
            </div>

            <Badge
              variant={isLeaderEvent ? 'accent' : 'default'}
              className="shrink-0 font-mono text-[10px]"
            >
              {isLeaderEvent ? 'New leader' : `#${ev.new_rank}`}
            </Badge>
          </div>
        )
      })}
    </div>
  )
}
