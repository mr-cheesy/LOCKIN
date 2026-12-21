import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  eachDayOfInterval,
  format,
  isSameDay,
  parseISO,
  startOfDay,
  subDays,
} from 'date-fns'
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Flame,
  Play,
  Timer,
  TrendingUp,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AppLayout } from '@/components/layout/AppLayout'
import { EmptyState } from '@/components/common/EmptyState'
import { ActivityHeatmap } from '@/components/progress/ActivityHeatmap'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useWorkspace } from '@/contexts/WorkspaceContext'
import {
  calculateConsistencyStreak,
  formatMinutes,
  getTodaysFocusMinutes,
} from '@/utils/formatters'

type DateRangeDays = 7 | 30 | 90

export default function ProgressPage() {
  const { tasks, focusSessions } = useWorkspace()
  const [rangeDays, setRangeDays] = useState<DateRangeDays>(7)

  const focusOnlySessions = useMemo(
    () =>
      focusSessions.filter(
        (s) => s.session_type === 'focus' && s.duration_seconds > 0,
      ),
    [focusSessions],
  )

  const metrics = useMemo(() => {
    const today = startOfDay(new Date())
    const rangeStart = subDays(today, rangeDays - 1)
    const weekStart = subDays(today, 6)
    const monthStart = subDays(today, 29)

    const dailyMinutes = getTodaysFocusMinutes(focusSessions)

    const weeklySeconds = focusOnlySessions
      .filter((s) => parseISO(s.started_at) >= weekStart)
      .reduce((acc, s) => acc + s.duration_seconds, 0)

    const monthlySeconds = focusOnlySessions
      .filter((s) => parseISO(s.started_at) >= monthStart)
      .reduce((acc, s) => acc + s.duration_seconds, 0)

    const rangeSessions = focusOnlySessions.filter(
      (s) => parseISO(s.started_at) >= rangeStart,
    )
    const rangeTotalSeconds = rangeSessions.reduce(
      (acc, s) => acc + s.duration_seconds,
      0,
    )
    const rangeCompletedSessions = rangeSessions.filter(
      (s) => s.status === 'completed',
    ).length

    const rangeCompletedTasks = tasks.filter(
      (t) =>
        t.status === 'completed' &&
        t.completed_at &&
        parseISO(t.completed_at) >= rangeStart,
    ).length

    const avgDailyMinutes = Math.round(rangeTotalSeconds / 60 / rangeDays)
    const streak = calculateConsistencyStreak(focusSessions, tasks)

    return {
      dailyMinutes,
      weeklyMinutes: Math.round(weeklySeconds / 60),
      monthlyMinutes: Math.round(monthlySeconds / 60),
      rangeCompletedSessions,
      rangeCompletedTasks,
      avgDailyMinutes,
      streak,
    }
  }, [focusOnlySessions, focusSessions, rangeDays, tasks])

  const dailySeries = useMemo(() => {
    const today = startOfDay(new Date())
    const start = subDays(today, rangeDays - 1)
    const days = eachDayOfInterval({ start, end: today })

    return days.map((day) => {
      const minutes = Math.round(
        focusOnlySessions
          .filter((s) => isSameDay(parseISO(s.started_at), day))
          .reduce((acc, s) => acc + s.duration_seconds, 0) / 60,
      )
      const tasksDone = tasks.filter(
        (t) =>
          t.status === 'completed' &&
          t.completed_at &&
          isSameDay(parseISO(t.completed_at), day),
      ).length

      return {
        label:
          rangeDays === 7 ? format(day, 'EEE') : format(day, 'MMM d'),
        fullDate: format(day, 'EEE, MMM d'),
        minutes,
        tasksDone,
        isToday: isSameDay(day, today),
      }
    })
  }, [focusOnlySessions, rangeDays, tasks])

  const subjectDistribution = useMemo(() => {
    const today = startOfDay(new Date())
    const rangeStart = subDays(today, rangeDays - 1)
    const taskMap = new Map(tasks.map((t) => [t.id, t]))
    const totals = new Map<string, number>()

    for (const s of focusOnlySessions) {
      if (parseISO(s.started_at) < rangeStart) continue
      const task = s.task_id ? taskMap.get(s.task_id) : null
      const subject = task?.subject || 'General'
      totals.set(subject, (totals.get(subject) || 0) + s.duration_seconds)
    }

    const totalAllSeconds = Array.from(totals.values()).reduce(
      (a, b) => a + b,
      0,
    )

    return Array.from(totals.entries())
      .map(([subject, seconds]) => ({
        subject,
        minutes: Math.round(seconds / 60),
        percent:
          totalAllSeconds > 0
            ? Math.round((seconds / totalAllSeconds) * 100)
            : 0,
      }))
      .sort((a, b) => b.minutes - a.minutes)
  }, [focusOnlySessions, rangeDays, tasks])

  const hasAnyData =
    focusOnlySessions.length > 0 ||
    tasks.some((t) => t.status === 'completed')

  return (
    <AppLayout title="Progress">
      <div className="space-y-6">
        {/* Header & Range filter */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Study overview
            </h2>
            <p className="mt-0.5 text-sm text-foreground-secondary">
              Derived directly from your recorded sessions and completed tasks.
            </p>
          </div>

          <Tabs
            value={String(rangeDays)}
            onValueChange={(v) => setRangeDays(Number(v) as DateRangeDays)}
          >
            <TabsList>
              <TabsTrigger value="7">7 days</TabsTrigger>
              <TabsTrigger value="30">30 days</TabsTrigger>
              <TabsTrigger value="90">90 days</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {!hasAnyData ? (
          <EmptyState
            icon={BarChart3}
            title="Your progress starts with one session"
            description="Complete a focus session or check off a task to unlock honest charts of your study rhythm, subjects, and consistency."
            action={
              <Button asChild size="sm">
                <Link to="/app/focus">
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Start a focus session
                </Link>
              </Button>
            }
          />
        ) : (
          <>
            {/* Top summary metrics */}
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Card className="p-4">
                <div className="flex items-center justify-between text-xs text-foreground-secondary">
                  <span>Daily focus (today)</span>
                  <Clock className="h-4 w-4 text-muted" />
                </div>
                <p className="mt-2.5 font-mono text-2xl font-semibold text-foreground tabular-nums">
                  {formatMinutes(metrics.dailyMinutes)}
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  7d: {formatMinutes(metrics.weeklyMinutes)} · 30d:{' '}
                  {formatMinutes(metrics.monthlyMinutes)}
                </p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between text-xs text-foreground-secondary">
                  <span>Avg daily ({rangeDays}d)</span>
                  <TrendingUp className="h-4 w-4 text-muted" />
                </div>
                <p className="mt-2.5 font-mono text-2xl font-semibold text-foreground tabular-nums">
                  {formatMinutes(metrics.avgDailyMinutes)}
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  Steady rhythm over extremes
                </p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between text-xs text-foreground-secondary">
                  <span>Completed ({rangeDays}d)</span>
                  <CheckCircle2 className="h-4 w-4 text-muted" />
                </div>
                <p className="mt-2.5 font-mono text-2xl font-semibold text-foreground tabular-nums">
                  {metrics.rangeCompletedTasks}{' '}
                  <span className="text-xs font-sans font-normal text-muted">
                    tasks
                  </span>
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  {metrics.rangeCompletedSessions} completed focus{' '}
                  {metrics.rangeCompletedSessions === 1
                    ? 'session'
                    : 'sessions'}
                </p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between text-xs text-foreground-secondary">
                  <span>Consistency streak</span>
                  <Flame className="h-4 w-4 text-muted" />
                </div>
                <p className="mt-2.5 font-mono text-2xl font-semibold text-foreground tabular-nums">
                  {metrics.streak}{' '}
                  <span className="text-xs font-sans font-normal text-muted">
                    {metrics.streak === 1 ? 'day' : 'days'}
                  </span>
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  Consecutive active days
                </p>
              </Card>
            </section>

            {/* Focus Time Bar Chart & Daily Activity Area Chart */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle>Focus time ({rangeDays} days)</CardTitle>
                  <CardDescription>
                    Minutes focused each day over the selected window.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-60 w-full pt-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={dailySeries}
                        margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="rgb(var(--border-subtle))"
                        />
                        <XAxis
                          dataKey="label"
                          axisLine={false}
                          tickLine={false}
                          interval={
                            rangeDays === 7 ? 0 : rangeDays === 30 ? 4 : 13
                          }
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
                            const d = payload[0].payload as {
                              fullDate: string
                              minutes: number
                            }
                            return (
                              <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-lg">
                                <p className="text-muted">{d.fullDate}</p>
                                <p className="mt-0.5 font-mono font-semibold text-foreground">
                                  {formatMinutes(d.minutes)} focused
                                </p>
                              </div>
                            )
                          }}
                        />
                        <Bar
                          dataKey="minutes"
                          radius={[5, 5, 2, 2]}
                          maxBarSize={rangeDays === 7 ? 32 : 16}
                        >
                          {dailySeries.map((entry, idx) => (
                            <Cell
                              key={`bar-${idx}`}
                              fill={
                                entry.isToday
                                  ? 'rgb(var(--accent))'
                                  : 'rgb(var(--accent) / 0.55)'
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle>Daily activity trend</CardTitle>
                  <CardDescription>
                    Focus continuity alongside completed tasks.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-60 w-full pt-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={dailySeries}
                        margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient
                            id="lockinFocusArea"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor="rgb(var(--accent))"
                              stopOpacity={0.28}
                            />
                            <stop
                              offset="95%"
                              stopColor="rgb(var(--accent))"
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="rgb(var(--border-subtle))"
                        />
                        <XAxis
                          dataKey="label"
                          axisLine={false}
                          tickLine={false}
                          interval={
                            rangeDays === 7 ? 0 : rangeDays === 30 ? 4 : 13
                          }
                          tick={{ fill: 'rgb(var(--text-muted))', fontSize: 11 }}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: 'rgb(var(--text-muted))', fontSize: 11 }}
                        />
                        <RechartsTooltip
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null
                            const d = payload[0].payload as {
                              fullDate: string
                              minutes: number
                              tasksDone: number
                            }
                            return (
                              <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-lg space-y-0.5">
                                <p className="text-muted">{d.fullDate}</p>
                                <p className="font-mono font-semibold text-foreground">
                                  {formatMinutes(d.minutes)} focus
                                </p>
                                <p className="font-mono text-foreground-secondary">
                                  {d.tasksDone}{' '}
                                  {d.tasksDone === 1 ? 'task' : 'tasks'} done
                                </p>
                              </div>
                            )
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="minutes"
                          stroke="rgb(var(--accent))"
                          strokeWidth={2}
                          fill="url(#lockinFocusArea)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </section>

            {/* Subject Distribution + Activity Heatmap */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle>Subject distribution</CardTitle>
                  <CardDescription>
                    Time allocated by task subject over the last {rangeDays}{' '}
                    days.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {subjectDistribution.length === 0 ? (
                    <div className="flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-secondary/40 text-center px-4">
                      <Timer className="h-5 w-5 text-muted mb-2" />
                      <p className="text-xs text-foreground-secondary">
                        No focus sessions recorded in this date window.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {subjectDistribution.map((item, idx) => (
                        <div key={item.subject} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-foreground">
                              {item.subject}
                            </span>
                            <span className="font-mono text-foreground-secondary tabular-nums">
                              {formatMinutes(item.minutes)} ({item.percent}%)
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${Math.max(4, item.percent)}%`,
                                backgroundColor:
                                  idx === 0
                                    ? 'rgb(var(--accent))'
                                    : idx === 1
                                      ? 'rgb(var(--accent) / 0.7)'
                                      : 'rgb(var(--text-secondary) / 0.55)',
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle>Activity heatmap</CardTitle>
                  <CardDescription>
                    Daily focus presence across the past {rangeDays} days.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ActivityHeatmap
                    sessions={focusOnlySessions}
                    days={rangeDays}
                  />
                </CardContent>
              </Card>
            </section>
          </>
        )}
      </div>
    </AppLayout>
  )
}
