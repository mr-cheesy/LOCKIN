import { useEffect, useMemo, useState } from 'react'
import { isSameDay, parseISO } from 'date-fns'
import {
  CheckCircle2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { toast } from 'sonner'
import { AppLayout } from '@/components/layout/AppLayout'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useAuth } from '@/contexts/AuthContext'
import { useWorkspace } from '@/contexts/WorkspaceContext'
import { useFocusTimer } from '@/contexts/FocusTimerContext'
import type { SessionType } from '@/types/database'
import type { AmbientSoundType } from '@/utils/sound'
import {
  formatMinutes,
  formatSecondsHuman,
  formatSecondsToClock,
  formatTimePreference,
} from '@/utils/formatters'
import { cn } from '@/lib/utils'

const SESSION_TABS: Array<{ id: SessionType; label: string }> = [
  { id: 'focus', label: 'Focus' },
  { id: 'short_break', label: 'Short break' },
  { id: 'long_break', label: 'Long break' },
]

const AMBIENT_OPTIONS: Array<{ id: AmbientSoundType; label: string; desc: string }> = [
  { id: 'off', label: 'Silent', desc: 'No background audio' },
  { id: 'rain', label: 'Soft rain', desc: 'Filtered brown noise' },
  { id: 'pink', label: 'Warm static', desc: 'Balanced pink noise' },
  { id: 'drone', label: 'Ambient tone', desc: 'Low harmonic chord' },
]

export default function FocusPage() {
  const { settings, updateSettings } = useAuth()
  const { tasks, focusSessions } = useWorkspace()
  const {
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
    start,
    pause,
    resume,
    reset,
    skip,
    incrementDistraction,
    setAmbientSound,
    setAmbientVolume,
  } = useFocusTimer()

  const [zenMode, setZenMode] = useState(false)
  const [settingsPopoverOpen, setSettingsPopoverOpen] = useState(false)
  const [focusMinsInput, setFocusMinsInput] = useState(
    String(settings?.focus_duration ?? 50),
  )
  const [shortMinsInput, setShortMinsInput] = useState(
    String(settings?.short_break_duration ?? 10),
  )
  const [longMinsInput, setLongMinsInput] = useState(
    String(settings?.long_break_duration ?? 20),
  )

  useEffect(() => {
    if (settings) {
      setFocusMinsInput(String(settings.focus_duration))
      setShortMinsInput(String(settings.short_break_duration))
      setLongMinsInput(String(settings.long_break_duration))
    }
  }, [settings])

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setZenMode(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && zenMode) {
        setZenMode(false)
      }
    }
    document.addEventListener('fullscreenchange', onFsChange)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [zenMode])

  const toggleZenMode = async () => {
    if (!zenMode) {
      setZenMode(true)
      try {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen()
        }
      } catch {
        // Fallback to chrome-hidden zen mode even if Fullscreen API is blocked
      }
    } else {
      setZenMode(false)
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen()
        }
      } catch {
        // Ignore exit errors
      }
    }
  }

  const handleSaveDurations = async (e: React.FormEvent) => {
    e.preventDefault()
    const focusVal = Math.min(180, Math.max(5, Number.parseInt(focusMinsInput, 10) || 50))
    const shortVal = Math.min(60, Math.max(1, Number.parseInt(shortMinsInput, 10) || 10))
    const longVal = Math.min(90, Math.max(5, Number.parseInt(longMinsInput, 10) || 20))

    try {
      await updateSettings({
        focus_duration: focusVal,
        short_break_duration: shortVal,
        long_break_duration: longVal,
      })
      toast.success('Timer intervals saved')
      setSettingsPopoverOpen(false)
    } catch {
      toast.error('Could not save timer intervals')
    }
  }

  const activeTasks = useMemo(
    () => tasks.filter((t) => t.status !== 'completed'),
    [tasks],
  )

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) || null,
    [selectedTaskId, tasks],
  )

  const todaysSessions = useMemo(() => {
    const today = new Date()
    return focusSessions.filter((s) => isSameDay(parseISO(s.started_at), today))
  }, [focusSessions])

  const todaysCompletedFocusCount = useMemo(
    () =>
      todaysSessions.filter(
        (s) => s.session_type === 'focus' && s.status === 'completed',
      ).length,
    [todaysSessions],
  )

  const todaysFocusMinutes = useMemo(() => {
    const secs = todaysSessions
      .filter((s) => s.session_type === 'focus')
      .reduce((acc, s) => acc + s.duration_seconds, 0)
    return Math.round(secs / 60)
  }, [todaysSessions])

  const timeFormat = settings?.time_format || '12h'

  // SVG progress circle metrics
  const radius = 132
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset =
    circumference - (progressPercent / 100) * circumference

  return (
    <AppLayout title="Focus" hideChrome={zenMode}>
      <div
        className={cn(
          'mx-auto flex flex-col items-center',
          zenMode
            ? 'min-h-screen justify-center px-4 py-8 max-w-2xl'
            : 'max-w-3xl space-y-8',
        )}
      >
        {/* Main Focus Stage */}
        <div
          className={cn(
            'w-full rounded-2xl border border-border bg-card p-6 sm:p-10',
            zenMode && 'border-transparent bg-transparent sm:p-4',
          )}
        >
          {/* Top bar: Session selector + optional tools */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="inline-flex items-center gap-1 rounded-xl border border-border bg-secondary p-1"
              role="tablist"
              aria-label="Session type"
            >
              {SESSION_TABS.map((tab) => {
                const active = sessionType === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => void setSessionType(tab.id)}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                      active
                        ? 'bg-card text-foreground shadow-sm border border-border'
                        : 'text-foreground-secondary hover:text-foreground',
                    )}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>

            <div className="flex items-center gap-1.5">
              {/* Ambient Sound Popover */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="iconSm"
                    aria-label="Ambient sound"
                    title="Ambient sound"
                    className={cn(ambientSound !== 'off' && 'text-accent-ink')}
                  >
                    {ambientSound === 'off' ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-64 space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-foreground">
                      Ambient sound
                    </p>
                    <p className="text-[11px] text-muted">
                      Optional gentle audio synthesized locally.
                    </p>
                  </div>
                  <div className="space-y-1">
                    {AMBIENT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAmbientSound(opt.id)}
                        className={cn(
                          'flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors',
                          ambientSound === opt.id
                            ? 'bg-accent/12 text-accent-ink font-medium'
                            : 'text-foreground-secondary hover:bg-elevated hover:text-foreground',
                        )}
                      >
                        <span>{opt.label}</span>
                        <span className="text-[10px] text-muted">{opt.desc}</span>
                      </button>
                    ))}
                  </div>
                  {ambientSound !== 'off' && (
                    <div className="space-y-1.5 pt-1 border-t border-border">
                      <div className="flex items-center justify-between text-[11px] text-muted">
                        <span>Volume</span>
                        <span className="font-mono">
                          {Math.round(ambientVolume * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.05}
                        max={1}
                        step={0.05}
                        value={ambientVolume}
                        onChange={(e) =>
                          setAmbientVolume(Number.parseFloat(e.target.value))
                        }
                        className="w-full accent-accent"
                        aria-label="Ambient sound volume"
                      />
                    </div>
                  )}
                </PopoverContent>
              </Popover>

              {/* Timer Durations Popover */}
              <Popover
                open={settingsPopoverOpen}
                onOpenChange={setSettingsPopoverOpen}
              >
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="iconSm"
                    aria-label="Customize timer durations"
                    title="Customize timer durations"
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-64">
                  <form onSubmit={handleSaveDurations} className="space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        Timer durations (minutes)
                      </p>
                      <p className="text-[11px] text-muted">
                        Changes apply immediately when the timer is idle.
                      </p>
                    </div>
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <Label htmlFor="dur-focus" className="text-xs">
                          Focus
                        </Label>
                        <Input
                          id="dur-focus"
                          type="number"
                          min={5}
                          max={180}
                          value={focusMinsInput}
                          onChange={(e) => setFocusMinsInput(e.target.value)}
                          className="h-8 w-20 text-right font-mono text-xs"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <Label htmlFor="dur-short" className="text-xs">
                          Short break
                        </Label>
                        <Input
                          id="dur-short"
                          type="number"
                          min={1}
                          max={60}
                          value={shortMinsInput}
                          onChange={(e) => setShortMinsInput(e.target.value)}
                          className="h-8 w-20 text-right font-mono text-xs"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <Label htmlFor="dur-long" className="text-xs">
                          Long break
                        </Label>
                        <Input
                          id="dur-long"
                          type="number"
                          min={5}
                          max={90}
                          value={longMinsInput}
                          onChange={(e) => setLongMinsInput(e.target.value)}
                          className="h-8 w-20 text-right font-mono text-xs"
                        />
                      </div>
                    </div>
                    <Button type="submit" size="sm" className="w-full">
                      Save intervals
                    </Button>
                  </form>
                </PopoverContent>
              </Popover>

              {/* Fullscreen Zen Toggle */}
              <Button
                variant="ghost"
                size="iconSm"
                onClick={() => void toggleZenMode()}
                aria-label={zenMode ? 'Exit fullscreen focus mode' : 'Enter fullscreen focus mode'}
                title={zenMode ? 'Exit fullscreen (Esc)' : 'Fullscreen focus mode'}
              >
                {zenMode ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Center Countdown Ring */}
          <div className="my-8 sm:my-10 flex flex-col items-center justify-center">
            <div className="relative flex h-[284px] w-[284px] sm:h-[304px] sm:w-[304px] items-center justify-center">
              <svg
                className="h-full w-full -rotate-90"
                viewBox="0 0 300 300"
                aria-hidden="true"
              >
                <circle
                  cx="150"
                  cy="150"
                  r={radius}
                  fill="none"
                  stroke="rgb(var(--border-subtle))"
                  strokeWidth="4"
                />
                <circle
                  cx="150"
                  cy="150"
                  r={radius}
                  fill="none"
                  stroke="rgb(var(--accent))"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-[stroke-dashoffset] duration-300 ease-linear"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
                  {sessionType === 'focus'
                    ? status === 'running'
                      ? 'In Focus'
                      : status === 'paused'
                        ? 'Paused'
                        : 'Ready to Focus'
                    : sessionType === 'short_break'
                      ? 'Short Break'
                      : 'Long Break'}
                </span>

                <div
                  className="mt-2 font-mono text-5xl sm:text-6xl font-semibold tracking-tight text-foreground tabular-nums"
                  aria-live="off"
                >
                  {formatSecondsToClock(remainingSeconds)}
                </div>

                <span className="mt-2 font-mono text-xs text-muted tabular-nums">
                  {Math.round(progressPercent)}% ·{' '}
                  {formatMinutes(Math.round(plannedDurationSeconds / 60))} block
                </span>
              </div>
            </div>

            {/* Selected task picker */}
            {sessionType === 'focus' && (
              <div className="mt-5 w-full max-w-sm">
                <Select
                  value={selectedTaskId || 'none'}
                  onValueChange={(v) =>
                    setSelectedTaskId(v === 'none' ? null : v)
                  }
                >
                  <SelectTrigger
                    aria-label="Select task to focus on"
                    className="h-10 bg-secondary/60 text-xs sm:text-sm"
                  >
                    <SelectValue placeholder="Select a task to focus on (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No specific task</SelectItem>
                    {activeTasks.map((task) => (
                      <SelectItem key={task.id} value={task.id}>
                        {task.title} ({task.subject})
                      </SelectItem>
                    ))}
                    {selectedTask && selectedTask.status === 'completed' && (
                      <SelectItem value={selectedTask.id}>
                        {selectedTask.title} (Completed)
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Primary Controls */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              {status === 'idle' && (
                <Button size="lg" onClick={start} className="min-w-[160px]">
                  <Play className="h-4 w-4 fill-current" />
                  Start {sessionType === 'focus' ? 'focus' : 'break'}
                </Button>
              )}

              {status === 'running' && (
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={pause}
                  className="min-w-[160px]"
                >
                  <Pause className="h-4 w-4" />
                  Pause
                </Button>
              )}

              {status === 'paused' && (
                <Button size="lg" onClick={resume} className="min-w-[160px]">
                  <Play className="h-4 w-4 fill-current" />
                  Resume
                </Button>
              )}

              <Button
                variant="outline"
                size="lg"
                onClick={() => void reset()}
                disabled={status === 'idle' && remainingSeconds === plannedDurationSeconds}
                aria-label="Reset timer"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </Button>

              <Button
                variant="ghost"
                size="lg"
                onClick={() => void skip()}
                aria-label="Skip session"
              >
                <SkipForward className="h-4 w-4" />
                Skip
              </Button>
            </div>

            {/* Subtle optional distraction tracker during active focus */}
            {sessionType === 'focus' && status !== 'idle' && (
              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  onClick={incrementDistraction}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary/70 px-3 py-1.5 text-xs text-foreground-secondary hover:text-foreground hover:border-border-strong transition-colors"
                >
                  <Plus className="h-3 w-3" />
                  Log distraction
                  {distractionsCount > 0 && (
                    <span className="ml-1 rounded bg-elevated px-1.5 py-0.5 font-mono text-[11px] text-foreground">
                      {distractionsCount}
                    </span>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Quiet status strip */}
          {!zenMode && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-foreground-secondary">
              <span>
                Today&apos;s completed focus sessions:{' '}
                <strong className="font-mono text-foreground">
                  {todaysCompletedFocusCount}
                </strong>
              </span>
              <span>
                Focused today:{' '}
                <strong className="font-mono text-foreground">
                  {formatMinutes(todaysFocusMinutes)}
                </strong>
              </span>
            </div>
          )}
        </div>

        {/* Session History */}
        {!zenMode && (
          <Card className="w-full">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Session history</CardTitle>
                  <CardDescription className="mt-1">
                    Completed and interrupted sessions recorded accurately by
                    timestamp.
                  </CardDescription>
                </div>
                <Badge variant="default" className="font-mono">
                  {focusSessions.length} total
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {focusSessions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-secondary/40 px-4 py-8 text-center">
                  <p className="text-sm font-medium text-foreground">
                    No focus sessions recorded yet
                  </p>
                  <p className="mt-1 text-xs text-foreground-secondary">
                    Start your first focus block above. Completed and
                    interrupted sessions appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {focusSessions.slice(0, 12).map((session) => {
                    const linked = session.task_id
                      ? tasks.find((t) => t.id === session.task_id)
                      : null
                    return (
                      <div
                        key={session.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <CheckCircle2
                              className={cn(
                                'h-3.5 w-3.5 shrink-0',
                                session.status === 'completed'
                                  ? 'text-accent-ink'
                                  : 'text-warning',
                              )}
                            />
                            <p className="truncate font-medium text-foreground">
                              {linked
                                ? linked.title
                                : session.session_type === 'focus'
                                  ? 'Unassigned focus session'
                                  : session.session_type === 'short_break'
                                    ? 'Short break'
                                    : 'Long break'}
                            </p>
                          </div>
                          <p className="pl-5 text-xs text-muted">
                            {linked ? `${linked.subject} · ` : ''}
                            {formatTimePreference(session.started_at, timeFormat)}{' '}
                            – {formatTimePreference(session.ended_at, timeFormat)}
                            {session.distractions_count > 0
                              ? ` · ${session.distractions_count} ${session.distractions_count === 1 ? 'distraction' : 'distractions'}`
                              : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-xs font-medium text-foreground tabular-nums">
                            {formatSecondsHuman(session.duration_seconds)}
                          </span>
                          <Badge
                            variant={
                              session.status === 'completed'
                                ? 'accent'
                                : 'warning'
                            }
                          >
                            {session.status}
                          </Badge>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  )
}
