import { Crown } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import type { RankingEntry } from '@/types/database'
import { formatMinutes, getInitials } from '@/utils/formatters'
import { cn } from '@/lib/utils'

interface RankingRowProps {
  entry: RankingEntry
  leaderSeconds: number
}

export function RankingRow({ entry, leaderSeconds }: RankingRowProps) {
  const isLeader = entry.rank === 1 && entry.total_seconds > 0
  const minutes = Math.round(entry.total_seconds / 60)
  const deltaMinutes = Math.max(
    0,
    Math.round((leaderSeconds - entry.total_seconds) / 60),
  )
  const barPercent =
    leaderSeconds > 0
      ? Math.min(100, Math.max(entry.total_seconds > 0 ? 4 : 0, (entry.total_seconds / leaderSeconds) * 100))
      : 0

  return (
    <div
      className={cn(
        'rounded-xl border px-3.5 py-3 transition-colors',
        entry.is_current_user
          ? 'border-accent/40 bg-accent/[0.06]'
          : 'border-border bg-card hover:border-border-strong',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {/* Rank number / Leader Crown */}
          <div
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-semibold',
              isLeader
                ? 'border border-accent/40 bg-accent/15 text-accent-ink'
                : 'border border-border bg-secondary text-foreground-secondary',
            )}
            aria-label={`Rank ${entry.rank}`}
          >
            {isLeader ? <Crown className="h-4 w-4" /> : `#${entry.rank}`}
          </div>

          <Avatar className="h-8 w-8 shrink-0">
            {entry.avatar_url && (
              <AvatarImage src={entry.avatar_url} alt={entry.full_name} />
            )}
            <AvatarFallback className="text-[11px]">
              {getInitials(entry.full_name)}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate text-sm font-medium text-foreground">
                {entry.full_name}
              </p>
              {entry.is_current_user && (
                <Badge variant="accent" className="text-[10px] px-1.5 py-0">
                  You
                </Badge>
              )}
              {isLeader && (
                <Badge variant="default" className="text-[10px] px-1.5 py-0">
                  Leader
                </Badge>
              )}
            </div>
            <p className="truncate text-[11px] text-muted">
              {entry.username ? `@${entry.username} · ` : ''}
              {entry.sessions_count}{' '}
              {entry.sessions_count === 1 ? 'session' : 'sessions'} today
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <p className="font-mono text-sm font-semibold text-foreground tabular-nums">
            {formatMinutes(minutes)}
          </p>
          <p className="font-mono text-[10px] text-muted tabular-nums">
            {isLeader
              ? 'Leading'
              : entry.total_seconds === 0
                ? 'No time yet'
                : deltaMinutes === 0
                  ? 'Tied'
                  : `-${formatMinutes(deltaMinutes)}`}
          </p>
        </div>
      </div>

      {/* Subtle proportional comparison bar */}
      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-elevated">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-500',
            isLeader || entry.is_current_user
              ? 'bg-accent'
              : 'bg-foreground-secondary/40',
          )}
          style={{ width: `${barPercent}%` }}
        />
      </div>
    </div>
  )
}
