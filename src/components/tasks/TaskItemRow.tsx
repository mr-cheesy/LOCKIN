import { isPast, isToday, parseISO } from 'date-fns'
import {
  Calendar,
  Clock,
  MoreHorizontal,
  Pencil,
  Play,
  Trash2,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Task, TaskStatus, TimeFormat } from '@/types/database'
import { formatDueDateLabel, formatMinutes } from '@/utils/formatters'
import { cn } from '@/lib/utils'

interface TaskItemRowProps {
  task: Task
  timeFormat: TimeFormat
  compact?: boolean
  onToggleComplete: (task: Task) => void
  onChangeStatus?: (task: Task, status: TaskStatus) => void
  onEdit?: (task: Task) => void
  onDelete?: (task: Task) => void
  onStartFocus?: (task: Task) => void
}

const PRIORITY_STYLES = {
  high: {
    dot: 'bg-danger',
    label: 'High',
    badge: 'danger' as const,
  },
  medium: {
    dot: 'bg-warning',
    label: 'Medium',
    badge: 'warning' as const,
  },
  low: {
    dot: 'bg-foreground-secondary/60',
    label: 'Low',
    badge: 'default' as const,
  },
}

export function TaskItemRow({
  task,
  timeFormat,
  compact = false,
  onToggleComplete,
  onChangeStatus,
  onEdit,
  onDelete,
  onStartFocus,
}: TaskItemRowProps) {
  const isCompleted = task.status === 'completed'
  const priorityMeta = PRIORITY_STYLES[task.priority]

  const isOverdue =
    !isCompleted &&
    Boolean(task.due_date) &&
    !isToday(parseISO(task.due_date!)) &&
    isPast(parseISO(task.due_date!))

  return (
    <div
      className={cn(
        'group flex items-start justify-between gap-3 rounded-xl border border-border bg-card transition-colors hover:border-border-strong',
        compact ? 'px-3.5 py-3' : 'px-4 py-3.5',
      )}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <div className="pt-0.5">
          <Checkbox
            checked={isCompleted}
            onCheckedChange={() => onToggleComplete(task)}
            aria-label={`Mark "${task.title}" as ${isCompleted ? 'incomplete' : 'completed'}`}
          />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p
              className={cn(
                'text-sm font-medium leading-snug break-words',
                isCompleted
                  ? 'line-through text-muted'
                  : 'text-foreground',
              )}
            >
              {task.title}
            </p>
            {task.status === 'in_progress' && !isCompleted && (
              <Badge variant="accent" className="text-[10px] py-0 px-1.5">
                In progress
              </Badge>
            )}
          </div>

          {!compact && task.description && (
            <p className="line-clamp-2 text-xs text-foreground-secondary leading-relaxed">
              {task.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-xs text-foreground-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={cn('h-1.5 w-1.5 rounded-full', priorityMeta.dot)}
                aria-hidden="true"
              />
              <span>{priorityMeta.label}</span>
            </span>

            <span className="rounded-md border border-border bg-secondary px-1.5 py-0.5 text-[11px] text-foreground-secondary">
              {task.subject}
            </span>

            {task.due_date && (
              <span
                className={cn(
                  'inline-flex items-center gap-1 font-mono text-[11px]',
                  isOverdue ? 'text-danger font-medium' : 'text-muted',
                )}
              >
                <Calendar className="h-3 w-3" />
                {isOverdue ? 'Overdue · ' : ''}
                {formatDueDateLabel(task.due_date, timeFormat)}
              </span>
            )}

            {task.estimated_duration && (
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted">
                <Clock className="h-3 w-3" />
                {formatMinutes(task.estimated_duration)}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {onStartFocus && !isCompleted && (
          <Button
            type="button"
            variant="ghost"
            size="iconSm"
            onClick={() => onStartFocus(task)}
            className="text-foreground-secondary hover:text-accent-ink opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity"
            title="Focus on this task"
            aria-label={`Focus on "${task.title}"`}
          >
            <Play className="h-3.5 w-3.5 fill-current" />
          </Button>
        )}

        {(onEdit || onDelete || onChangeStatus) && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="iconSm"
                aria-label={`Actions for "${task.title}"`}
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {onStartFocus && !isCompleted && (
                <DropdownMenuItem onSelect={() => onStartFocus(task)}>
                  <Play className="h-3.5 w-3.5 text-accent-ink" />
                  Start focus session
                </DropdownMenuItem>
              )}
              {onEdit && (
                <DropdownMenuItem onSelect={() => onEdit(task)}>
                  <Pencil className="h-3.5 w-3.5 text-foreground-secondary" />
                  Edit task
                </DropdownMenuItem>
              )}
              {onChangeStatus && (
                <>
                  <DropdownMenuSeparator />
                  {task.status !== 'in_progress' && (
                    <DropdownMenuItem
                      onSelect={() => onChangeStatus(task, 'in_progress')}
                    >
                      Mark in progress
                    </DropdownMenuItem>
                  )}
                  {task.status !== 'pending' && (
                    <DropdownMenuItem
                      onSelect={() => onChangeStatus(task, 'pending')}
                    >
                      Mark pending
                    </DropdownMenuItem>
                  )}
                  {task.status !== 'completed' && (
                    <DropdownMenuItem
                      onSelect={() => onChangeStatus(task, 'completed')}
                    >
                      Mark completed
                    </DropdownMenuItem>
                  )}
                </>
              )}
              {onDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => onDelete(task)}
                    className="text-danger focus:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete task
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </div>
  )
}
