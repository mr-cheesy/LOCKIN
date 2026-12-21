import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { format, parseISO } from 'date-fns'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useAuth } from '@/contexts/AuthContext'
import {
  SUBJECT_PRESETS,
  type CreateTaskInput,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from '@/types/database'

const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Task title is required.')
    .max(200, 'Title must be 200 characters or fewer.'),
  description: z.string().max(2000, 'Description is too long.').optional(),
  subject: z
    .string()
    .trim()
    .min(1, 'Choose or enter a subject.')
    .max(60, 'Subject must be 60 characters or fewer.'),
  priority: z.enum(['low', 'medium', 'high']),
  status: z.enum(['pending', 'in_progress', 'completed']),
  dueDate: z.string().optional(),
  dueTime: z.string().optional(),
  estimatedDuration: z.string().optional(),
})

type TaskFormValues = z.infer<typeof taskFormSchema>

interface TaskFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialTask?: Task | null
  defaultDueDateToday?: boolean
  onSubmitTask: (payload: CreateTaskInput) => Promise<void>
}

export function TaskFormModal({
  open,
  onOpenChange,
  initialTask,
  defaultDueDateToday = true,
  onSubmitTask,
}: TaskFormModalProps) {
  const { settings } = useAuth()
  const isEditing = Boolean(initialTask)

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: '',
      description: '',
      subject: 'General',
      priority: settings?.default_task_priority || 'medium',
      status: 'pending',
      dueDate: defaultDueDateToday ? format(new Date(), 'yyyy-MM-dd') : '',
      dueTime: '',
      estimatedDuration: '50',
    },
  })

  useEffect(() => {
    if (!open) return

    if (initialTask) {
      let dueDateStr = ''
      let dueTimeStr = ''
      if (initialTask.due_date) {
        const parsed = parseISO(initialTask.due_date)
        if (!Number.isNaN(parsed.getTime())) {
          dueDateStr = format(parsed, 'yyyy-MM-dd')
          if (parsed.getHours() !== 23 || parsed.getMinutes() !== 59) {
            dueTimeStr = format(parsed, 'HH:mm')
          }
        }
      }

      reset({
        title: initialTask.title,
        description: initialTask.description || '',
        subject: initialTask.subject || 'General',
        priority: initialTask.priority,
        status: initialTask.status,
        dueDate: dueDateStr,
        dueTime: dueTimeStr,
        estimatedDuration: initialTask.estimated_duration
          ? String(initialTask.estimated_duration)
          : '',
      })
    } else {
      reset({
        title: '',
        description: '',
        subject: 'General',
        priority: settings?.default_task_priority || 'medium',
        status: 'pending',
        dueDate: defaultDueDateToday ? format(new Date(), 'yyyy-MM-dd') : '',
        dueTime: '',
        estimatedDuration: String(settings?.focus_duration || 50),
      })
    }
  }, [defaultDueDateToday, initialTask, open, reset, settings])

  const selectedSubject = watch('subject')

  const onFormSubmit = async (values: TaskFormValues) => {
    let isoDueDate: string | null = null
    if (values.dueDate) {
      const timePart = values.dueTime ? values.dueTime : '23:59'
      const combined = new Date(`${values.dueDate}T${timePart}:00`)
      if (!Number.isNaN(combined.getTime())) {
        isoDueDate = combined.toISOString()
      }
    }

    const parsedDuration = values.estimatedDuration
      ? Number.parseInt(values.estimatedDuration, 10)
      : null
    const validDuration =
      parsedDuration && Number.isFinite(parsedDuration) && parsedDuration > 0
        ? Math.min(1440, parsedDuration)
        : null

    await onSubmitTask({
      title: values.title.trim(),
      description: values.description?.trim() || '',
      subject: values.subject.trim() || 'General',
      priority: values.priority as TaskPriority,
      status: values.status as TaskStatus,
      due_date: isoDueDate,
      estimated_duration: validDuration,
    })

    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit task' : 'Add new task'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update details for this study task.'
              : 'Keep it clear and actionable so you can start right away.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="task-title">Title</Label>
            <Input
              id="task-title"
              autoFocus
              placeholder="e.g., Complete Calculus chapter 5 exercises"
              {...register('title')}
            />
            {errors.title && (
              <p className="text-xs text-danger">{errors.title.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-desc">Description (optional)</Label>
            <Textarea
              id="task-desc"
              rows={3}
              placeholder="Key notes, page numbers, or submission checklist..."
              {...register('description')}
            />
            {errors.description && (
              <p className="text-xs text-danger">{errors.description.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-subject">Subject / Category</Label>
            <Input
              id="task-subject"
              placeholder="e.g., Mathematics"
              {...register('subject')}
            />
            <div className="flex flex-wrap gap-1.5">
              {SUBJECT_PRESETS.slice(0, 7).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setValue('subject', preset, { shouldValidate: true })}
                  className={`rounded-lg border px-2 py-0.5 text-[11px] transition-colors ${
                    selectedSubject === preset
                      ? 'border-accent/40 bg-accent/12 text-accent-ink font-medium'
                      : 'border-border bg-secondary text-foreground-secondary hover:text-foreground'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            {errors.subject && (
              <p className="text-xs text-danger">{errors.subject.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Controller
                control={control}
                name="priority"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Priority" />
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

            <div className="space-y-1.5">
              <Label>Status</Label>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="in_progress">In progress</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="task-due-date">Due date</Label>
              <Input
                id="task-due-date"
                type="date"
                {...register('dueDate')}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="task-due-time">Due time (optional)</Label>
              <Input
                id="task-due-time"
                type="time"
                {...register('dueTime')}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="task-duration">Est. minutes</Label>
              <Input
                id="task-duration"
                type="number"
                min={5}
                max={1440}
                placeholder="50"
                {...register('estimatedDuration')}
              />
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? 'Save changes' : 'Create task'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
