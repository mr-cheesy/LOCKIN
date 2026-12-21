import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { format, parseISO } from 'date-fns'
import {
  Camera,
  KeyRound,
  Loader2,
  LogOut,
  Save,
  Trash2,
  UserX,
} from 'lucide-react'
import { toast } from 'sonner'
import { AppLayout } from '@/components/layout/AppLayout'
import {
  ChangePasswordModal,
  DeleteAccountModal,
} from '@/components/profile/AccountActionsModals'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/contexts/AuthContext'
import type { TaskPriority } from '@/types/database'
import { getInitials } from '@/utils/formatters'

const profileSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(1, 'Full name is required.')
    .max(80, 'Name must be 80 characters or fewer.'),
  username: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || (v.length >= 3 && v.length <= 30 && /^[a-z0-9_.-]+$/i.test(v)),
      'Username must be 3–30 characters using letters, numbers, dots, underscores, or hyphens.',
    ),
  bio: z.string().max(300, 'Bio must be 300 characters or fewer.'),
})

type ProfileFormValues = z.infer<typeof profileSchema>

const productivityPrefsSchema = z.object({
  daily_focus_goal: z.coerce
    .number()
    .int()
    .min(15, 'Minimum 15 minutes')
    .max(960, 'Maximum 960 minutes'),
  focus_duration: z.coerce
    .number()
    .int()
    .min(5, 'Minimum 5 minutes')
    .max(180, 'Maximum 180 minutes'),
  short_break_duration: z.coerce
    .number()
    .int()
    .min(1, 'Minimum 1 minute')
    .max(60, 'Maximum 60 minutes'),
  default_task_priority: z.enum(['low', 'medium', 'high']),
})

type ProductivityPrefsInput = z.input<typeof productivityPrefsSchema>
type ProductivityPrefsOutput = z.output<typeof productivityPrefsSchema>

export default function ProfilePage() {
  const {
    user,
    profile,
    settings,
    isDemoMode,
    updateProfile,
    uploadAvatar,
    updateSettings,
    signOut,
  } = useAuth()
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [avatarBusy, setAvatarBusy] = useState(false)
  const [changePwOpen, setChangePwOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: profile?.full_name || '',
      username: profile?.username || '',
      bio: profile?.bio || '',
    },
  })

  const prefsForm = useForm<ProductivityPrefsInput, unknown, ProductivityPrefsOutput>({
    resolver: zodResolver(productivityPrefsSchema),
    defaultValues: {
      daily_focus_goal: settings?.daily_focus_goal ?? 180,
      focus_duration: settings?.focus_duration ?? 50,
      short_break_duration: settings?.short_break_duration ?? 10,
      default_task_priority: settings?.default_task_priority ?? 'medium',
    },
  })

  useEffect(() => {
    if (profile) {
      profileForm.reset({
        full_name: profile.full_name || '',
        username: profile.username || '',
        bio: profile.bio || '',
      })
    }
  }, [profile, profileForm])

  useEffect(() => {
    if (settings) {
      prefsForm.reset({
        daily_focus_goal: settings.daily_focus_goal,
        focus_duration: settings.focus_duration,
        short_break_duration: settings.short_break_duration,
        default_task_priority: settings.default_task_priority,
      })
    }
  }, [prefsForm, settings])

  const handleProfileSave = async (values: ProfileFormValues) => {
    try {
      await updateProfile({
        full_name: values.full_name,
        username: values.username ? values.username.toLowerCase() : null,
        bio: values.bio,
      })
      toast.success('Profile updated')
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Could not update profile.',
      )
    }
  }

  const handlePrefsSave = async (values: ProductivityPrefsOutput) => {
    try {
      await updateSettings({
        daily_focus_goal: values.daily_focus_goal,
        focus_duration: values.focus_duration,
        short_break_duration: values.short_break_duration,
        default_task_priority: values.default_task_priority as TaskPriority,
      })
      toast.success('Productivity preferences saved')
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Could not save preferences.',
      )
    }
  }

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarBusy(true)
    try {
      await uploadAvatar(file)
      toast.success('Profile photo updated')
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Could not upload avatar.',
      )
    } finally {
      setAvatarBusy(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleRemoveAvatar = async () => {
    setAvatarBusy(true)
    try {
      await updateProfile({ avatar_url: null })
      toast.success('Profile photo removed')
    } catch {
      toast.error('Could not remove photo')
    } finally {
      setAvatarBusy(false)
    }
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  const createdLabel = user?.createdAt
    ? format(parseISO(user.createdAt), 'MMMM d, yyyy')
    : '—'

  return (
    <AppLayout title="Profile">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Identity & Avatar */}
        <Card>
          <CardHeader>
            <CardTitle>Personal information</CardTitle>
            <CardDescription>
              Manage how your profile appears across your LOCKIN workspace.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <Avatar className="h-16 w-16 border-border-strong">
                {profile?.avatar_url && (
                  <AvatarImage
                    src={profile.avatar_url}
                    alt={profile.full_name || 'Profile avatar'}
                  />
                )}
                <AvatarFallback className="text-base">
                  {getInitials(profile?.full_name, user?.email)}
                </AvatarFallback>
              </Avatar>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={avatarBusy}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {avatarBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Camera className="h-3.5 w-3.5" />
                    )}
                    {profile?.avatar_url ? 'Change photo' : 'Upload photo'}
                  </Button>
                  {profile?.avatar_url && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={avatarBusy}
                      onClick={() => void handleRemoveAvatar()}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted">
                  PNG, JPG, WebP, or GIF up to 2 MB.
                </p>
              </div>
            </div>

            <Separator />

            <form
              onSubmit={profileForm.handleSubmit(handleProfileSave)}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prof-fullname">Full name</Label>
                  <Input
                    id="prof-fullname"
                    placeholder="Your full name"
                    {...profileForm.register('full_name')}
                  />
                  {profileForm.formState.errors.full_name && (
                    <p className="text-xs text-danger">
                      {profileForm.formState.errors.full_name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="prof-username">Username</Label>
                  <Input
                    id="prof-username"
                    placeholder="e.g., alex.study"
                    {...profileForm.register('username')}
                  />
                  {profileForm.formState.errors.username && (
                    <p className="text-xs text-danger">
                      {profileForm.formState.errors.username.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prof-bio">Bio</Label>
                <Textarea
                  id="prof-bio"
                  rows={3}
                  placeholder="What are you studying or working toward this term?"
                  {...profileForm.register('bio')}
                />
                {profileForm.formState.errors.bio && (
                  <p className="text-xs text-danger">
                    {profileForm.formState.errors.bio.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={profileForm.formState.isSubmitting}
              >
                {profileForm.formState.isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save profile
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Personal Productivity Preferences */}
        <Card>
          <CardHeader>
            <CardTitle>Personal productivity preferences</CardTitle>
            <CardDescription>
              Default goals and intervals synced across Home, Tasks, and Focus.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={prefsForm.handleSubmit(handlePrefsSave)}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="pref-goal">Daily focus goal (minutes)</Label>
                  <Input
                    id="pref-goal"
                    type="number"
                    min={15}
                    max={960}
                    {...prefsForm.register('daily_focus_goal')}
                  />
                  {prefsForm.formState.errors.daily_focus_goal && (
                    <p className="text-xs text-danger">
                      {prefsForm.formState.errors.daily_focus_goal.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pref-focus">
                    Preferred focus duration (minutes)
                  </Label>
                  <Input
                    id="pref-focus"
                    type="number"
                    min={5}
                    max={180}
                    {...prefsForm.register('focus_duration')}
                  />
                  {prefsForm.formState.errors.focus_duration && (
                    <p className="text-xs text-danger">
                      {prefsForm.formState.errors.focus_duration.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pref-break">
                    Preferred break duration (minutes)
                  </Label>
                  <Input
                    id="pref-break"
                    type="number"
                    min={1}
                    max={60}
                    {...prefsForm.register('short_break_duration')}
                  />
                  {prefsForm.formState.errors.short_break_duration && (
                    <p className="text-xs text-danger">
                      {prefsForm.formState.errors.short_break_duration.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label>Default task priority</Label>
                  <Controller
                    control={prefsForm.control}
                    name="default_task_priority"
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="secondary"
                disabled={prefsForm.formState.isSubmitting}
              >
                {prefsForm.formState.isSubmitting && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Save preferences
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Account Information & Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Account details &amp; actions</CardTitle>
            <CardDescription>
              Authentication metadata and security controls for your account.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
              <div className="rounded-xl border border-border bg-secondary/50 p-3.5">
                <dt className="text-xs text-muted">Account email</dt>
                <dd className="mt-1 font-medium text-foreground break-all">
                  {user?.email || '—'}
                </dd>
              </div>
              <div className="rounded-xl border border-border bg-secondary/50 p-3.5">
                <dt className="text-xs text-muted">Authentication provider</dt>
                <dd className="mt-1 font-medium text-foreground capitalize">
                  {user?.provider === 'demo'
                    ? 'Local Demo Mode'
                    : user?.provider === 'google'
                      ? 'Google OAuth'
                      : 'Email & Password'}
                </dd>
              </div>
              <div className="rounded-xl border border-border bg-secondary/50 p-3.5">
                <dt className="text-xs text-muted">Account status</dt>
                <dd className="mt-1">
                  <Badge variant={isDemoMode ? 'warning' : 'accent'}>
                    {isDemoMode
                      ? 'Demo (Local Browser Only)'
                      : user?.emailConfirmed
                        ? 'Active · Email verified'
                        : 'Active · Verification pending'}
                  </Badge>
                </dd>
              </div>
              <div className="rounded-xl border border-border bg-secondary/50 p-3.5">
                <dt className="text-xs text-muted">Member since</dt>
                <dd className="mt-1 font-mono text-sm text-foreground">
                  {createdLabel}
                </dd>
              </div>
            </dl>

            <Separator />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                {user?.provider === 'email' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setChangePwOpen(true)}
                  >
                    <KeyRound className="h-4 w-4" />
                    Change password
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={handleSignOut}>
                  <LogOut className="h-4 w-4" />
                  Sign out
                </Button>
              </div>

              <Button
                variant="destructive"
                size="sm"
                onClick={() => setDeleteOpen(true)}
              >
                <UserX className="h-4 w-4" />
                {isDemoMode ? 'Clear demo account' : 'Delete account'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <ChangePasswordModal open={changePwOpen} onOpenChange={setChangePwOpen} />
      <DeleteAccountModal open={deleteOpen} onOpenChange={setDeleteOpen} />
    </AppLayout>
  )
}
