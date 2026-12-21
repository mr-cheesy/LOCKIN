import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  endOfToday,
  format,
  isAfter,
  isSameDay,
  parseISO,
  startOfWeek,
  addDays,
} from 'date-fns'
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Play,
  Plus,
  Timer,
  Trophy,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { toast } from 'sonner'
import { AppLayout } from '@/components/layout/AppLayout'
import { EmptyState } from '@/components/common/EmptyState'
import { TaskFormModal } from '@/components/tasks/TaskFormModal'
import { TaskItemRow } from '@/components/tasks/TaskItemRow'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/contexts/AuthContext'
import { useWorkspace } from '@/contexts/WorkspaceContext'
import { useFocusTimer } from '@/contexts/FocusTimerContext'
import { rankingsService } from '@/services/rankingsService'
import type { CreateTaskInput, RankingEntry, StudyGroup, Task } from '@/types/database'
import {
  calculateConsistencyStreak,
  formatDueDateLabel,
  formatMinutes,
  getFirstName,
  getGreetingByLocalTime,
  getTodaysFocusMinutes,
} from '@/utils/formatters'

export default function HomePage() {
  const { user, profile, settings, isDemoMode } = useAuth()
  const {
    tasks,
    focusSessions,
    loading,
    createTask,
    toggleTaskCompleted,
    updateTask,
    deleteTask,
  } = useWorkspace()
  const { setSelectedTaskId } = useFocusTimer()
  const navigate = useNavigate()

  const [addModalOpen, setAddModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [myGlobalRank, setMyGlobalRank] = useState<RankingEntry | null>(null)
  const [topGroup, setTopGroup] = useState<StudyGroup | null>(null)

  useEffect(() => {
    if (!user) return
    let mounted = true
    Promise.all([
      rankingsService.getGlobalDailyRankings(
        user.id,
        profile,
        focusSessions,
        isDemoMode,
      ),
      rankingsService.listGroups(user.id, profile, focusSessions, isDemoMode),
    ])
      .then(([globalList, groupList]) => {
        if (!mounted) return
        setMyGlobalRank(globalList.find((e) => e.is_current_user) || null)
        setTopGroup(groupList[0] || null)
      })
      .catch(() => {
        // Optional widget — ignore if migration 003 not yet applied
      })
    return () => {
      mounted = false
    }
  }, [focusSessions, isDemoMode, profile, user])

  const timeFormat = settings?.time_format || '12h'
  const dailyGoalMinutes = settings?.daily_focus_goal || 180
  const weekStartsOn = settings?.first_day_of_week === 'sunday' ? 0 : 1

  const todayFocusMinutes = useMemo(
    () => getTodaysFocusMinutes(focusSessions),
    [focusSessions],
  )
  const dailyGoalProgress = Math.min(
    100,
    Math.round((todayFocusMinutes / Math.max(1, dailyGoalMinutes)) * 100),
  )

  const todaysTasks = useMemo(() => {
    const endToday = endOfToday()
    return tasks
      .filter((t) => {
        if (t.status === 'completed') return false
        if (!t.due_date) return true
        return !isAfter(parseISO(t.due_date), endToday)
      })
      .sort((a, b) => {
        const pWeight = { high: 0, medium: 1, low: 2 }
        if (pWeight[a.priority] !== pWeight[b.priority]) {
          return pWeight[a.priority] - pWeight[b.priority]
        }
        return (a.due_date || '').localeCompare(b.due_date || '')
      })
  }, [tasks])

  const upcomingTasks = useMemo(() => {
    const endToday = endOfToday()
    return tasks
      .filter(
        (t) =>
          t.status !== 'completed' &&
          t.due_date &&
          isAfter(parseISO(t.due_date), endToday),
      )
      .sort((a, b) => (a.due_date || '').localeCompare(b.due_date || ''))
      .slice(0, 5)
  }, [tasks])

  const stats = useMemo(() => {
    const completedTasksCount = tasks.filter(
      (t) => t.status === 'completed',
    ).length
    const completedFocusSessions = focusSessions.filter(
      (s) => s.session_type === 'focus' && s.status === 'completed',
    )
    const totalFocusSeconds = focusSessions
      .filter((s) => s.session_type === 'focus')
      .reduce((acc, s) => acc + s.duration_seconds, 0)
    const streak = calculateConsistencyStreak(focusSessions, tasks)

    return {
      completedTasksCount,
      completedSessionsCount: completedFocusSessions.length,
      totalFocusMinutes: Math.round(totalFocusSeconds / 60),
      streak,
    }
  }, [focusSessions, tasks])

  const weeklyChartData = useMemo(() => {
    const weekStart = startOfWeek(new Date(), { weekStartsOn })
    const today = new Date()
    return Array.from({ length: 7 }, (_, i) => {
      const day = addDays(weekStart, i)
      const seconds = focusSessions
        .filter(
          (s) =>
            s.session_type === 'focus' &&
            isSameDay(parseISO(s.started_at), day),
        )
        .reduce((acc, s) => acc + s.duration_seconds, 0)
      return {
        label: format(day, 'EEE'),
        fullDate: format(day, 'MMM d'),
        minutes: Math.round(seconds / 60),
        isToday: isSameDay(day, today),
      }
    })
  }, [focusSessions, weekStartsOn])

  const weeklyTotalMinutes = useMemo(
    () => weeklyChartData.reduce((acc, d) => acc + d.minutes, 0),
    [weeklyChartData],
  )

  const handleSaveTask = async (payload: CreateTaskInput) => {
    try {
      if (editingTask) {
        await updateTask(editingTask.id, payload)
        toast.success('Task updated')
        setEditingTask(null)
      } else {
        await createTask(payload)
        toast.success('Task added')
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save task')
    }
  }

  const handleToggleTask = async (task: Task) => {
    try {
      const updated = await toggleTaskCompleted(task)
      toast.success(
        updated.status === 'completed'
          ? 'Task marked completed'
          : 'Task reopened',
      )
    } catch {
      toast.error('Could not update task status')
    }
  }

  const handleDeleteTask = async (task: Task) => {
    try {
      await deleteTask(task.id)
      toast.success('Task deleted')
    } catch {
      toast.error('Could not delete task')
    }
  }

  const handleFocusTask = (task: Task) => {
    setSelectedTaskId(task.id)
    navigate('/app/focus')
  }

  const firstName = getFirstName(profile?.full_name, user?.email)
  const greeting = getGreetingByLocalTime()
  const formattedToday = format(new Date(), 'EEEE, MMMM d')
  const remainingGoalMinutes = Math.max(0, dailyGoalMinutes - todayFocusMinutes)

  return (
    <AppLayout title="Home">
      <div className="space-y-6">
        {/* Welcome Header */}
        <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              {formattedToday}
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              {greeting}, {firstName}.
            </h2>
            <p className="text-sm text-foreground-secondary">
              {todaysTasks.length === 0
                ? 'Your slate for today is clear. Plan a task or begin a quiet focus block.'
                : `${todaysTasks.length} ${todaysTasks.length === 1 ? 'task' : 'tasks'} queued for today. Pick one and begin.`}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              onClick={() => {
                setEditingTask(null)
                setAddModalOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              Add task
            </Button>
            <Button asChild>
              <Link to="/app/focus">
                <Play className="h-3.5 w-3.5 fill-current" />
                Start focusing
              </Link>
            </Button>
          </div>
        </section>

        {/* Daily Focus Card + Quick Stats */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr]">
          <Card className="flex flex-col justify-between">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <CardDescription>Daily focus goal</CardDescription>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="font-mono text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                      {formatMinutes(todayFocusMinutes)}
                    </span>
                    <span className="font-mono text-sm text-muted">
                      / {formatMinutes(dailyGoalMinutes)}
                    </span>
                  </div>
                </div>
                <span className="rounded-xl border border-accent/30 bg-accent/12 px-2.5 py-1 font-mono text-xs font-semibold text-accent-ink tabular-nums">
                  {dailyGoalProgress}%
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Progress value={dailyGoalProgress} />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-foreground-secondary">
                <span>
                  {remainingGoalMinutes === 0
                    ? 'Daily focus goal reached.'
                    : `${formatMinutes(remainingGoalMinutes)} remaining to reach today’s goal.`}
                </span>
                <Link
                  to="/app/focus"
                  className="inline-flex items-center gap-1 font-medium text-accent-ink hover:underline"
                >
                  Open focus timer
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* 4 Quick Statistics */}
          <div className="grid grid-cols-2 gap-3">
            {[
              {
                label: 'Tasks completed',
                value: String(stats.completedTasksCount),
                icon: CheckCircle2,
              },
              {
                label: 'Focus sessions',
                value: String(stats.completedSessionsCount),
                icon: Timer,
              },
              {
                label: 'Total focus time',
                value: formatMinutes(stats.totalFocusMinutes),
                icon: Clock,
              },
              {
                label: 'Consistency streak',
                value: `${stats.streak} ${stats.streak === 1 ? 'day' : 'days'}`,
                icon: Flame,
              },
            ].map((item) => {
              const Icon = item.icon
              return (
                <Card key={item.label} className="p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-foreground-secondary">
                    <span className="text-xs">{item.label}</span>
                    <Icon className="h-4 w-4 text-muted" />
                  </div>
                  {loading ? (
                    <Skeleton className="mt-3 h-7 w-16" />
                  ) : (
                    <p className="mt-3 font-mono text-xl sm:text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                      {item.value}
                    </p>
                  )}
                </Card>
              )
            })}
          </div>
        </section>

        {/* Main Two-Column Area: Today's Tasks + Side Column (Upcoming & Weekly Chart) */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
          {/* Today's Tasks */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <div>
                <CardTitle>Today&apos;s Tasks</CardTitle>
                <CardDescription className="mt-1">
                  Prioritize what matters before the end of the day.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditingTask(null)
                    setAddModalOpen(true)
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link to="/app/tasks">View all</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-2.5">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : todaysTasks.length === 0 ? (
                <EmptyState
                  icon={CheckCircle2}
                  title="Nothing left on today's list"
                  description="Add a task for today or jump directly into a timed focus session."
                  action={
                    <Button
                      size="sm"
                      onClick={() => {
                        setEditingTask(null)
                        setAddModalOpen(true)
                      }}
                    >
                      <Plus className="h-4 w-4" />
                      Add today&apos;s first task
                    </Button>
                  }
                />
              ) : (
                <div className="space-y-2.5">
                  {todaysTasks.slice(0, 6).map((task) => (
                    <TaskItemRow
                      key={task.id}
                      task={task}
                      timeFormat={timeFormat}
                      compact
                      onToggleComplete={handleToggleTask}
                      onStartFocus={handleFocusTask}
                      onEdit={(t) => {
                        setEditingTask(t)
                        setAddModalOpen(true)
                      }}
                      onDelete={handleDeleteTask}
                    />
                  ))}
                  {todaysTasks.length > 6 && (
                    <div className="pt-1 text-center">
                      <Button asChild variant="ghost" size="sm">
                        <Link to="/app/tasks">
                          View {todaysTasks.length - 6} more tasks
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Right Column: Weekly Overview + Upcoming */}
          <div className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <div>
                  <CardTitle>Weekly Overview</CardTitle>
                  <CardDescription className="mt-1">
                    {weeklyTotalMinutes > 0
                      ? `${formatMinutes(weeklyTotalMinutes)} focused this week`
                      : 'No sessions logged this week yet'}
                  </CardDescription>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/app/progress">Details</Link>
                </Button>
              </CardHeader>
              <CardContent>
                {weeklyTotalMinutes === 0 ? (
                  <div className="flex h-40 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-secondary/40 px-4 text-center">
                    <p className="text-xs text-foreground-secondary">
                      Complete a focus session to see your weekly study rhythm.
                    </p>
                  </div>
                ) : (
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={weeklyChartData}
                        margin={{ top: 8, right: 4, left: -24, bottom: 0 }}
                      >
                        <XAxis
                          dataKey="label"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: 'rgb(var(--text-muted))', fontSize: 11 }}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: 'rgb(var(--text-muted))', fontSize: 11 }}
                          tickFormatter={(v: number) => `${v}m`}
                        />
                        <RechartsTooltip
                          cursor={{ fill: 'rgb(var(--bg-elevated) / 0.5)' }}
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null
                            const data = payload[0].payload as {
                              fullDate: string
                              minutes: number
                            }
                            return (
                              <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-lg">
                                <p className="text-muted">{data.fullDate}</p>
                                <p className="mt-0.5 font-mono font-semibold text-foreground">
                                  {formatMinutes(data.minutes)}
                                </p>
                              </div>
                            )
                          }}
                        />
                        <Bar dataKey="minutes" radius={[6, 6, 4, 4]} maxBarSize={28}>
                          {weeklyChartData.map((entry, idx) => (
                            <Cell
                              key={`cell-${idx}`}
                              fill={
                                entry.isToday
                                  ? 'rgb(var(--accent))'
                                  : 'rgb(var(--border-strong))'
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <div>
                  <CardTitle>Upcoming</CardTitle>
                  <CardDescription className="mt-1">
                    Deadlines coming up next.
                  </CardDescription>
                </div>
                <CalendarClock className="h-4 w-4 text-muted" />
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : upcomingTasks.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border bg-secondary/40 px-4 py-6 text-center">
                    <p className="text-xs text-foreground-secondary">
                      No upcoming deadlines scheduled.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {upcomingTasks.map((task) => (
                      <div
                        key={task.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {task.title}
                          </p>
                          <p className="text-[11px] text-muted">{task.subject}</p>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] text-foreground-secondary">
                          {formatDueDateLabel(task.due_date, timeFormat)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <div>
                  <CardTitle>Daily Standings</CardTitle>
                  <CardDescription className="mt-1">
                    Global focus rank &amp; friend group leader.
                  </CardDescription>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/app/rankings">Open</Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <Link
                  to="/app/rankings"
                  className="flex items-center justify-between rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 transition-colors hover:border-border-strong"
                >
                  <span className="inline-flex items-center gap-2 text-xs text-foreground-secondary">
                    <Trophy className="h-3.5 w-3.5 text-accent-ink" />
                    Global daily rank
                  </span>
                  <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
                    {myGlobalRank ? `#${myGlobalRank.rank}` : '—'}
                  </span>
                </Link>

                {topGroup && topGroup.leader && (
                  <Link
                    to="/app/rankings"
                    className="flex items-center justify-between gap-2 rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 transition-colors hover:border-border-strong"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-foreground">
                        {topGroup.name}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted">
                        <Crown className="h-3 w-3 text-accent-ink" />
                        Leader:{' '}
                        {topGroup.leader.is_current_user
                          ? 'You'
                          : topGroup.leader.full_name}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-semibold text-accent-ink tabular-nums">
                      {formatMinutes(
                        Math.round(topGroup.leader.total_seconds / 60),
                      )}
                    </span>
                  </Link>
                )}
              </CardContent>
            </Card>
          </div>
        </section>
      </div>

      <TaskFormModal
        open={addModalOpen}
        onOpenChange={(open) => {
          setAddModalOpen(open)
          if (!open) setEditingTask(null)
        }}
        initialTask={editingTask}
        onSubmitTask={handleSaveTask}
      />
    </AppLayout>
  )
}
