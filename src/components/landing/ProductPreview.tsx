import { useState } from 'react'
import {
  BarChart3,
  Check,
  CheckSquare,
  Clock,
  Home,
  Play,
  RotateCcw,
  Timer,
} from 'lucide-react'
import { cn } from '@/lib/utils'

type PreviewTab = 'dashboard' | 'tasks' | 'focus'

const SAMPLE_TASKS = [
  {
    title: 'Linear Algebra — Eigenvalue problem set',
    subject: 'Mathematics',
    priority: 'High',
    time: '7:00 PM',
    done: false,
  },
  {
    title: 'Dijkstra shortest-path TypeScript lab',
    subject: 'Computer Science',
    priority: 'High',
    time: '9:30 PM',
    done: false,
  },
  {
    title: 'Thermodynamics Chapter 6 review notes',
    subject: 'Physics',
    priority: 'Medium',
    time: '5:00 PM',
    done: false,
  },
  {
    title: 'Discrete Math induction worksheet',
    subject: 'Mathematics',
    priority: 'High',
    time: 'Done',
    done: true,
  },
]

const WEEKLY_BARS = [
  { day: 'M', pct: 68 },
  { day: 'T', pct: 84 },
  { day: 'W', pct: 52 },
  { day: 'T', pct: 92 },
  { day: 'F', pct: 76 },
  { day: 'S', pct: 44 },
  { day: 'S', pct: 62 },
]

interface ProductPreviewProps {
  interactive?: boolean
  initialTab?: PreviewTab
}

export function ProductPreview({
  interactive = true,
  initialTab = 'dashboard',
}: ProductPreviewProps) {
  const [activeTab, setActiveTab] = useState<PreviewTab>(initialTab)

  return (
    <div className="space-y-4">
      {interactive && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {(
            [
              { id: 'dashboard', label: 'Dashboard', icon: Home },
              { id: 'tasks', label: 'Tasks', icon: CheckSquare },
              { id: 'focus', label: 'Focus Timer', icon: Timer },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors',
                  isActive
                    ? 'border-accent/40 bg-accent/12 text-accent-ink'
                    : 'border-border bg-card text-foreground-secondary hover:text-foreground hover:bg-elevated',
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            )
          })}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-secondary shadow-2xl shadow-black/20">
        {/* Window chrome */}
        <div className="flex items-center justify-between border-b border-border bg-card px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
            <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
          </div>
          <div className="rounded-lg border border-border bg-secondary px-3 py-0.5 font-mono text-[11px] text-muted">
            lockin.app/{activeTab === 'dashboard' ? 'app' : `app/${activeTab}`}
          </div>
          <div className="w-10" />
        </div>

        {/* App shell preview */}
        <div className="grid grid-cols-1 md:grid-cols-[190px_1fr] min-h-[380px]">
          {/* Sidebar */}
          <div className="hidden md:flex flex-col justify-between border-r border-border bg-secondary p-3.5">
            <div className="space-y-4">
              <div className="flex items-center gap-2 px-2 py-1">
                <span className="h-5 w-5 rounded-md bg-[#090909] border border-border flex items-center justify-center">
                  <span className="h-2 w-2 rounded-[2px] bg-accent" />
                </span>
                <span className="text-xs font-semibold tracking-wider text-foreground">
                  LOCKIN
                </span>
              </div>
              <div className="space-y-1 text-xs">
                {[
                  { id: 'dashboard', label: 'Home', icon: Home },
                  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
                  { id: 'focus', label: 'Focus', icon: Timer },
                  { id: 'progress', label: 'Progress', icon: BarChart3 },
                ].map((item) => {
                  const Icon = item.icon
                  const selected = activeTab === item.id
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        if (
                          interactive &&
                          (item.id === 'dashboard' ||
                            item.id === 'tasks' ||
                            item.id === 'focus')
                        ) {
                          setActiveTab(item.id)
                        }
                      }}
                      className={cn(
                        'flex items-center gap-2.5 rounded-lg px-2.5 py-2 transition-colors',
                        interactive && item.id !== 'progress' && 'cursor-pointer',
                        selected
                          ? 'bg-accent/12 text-accent-ink font-medium'
                          : 'text-foreground-secondary',
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{item.label}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-2.5">
              <div className="flex items-center justify-between text-[11px] text-foreground-secondary">
                <span>Daily goal</span>
                <span className="font-mono text-foreground">2h / 3h</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                <div className="h-full w-2/3 rounded-full bg-accent" />
              </div>
            </div>
          </div>

          {/* Content pane */}
          <div className="bg-background p-5 sm:p-6">
            {activeTab === 'dashboard' && (
              <div className="space-y-5 text-left">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-muted">Monday · Today&apos;s Workspace</p>
                    <h4 className="mt-0.5 text-lg font-semibold tracking-tight text-foreground">
                      Good afternoon, Maya
                    </h4>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-accent-foreground">
                    <Play className="h-3 w-3 fill-current" />
                    Start Focusing
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { label: 'Focus Today', value: '1h 40m' },
                    { label: 'Sessions', value: '2' },
                    { label: 'Tasks Done', value: '3 / 6' },
                    { label: 'Streak', value: '6 days' },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-xl border border-border bg-card p-3"
                    >
                      <p className="text-[11px] text-muted">{stat.label}</p>
                      <p className="mt-1 font-mono text-base font-semibold text-foreground tabular-nums">
                        {stat.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-4">
                  <div className="rounded-xl border border-border bg-card p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground">
                        Today&apos;s Tasks
                      </span>
                      <span className="text-[11px] text-muted">3 remaining</span>
                    </div>
                    <div className="space-y-2">
                      {SAMPLE_TASKS.slice(0, 3).map((t) => (
                        <div
                          key={t.title}
                          className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-secondary/40 px-3 py-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="h-3.5 w-3.5 rounded border border-border-strong shrink-0" />
                            <span className="truncate text-xs text-foreground">
                              {t.title}
                            </span>
                          </div>
                          <span className="shrink-0 font-mono text-[10px] text-muted">
                            {t.time}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-card p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground">
                        Weekly Focus
                      </span>
                      <span className="font-mono text-[11px] text-accent-ink">
                        11h 20m
                      </span>
                    </div>
                    <div className="mt-4 flex items-end justify-between gap-2 h-24 pt-2">
                      {WEEKLY_BARS.map((bar, i) => (
                        <div
                          key={`${bar.day}-${i}`}
                          className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end"
                        >
                          <div
                            className={cn(
                              'w-full max-w-[18px] rounded-md transition-all',
                              i === 3 ? 'bg-accent' : 'bg-elevated border border-border',
                            )}
                            style={{ height: `${bar.pct}%` }}
                          />
                          <span className="text-[10px] text-muted">{bar.day}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'tasks' && (
              <div className="space-y-4 text-left">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-base font-semibold text-foreground">
                      Tasks
                    </h4>
                    <p className="text-xs text-muted">
                      Organize coursework by priority, due date, and subject.
                    </p>
                  </div>
                  <span className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground">
                    + New Task
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-lg border border-border bg-card px-2.5 py-1 font-medium text-foreground">
                    Today (3)
                  </span>
                  <span className="rounded-lg px-2.5 py-1 text-muted">
                    Upcoming (4)
                  </span>
                  <span className="rounded-lg px-2.5 py-1 text-muted">
                    Completed (12)
                  </span>
                </div>

                <div className="space-y-2">
                  {SAMPLE_TASKS.map((task) => (
                    <div
                      key={task.title}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={cn(
                            'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                            task.done
                              ? 'border-accent bg-accent text-accent-foreground'
                              : 'border-border-strong',
                          )}
                        >
                          {task.done && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        <div className="min-w-0">
                          <p
                            className={cn(
                              'truncate text-xs font-medium',
                              task.done
                                ? 'line-through text-muted'
                                : 'text-foreground',
                            )}
                          >
                            {task.title}
                          </p>
                          <div className="mt-1 flex items-center gap-2 text-[11px] text-muted">
                            <span>{task.subject}</span>
                            <span>·</span>
                            <span
                              className={cn(
                                task.priority === 'High' && 'text-danger',
                                task.priority === 'Medium' && 'text-warning',
                              )}
                            >
                              {task.priority}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className="hidden sm:inline-flex items-center gap-1 rounded-md border border-border bg-secondary px-2 py-1 font-mono text-[10px] text-foreground-secondary">
                        <Clock className="h-3 w-3" />
                        {task.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'focus' && (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-card p-1 text-xs">
                  <span className="rounded-lg bg-accent/15 px-3 py-1 font-medium text-accent-ink">
                    Focus · 50m
                  </span>
                  <span className="px-3 py-1 text-muted">Short Break · 10m</span>
                  <span className="px-3 py-1 text-muted">Long Break · 20m</span>
                </div>

                <div className="my-7 font-mono text-6xl sm:text-7xl font-semibold tracking-tight text-foreground tabular-nums">
                  42:18
                </div>

                <div className="w-full max-w-xs space-y-2">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                    <div className="h-full w-[16%] rounded-full bg-accent" />
                  </div>
                  <p className="text-xs text-foreground-secondary">
                    Focusing on:{' '}
                    <span className="text-foreground font-medium">
                      Linear Algebra — Eigenvalue problem set
                    </span>
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-xs font-semibold text-accent-foreground">
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Resume Session
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs text-foreground-secondary">
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
