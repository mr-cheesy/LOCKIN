import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/contexts/AuthContext'

const passwordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[A-Za-z]/, 'Include at least one letter.')
      .regex(/[0-9]/, 'Include at least one number.'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })

type PasswordValues = z.infer<typeof passwordSchema>

export function ChangePasswordModal({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { updatePassword, isDemoMode } = useAuth()
  const [show, setShow] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
  })

  const onSubmit = async (values: PasswordValues) => {
    setServerError(null)
    try {
      await updatePassword(values.password)
      toast.success('Password updated successfully')
      reset()
      onOpenChange(false)
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Unable to update password.',
      )
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          reset()
          setServerError(null)
        }
        onOpenChange(next)
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Change password</DialogTitle>
          <DialogDescription>
            Choose a strong new password for your account.
          </DialogDescription>
        </DialogHeader>

        {isDemoMode ? (
          <div className="rounded-xl border border-warning/30 bg-warning/10 p-3.5 text-xs text-foreground-secondary">
            Password changes are unavailable in local Demo Mode. Connect
            a connected PostgreSQL backend to manage account passwords.
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {serverError && (
              <div className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="change-pw-new">New password</Label>
              <div className="relative">
                <Input
                  id="change-pw-new"
                  type={show ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 8 characters with a number"
                  className="pr-10"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-foreground-secondary hover:text-foreground"
                  aria-label={show ? 'Hide password' : 'Show password'}
                >
                  {show ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-danger">{errors.password.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="change-pw-confirm">Confirm new password</Label>
              <Input
                id="change-pw-confirm"
                type={show ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Re-enter new password"
                {...register('confirmPassword')}
              />
              {errors.confirmPassword && (
                <p className="text-xs text-danger">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Update password
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

export function DeleteAccountModal({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { deleteAccount, isDemoMode } = useAuth()
  const navigate = useNavigate()
  const [confirmText, setConfirmText] = useState('')
  const [deleting, setDeleting] = useState(false)

  const handleConfirmDelete = async () => {
    if (confirmText.trim().toUpperCase() !== 'DELETE') return
    setDeleting(true)
    try {
      await deleteAccount()
      toast.success(
        isDemoMode
          ? 'Local demo workspace cleared'
          : 'Your account has been permanently deleted',
      )
      onOpenChange(false)
      navigate('/', { replace: true })
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Could not delete account.',
      )
    } finally {
      setDeleting(false)
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setConfirmText('')
        onOpenChange(next)
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isDemoMode ? 'Clear demo workspace?' : 'Delete your account?'}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isDemoMode
              ? 'This will remove all locally saved demo tasks, focus sessions, and preferences from your browser and sign you out of Demo Mode.'
              : 'This action is permanent and cannot be undone. All of your tasks, focus sessions, settings, notifications, and profile information will be permanently removed.'}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-2 py-1">
          <Label htmlFor="delete-confirm-input">
            Type <span className="font-mono font-semibold text-foreground">DELETE</span> to
            confirm
          </Label>
          <Input
            id="delete-confirm-input"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="DELETE"
            autoComplete="off"
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
          <Button
            variant="destructiveSolid"
            disabled={
              confirmText.trim().toUpperCase() !== 'DELETE' || deleting
            }
            onClick={() => void handleConfirmDelete()}
          >
            {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isDemoMode ? 'Clear & Exit Demo' : 'Permanently delete'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
