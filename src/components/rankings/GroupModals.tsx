import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { CreateGroupInput } from '@/types/database'

const createGroupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Group name must be at least 2 characters.')
    .max(60, 'Group name must be 60 characters or fewer.'),
  description: z
    .string()
    .max(240, 'Description must be 240 characters or fewer.')
    .optional(),
})

type CreateGroupValues = z.infer<typeof createGroupSchema>

const joinGroupSchema = z.object({
  inviteCode: z
    .string()
    .trim()
    .min(4, 'Enter a valid group invite code (e.g., LOCK-CS26).')
    .max(16, 'Invite code is too long.'),
})

type JoinGroupValues = z.infer<typeof joinGroupSchema>

export function CreateGroupModal({
  open,
  onOpenChange,
  onCreateGroup,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreateGroup: (input: CreateGroupInput) => Promise<void>
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateGroupValues>({
    resolver: zodResolver(createGroupSchema),
    defaultValues: { name: '', description: '' },
  })

  useEffect(() => {
    if (!open) reset({ name: '', description: '' })
  }, [open, reset])

  const submit = async (values: CreateGroupValues) => {
    await onCreateGroup({
      name: values.name,
      description: values.description || '',
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create a study group</DialogTitle>
          <DialogDescription>
            Compare daily focus times with friends and track who takes the lead
            each day.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(submit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="group-name">Group name</Label>
            <Input
              id="group-name"
              autoFocus
              placeholder="e.g., Physics Midterm Pod"
              {...register('name')}
            />
            {errors.name && (
              <p className="text-xs text-danger">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="group-desc">Description (optional)</Label>
            <Textarea
              id="group-desc"
              rows={3}
              placeholder="What is your group focusing on together?"
              {...register('description')}
            />
            {errors.description && (
              <p className="text-xs text-danger">{errors.description.message}</p>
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
              Create group
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function JoinGroupModal({
  open,
  onOpenChange,
  isDemoMode,
  onJoinGroup,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  isDemoMode: boolean
  onJoinGroup: (inviteCode: string) => Promise<void>
}) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<JoinGroupValues>({
    resolver: zodResolver(joinGroupSchema),
    defaultValues: { inviteCode: '' },
  })

  useEffect(() => {
    if (!open) reset({ inviteCode: '' })
  }, [open, reset])

  const submit = async (values: JoinGroupValues) => {
    try {
      await onJoinGroup(values.inviteCode)
      onOpenChange(false)
    } catch (err) {
      setError('inviteCode', {
        message:
          err instanceof Error ? err.message : 'Could not join that group.',
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Join a study group</DialogTitle>
          <DialogDescription>
            Enter the invite code shared by a friend to compare daily focus
            times.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(submit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="join-code">Invite code</Label>
            <Input
              id="join-code"
              autoFocus
              placeholder="LOCK-XXXX"
              className="font-mono uppercase tracking-wider"
              {...register('inviteCode')}
            />
            {errors.inviteCode && (
              <p className="text-xs text-danger">{errors.inviteCode.message}</p>
            )}
            {isDemoMode && (
              <p className="text-xs text-muted">
                Demo Mode tip: Try invite code{' '}
                <code className="font-mono text-foreground">LOCK-DEMO</code> to
                join the sample Library Quiet Club.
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
              Join group
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
