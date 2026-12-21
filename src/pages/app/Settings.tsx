import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import {
  Bell,
  Download,
  Globe,
  KeyRound,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Shield,
  Sun,
  Timer,
  UserCog,
  UserX,
} from 'lucide-react'
import { toast } from 'sonner'
import { AppLayout } from '@/components/layout/AppLayout'
import {
  ChangePasswordModal,
  DeleteAccountModal,
} from '@/components/profile/AccountActionsModals'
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/contexts/AuthContext'
import { useTheme } from '@/contexts/ThemeContext'
import { accountService } from '@/services/dataService'
import type {
  AccentColor,
  FirstDayOfWeek,
  ProfileVisibility,
  ThemeMode,
  TimeFormat,
} from '@/types/database'
import { downloadJsonFile } from '@/utils/formatters'
import { cn } from '@/lib/utils'

const ACCENT_SWATCHES: Array<{ id: AccentColor; label: string; hex: string }> = [
  { id: 'lime', label: 'Lime (Default)', hex: '#B5FF66' },
  { id: 'sky', label: 'Ice Blue', hex: '#7DD3FC' },
  { id: 'amber', label: 'Warm Amber', hex: '#FCD34D' },
  { id: 'coral', label: 'Soft Coral', hex: '#FDA4AF' },
  { id: 'violet', label: 'Lavender', hex: '#C4B5FD' },
]

const COMMON_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
]

export default function SettingsPage() {
  const { user, settings, isDemoMode, updateSettings, signOut } = useAuth()
  const { theme, accentColor, setTheme, setAccentColor } = useTheme()
  const navigate = useNavigate()

  const [exporting, setExporting] = useState(false)
  const [changePwOpen, setChangePwOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const [focusDur, setFocusDur] = useState<string>(
    String(settings?.focus_duration ?? 50),
  )
  const [shortBreakDur, setShortBreakDur] = useState<string>(
    String(settings?.short_break_duration ?? 10),
  )
  const [longBreakDur, setLongBreakDur] = useState<string>(
    String(settings?.long_break_duration ?? 20),
  )
  const [dailyGoal, setDailyGoal] = useState<string>(
    String(settings?.daily_focus_goal ?? 180),
  )

  const timezones = useMemo(() => {
    const localTz =
      typeof Intl !== 'undefined'
        ? Intl.DateTimeFormat().resolvedOptions().timeZone
        : 'UTC'
    const list = new Set<string>(COMMON_TIMEZONES)
    if (localTz) list.add(localTz)
    if (settings?.timezone) list.add(settings.timezone)
    return Array.from(list).sort()
  }, [settings?.timezone])

  const patchSettings = async (
    patch: Parameters<typeof updateSettings>[0],
    message = 'Settings saved',
  ) => {
    try {
      await updateSettings(patch)
      toast.success(message)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Could not save setting.',
      )
    }
  }

  const handleThemeSelect = (nextTheme: ThemeMode) => {
    setTheme(nextTheme)
    void patchSettings({ theme: nextTheme }, `Theme set to ${nextTheme}`)
  }

  const handleAccentSelect = (nextAccent: AccentColor) => {
    setAccentColor(nextAccent)
    void patchSettings({ accent_color: nextAccent }, 'Accent color updated')
  }

  const handleSaveFocusDurations = (e: React.FormEvent) => {
    e.preventDefault()
    const focus = Math.min(180, Math.max(5, Number.parseInt(focusDur, 10) || 50))
    const shortB = Math.min(60, Math.max(1, Number.parseInt(shortBreakDur, 10) || 10))
    const longB = Math.min(90, Math.max(5, Number.parseInt(longBreakDur, 10) || 20))
    const goal = Math.min(960, Math.max(15, Number.parseInt(dailyGoal, 10) || 180))

    setFocusDur(String(focus))
    setShortBreakDur(String(shortB))
    setLongBreakDur(String(longB))
    setDailyGoal(String(goal))

    void patchSettings(
      {
        focus_duration: focus,
        short_break_duration: shortB,
        long_break_duration: longB,
        daily_focus_goal: goal,
      },
      'Focus timer settings updated',
    )
  }

  const handleNotificationToggle = (
    key: 'task_reminders' | 'focus_completion' | 'daily_reminders' | 'weekly_summary',
    checked: boolean,
  ) => {
    if (!settings) return
    void patchSettings(
      {
        notification_preferences: {
          ...settings.notification_preferences,
          [key]: checked,
        },
      },
      'Notification preference saved',
    )
  }

  const handleExportData = async () => {
    if (!user) return
    setExporting(true)
    try {
      const payload = await accountService.exportData(user.id, isDemoMode)
      const filename = `lockin-export-${format(new Date(), 'yyyy-MM-dd')}.json`
      downloadJsonFile(filename, payload)
      toast.success('Account data exported')
    } catch {
      toast.error('Could not export account data')
    } finally {
      setExporting(false)
    }
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  if (!settings) return null

  return (
    <AppLayout title="Settings">
      <div className="mx-auto max-w-4xl">
        <Tabs defaultValue="general" className="space-y-6">
          <div className="overflow-x-auto pb-1">
            <TabsList className="w-full sm:w-auto justify-start">
              <TabsTrigger value="general">
                <Globe className="h-3.5 w-3.5" />
                General
              </TabsTrigger>
              <TabsTrigger value="appearance">
                <Palette className="h-3.5 w-3.5" />
                Appearance
              </TabsTrigger>
              <TabsTrigger value="notifications">
                <Bell className="h-3.5 w-3.5" />
                Notifications
              </TabsTrigger>
              <TabsTrigger value="focus">
                <Timer className="h-3.5 w-3.5" />
                Focus
              </TabsTrigger>
              <TabsTrigger value="privacy">
                <Shield className="h-3.5 w-3.5" />
                Privacy
              </TabsTrigger>
              <TabsTrigger value="account">
                <UserCog className="h-3.5 w-3.5" />
                Account
              </TabsTrigger>
            </TabsList>
          </div>

          {/* GENERAL */}
          <TabsContent value="general">
            <Card>
              <CardHeader>
                <CardTitle>General preferences</CardTitle>
                <CardDescription>
                  Regional formatting used across your dashboard, tasks, and
                  analytics.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Language</Label>
                    <Select
                      value={settings.language}
                      onValueChange={(v) => void patchSettings({ language: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en">English (US)</SelectItem>
                        <SelectItem value="en-GB">English (UK)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Time format</Label>
                    <Select
                      value={settings.time_format}
                      onValueChange={(v) =>
                        void patchSettings({ time_format: v as TimeFormat })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="12h">12-hour (2:30 PM)</SelectItem>
                        <SelectItem value="24h">24-hour (14:30)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>First day of week</Label>
                    <Select
                      value={settings.first_day_of_week}
                      onValueChange={(v) =>
                        void patchSettings({
                          first_day_of_week: v as FirstDayOfWeek,
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="monday">Monday</SelectItem>
                        <SelectItem value="sunday">Sunday</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Time zone</Label>
                    <Select
                      value={settings.timezone}
                      onValueChange={(v) => void patchSettings({ timezone: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {timezones.map((tz) => (
                          <SelectItem key={tz} value={tz}>
                            {tz}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* APPEARANCE */}
          <TabsContent value="appearance">
            <Card>
              <CardHeader>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>
                  Choose a theme and optional accent highlight for your
                  workspace.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2.5">
                  <Label>Theme mode</Label>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {(
                      [
                        {
                          id: 'dark',
                          label: 'Dark',
                          desc: 'Minimal charcoal canvas',
                          icon: Moon,
                        },
                        {
                          id: 'light',
                          label: 'Light',
                          desc: 'Crisp warm paper canvas',
                          icon: Sun,
                        },
                        {
                          id: 'system',
                          label: 'System',
                          desc: 'Matches your OS preference',
                          icon: Monitor,
                        },
                      ] as const
                    ).map((opt) => {
                      const Icon = opt.icon
                      const active = theme === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleThemeSelect(opt.id)}
                          className={cn(
                            'flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-colors',
                            active
                              ? 'border-accent bg-accent/10'
                              : 'border-border bg-secondary/40 hover:border-border-strong',
                          )}
                        >
                          <div className="flex w-full items-center justify-between">
                            <Icon
                              className={cn(
                                'h-4 w-4',
                                active
                                  ? 'text-accent-ink'
                                  : 'text-foreground-secondary',
                              )}
                            />
                            {active && (
                              <span className="h-2 w-2 rounded-full bg-accent" />
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              {opt.label}
                            </p>
                            <p className="text-xs text-muted">{opt.desc}</p>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <Separator />

                <div className="space-y-2.5">
                  <Label>Accent color</Label>
                  <div className="flex flex-wrap gap-2.5">
                    {ACCENT_SWATCHES.map((swatch) => {
                      const active = accentColor === swatch.id
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          onClick={() => handleAccentSelect(swatch.id)}
                          className={cn(
                            'inline-flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors',
                            active
                              ? 'border-foreground bg-elevated text-foreground'
                              : 'border-border bg-secondary/40 text-foreground-secondary hover:border-border-strong hover:text-foreground',
                          )}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/20"
                            style={{ backgroundColor: swatch.hex }}
                          />
                          {swatch.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* NOTIFICATIONS */}
          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle>Notifications</CardTitle>
                <CardDescription>
                  Control which application events appear in your notification
                  centre.
                </CardDescription>
              </CardHeader>
              <CardContent className="divide-y divide-border">
                {(
                  [
                    {
                      key: 'task_reminders',
                      title: 'Task reminders',
                      desc: 'Alert when scheduled tasks are due today or overdue.',
                    },
                    {
                      key: 'focus_completion',
                      title: 'Focus session completion',
                      desc: 'Record an alert when a focus timer finishes.',
                    },
                    {
                      key: 'daily_reminders',
                      title: 'Daily reminders',
                      desc: 'Surface a gentle reminder to review your daily plan.',
                    },
                    {
                      key: 'weekly_summary',
                      title: 'Weekly productivity summary',
                      desc: 'Generate a weekly recap once focus sessions are logged.',
                    },
                  ] as const
                ).map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium text-foreground">
                        {item.title}
                      </p>
                      <p className="text-xs text-foreground-secondary">
                        {item.desc}
                      </p>
                    </div>
                    <Switch
                      checked={settings.notification_preferences[item.key]}
                      onCheckedChange={(v) =>
                        handleNotificationToggle(item.key, v)
                      }
                      aria-label={item.title}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* FOCUS SETTINGS */}
          <TabsContent value="focus">
            <Card>
              <CardHeader>
                <CardTitle>Focus timer settings</CardTitle>
                <CardDescription>
                  Customize session intervals, break flow, and audio alerts.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <form
                  onSubmit={handleSaveFocusDurations}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="set-focus">
                        Default focus duration (minutes)
                      </Label>
                      <Input
                        id="set-focus"
                        type="number"
                        min={5}
                        max={180}
                        value={focusDur}
                        onChange={(e) => setFocusDur(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="set-short">
                        Short break duration (minutes)
                      </Label>
                      <Input
                        id="set-short"
                        type="number"
                        min={1}
                        max={60}
                        value={shortBreakDur}
                        onChange={(e) => setShortBreakDur(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="set-long">
                        Long break duration (minutes)
                      </Label>
                      <Input
                        id="set-long"
                        type="number"
                        min={5}
                        max={90}
                        value={longBreakDur}
                        onChange={(e) => setLongBreakDur(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="set-goal">
                        Daily focus goal (minutes)
                      </Label>
                      <Input
                        id="set-goal"
                        type="number"
                        min={15}
                        max={960}
                        value={dailyGoal}
                        onChange={(e) => setDailyGoal(e.target.value)}
                      />
                    </div>
                  </div>
                  <Button type="submit" size="sm">
                    Save durations
                  </Button>
                </form>

                <Separator />

                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        Auto-start breaks
                      </p>
                      <p className="text-xs text-foreground-secondary">
                        Automatically begin your break countdown right after a
                        focus session completes.
                      </p>
                    </div>
                    <Switch
                      checked={settings.auto_start_breaks}
                      onCheckedChange={(v) =>
                        void patchSettings(
                          { auto_start_breaks: v },
                          'Auto-start preference updated',
                        )
                      }
                      aria-label="Auto-start breaks"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        Completion sound chime
                      </p>
                      <p className="text-xs text-foreground-secondary">
                        Play a soft harmonic chime when a focus or break block
                        finishes.
                      </p>
                    </div>
                    <Switch
                      checked={settings.sound_enabled}
                      onCheckedChange={(v) =>
                        void patchSettings(
                          { sound_enabled: v },
                          'Sound preference updated',
                        )
                      }
                      aria-label="Completion sound chime"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* PRIVACY */}
          <TabsContent value="privacy">
            <Card>
              <CardHeader>
                <CardTitle>Privacy &amp; data</CardTitle>
                <CardDescription>
                  Manage visibility preferences and export your workspace data.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-1.5 max-w-sm">
                  <Label>Profile visibility</Label>
                  <Select
                    value={settings.profile_visibility}
                    onValueChange={(v) =>
                      void patchSettings({
                        profile_visibility: v as ProfileVisibility,
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="private">
                        Private (only visible to you)
                      </SelectItem>
                      <SelectItem value="public">
                        Public (reserved for future shared profiles)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Personal progress tracking
                    </p>
                    <p className="text-xs text-foreground-secondary">
                      Allow LOCKIN to aggregate your focus sessions into weekly
                      and subject charts.
                    </p>
                  </div>
                  <Switch
                    checked={settings.analytics_enabled}
                    onCheckedChange={(v) =>
                      void patchSettings({ analytics_enabled: v })
                    }
                    aria-label="Personal progress tracking"
                  />
                </div>

                <Separator />

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Export account data
                    </p>
                    <p className="text-xs text-foreground-secondary">
                      Download a JSON archive of your profile, tasks, focus
                      sessions, settings, and notifications.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={exporting}
                    onClick={() => void handleExportData()}
                  >
                    <Download className="h-4 w-4" />
                    {exporting ? 'Exporting...' : 'Export JSON'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ACCOUNT */}
          <TabsContent value="account">
            <Card>
              <CardHeader>
                <CardTitle>Account security</CardTitle>
                <CardDescription>
                  Manage authentication credentials, session sign-out, or
                  permanent account removal.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-col gap-3 rounded-xl border border-border bg-secondary/40 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Password
                    </p>
                    <p className="text-xs text-foreground-secondary">
                      {user?.provider === 'google'
                        ? 'Your account signs in with Google.'
                        : isDemoMode
                          ? 'Disabled in local Demo Mode.'
                          : 'Update your account password anytime.'}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={user?.provider === 'google'}
                    onClick={() => setChangePwOpen(true)}
                  >
                    <KeyRound className="h-4 w-4" />
                    Change password
                  </Button>
                </div>

                <div className="flex flex-col gap-3 rounded-xl border border-border bg-secondary/40 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Sign out
                    </p>
                    <p className="text-xs text-foreground-secondary">
                      End your current session on this browser.
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleSignOut}>
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </Button>
                </div>

                <div className="flex flex-col gap-3 rounded-xl border border-danger/30 bg-danger/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium text-danger">
                      {isDemoMode ? 'Clear demo data' : 'Delete account'}
                    </p>
                    <p className="text-xs text-foreground-secondary">
                      {isDemoMode
                        ? 'Erase all locally stored demo data and exit Demo Mode.'
                        : 'Permanently delete your account and all associated records.'}
                    </p>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeleteOpen(true)}
                  >
                    <UserX className="h-4 w-4" />
                    {isDemoMode ? 'Clear demo' : 'Delete account'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <ChangePasswordModal open={changePwOpen} onOpenChange={setChangePwOpen} />
      <DeleteAccountModal open={deleteOpen} onOpenChange={setDeleteOpen} />
    </AppLayout>
  )
}
