import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Bell,
  CheckCircle2,
  CheckSquare,
  Circle,
  HelpCircle,
  Home,
  Search,
  Settings,
  Timer,
  Trophy,
  User,
} from 'lucide-react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useWorkspace } from '@/contexts/WorkspaceContext'
import { useFocusTimer } from '@/contexts/FocusTimerContext'
import { cn } from '@/lib/utils'

interface CommandSearchModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const PAGES = [
  { label: 'Home Dashboard', to: '/app', icon: Home, keywords: 'overview today' },
  { label: 'Tasks', to: '/app/tasks', icon: CheckSquare, keywords: 'todo list assignments' },
  { label: 'Focus Timer', to: '/app/focus', icon: Timer, keywords: 'pomodoro study session' },
  { label: 'Rankings & Friend Groups', to: '/app/rankings', icon: Trophy, keywords: 'leaderboard global rank friends leader' },
  { label: 'Progress & Analytics', to: '/app/progress', icon: BarChart3, keywords: 'stats charts streak' },
  { label: 'Notifications', to: '/app/notifications', icon: Bell, keywords: 'alerts reminders' },
  { label: 'Profile', to: '/app/profile', icon: User, keywords: 'account avatar' },
  { label: 'Settings', to: '/app/settings', icon: Settings, keywords: 'theme preferences' },
  { label: 'Help & Support', to: '/help', icon: HelpCircle, keywords: 'faq guide' },
]

export function CommandSearchModal({
  open,
  onOpenChange,
}: CommandSearchModalProps) {
  const { tasks } = useWorkspace()
  const { setSelectedTaskId } = useFocusTimer()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!open) setQuery('')
  }, [open])

  // Global Cmd/Ctrl + K shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        onOpenChange(!open)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onOpenChange, open])

  const normalized = query.trim().toLowerCase()

  const matchingTasks = useMemo(() => {
    if (!normalized) return tasks.slice(0, 5)
    return tasks
      .filter(
        (t) =>
          t.title.toLowerCase().includes(normalized) ||
          t.subject.toLowerCase().includes(normalized) ||
          t.description.toLowerCase().includes(normalized),
      )
      .slice(0, 6)
  }, [normalized, tasks])

  const matchingPages = useMemo(() => {
    if (!normalized) return PAGES.slice(0, 5)
    return PAGES.filter(
      (p) =>
        p.label.toLowerCase().includes(normalized) ||
        p.keywords.includes(normalized),
    )
  }, [normalized])

  const go = (path: string) => {
    onOpenChange(false)
    navigate(path)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        className="p-0 gap-0 overflow-hidden max-w-lg"
        aria-describedby={undefined}
      >
        <DialogTitle className="sr-only">Search workspace</DialogTitle>
        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-muted shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, subjects, or jump to a page..."
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex rounded-md border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted">
            ESC
          </kbd>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2 space-y-3">
          {matchingTasks.length > 0 && (
            <div>
              <p className="px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-muted">
                Tasks
              </p>
              <div className="space-y-0.5">
                {matchingTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-sm hover:bg-elevated transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        go(`/app/tasks?q=${encodeURIComponent(task.title)}`)
                      }
                      className="flex flex-1 items-center gap-2.5 text-left min-w-0"
                    >
                      {task.status === 'completed' ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-ink" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-muted" />
                      )}
                      <span
                        className={cn(
                          'truncate',
                          task.status === 'completed'
                            ? 'line-through text-muted'
                            : 'text-foreground',
                        )}
                      >
                        {task.title}
                      </span>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="hidden sm:inline text-[11px] text-muted">
                        {task.subject}
                      </span>
                      {task.status !== 'completed' && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTaskId(task.id)
                            go('/app/focus')
                          }}
                          className="rounded-lg border border-border bg-secondary px-2 py-0.5 text-[11px] font-medium text-foreground-secondary hover:text-accent-ink hover:border-accent/40 transition-colors"
                        >
                          Focus
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {matchingPages.length > 0 && (
            <div>
              <p className="px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-muted">
                Navigation
              </p>
              <div className="space-y-0.5">
                {matchingPages.map((page) => {
                  const Icon = page.icon
                  return (
                    <button
                      key={page.to}
                      type="button"
                      onClick={() => go(page.to)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm text-foreground-secondary hover:bg-elevated hover:text-foreground transition-colors"
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{page.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {matchingTasks.length === 0 && matchingPages.length === 0 && (
            <div className="py-10 text-center text-sm text-muted">
              No tasks or pages match &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
