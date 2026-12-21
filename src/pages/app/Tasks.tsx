import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { endOfToday, isAfter, parseISO } from 'date-fns'
import {
  CheckSquare,
  Filter,
  Plus,
  Search,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { AppLayout } from '@/components/layout/AppLayout'
import { EmptyState } from '@/components/common/EmptyState'
import { TaskFormModal } from '@/components/tasks/TaskFormModal'
import { TaskItemRow } from '@/components/tasks/TaskItemRow'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/contexts/AuthContext'
import { useWorkspace } from '@/contexts/WorkspaceContext'
import { useFocusTimer } from '@/contexts/FocusTimerContext'
import type {
  CreateTaskInput,
  Task,
  TaskPriority,
  TaskStatus,
} from '@/types/database'

type TaskViewTab = 'today' | 'upcoming' | 'completed'

export default function TasksPage() {
  const { settings } = useAuth()
  const {
    tasks,
    loading,
    createTask,
    updateTask,
    toggleTaskCompleted,
    deleteTask,
  } = useWorkspace()
  const { setSelectedTaskId } = useFocusTimer()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [view, setView] = useState<TaskViewTab>('today')
  const [search, setSearch] = useState<string>(() => searchParams.get('q') || '')
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all')
  const [subjectFilter, setSubjectFilter] = useState<string>('all')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null)

  const timeFormat = settings?.time_format || '12h'

  const subjects = useMemo(() => {
    const unique = new Set<string>()
    for (const t of tasks) {
      if (t.subject) unique.add(t.subject)
    }
    return Array.from(unique).sort()
  }, [tasks])

  const partitioned = useMemo(() => {
    const endToday = endOfToday()
    const today: Task[] = []
    const upcoming: Task[] = []
    const completed: Task[] = []

    for (const task of tasks) {
      if (task.status === 'completed') {
        completed.push(task)
      } else if (task.due_date && isAfter(parseISO(task.due_date), endToday)) {
        upcoming.push(task)
      } else {
        today.push(task)
      }
    }

    const sortByPriorityAndDue = (a: Task, b: Task) => {
      const pWeight = { high: 0, medium: 1, low: 2 }
      if (pWeight[a.priority] !== pWeight[b.priority]) {
        return pWeight[a.priority] - pWeight[b.priority]
      }
      return (a.due_date || '9999').localeCompare(b.due_date || '9999')
    }

    today.sort(sortByPriorityAndDue)
    upcoming.sort((a, b) => (a.due_date || '').localeCompare(b.due_date || ''))
    completed.sort((a, b) =>
      (b.completed_at || b.updated_at).localeCompare(
        a.completed_at || a.updated_at,
      ),
    )

    return { today, upcoming, completed }
  }, [tasks])

  const visibleTasks = useMemo(() => {
    const base = partitioned[view]
    const q = search.trim().toLowerCase()

    return base.filter((task) => {
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) {
        return false
      }
      if (statusFilter !== 'all' && task.status !== statusFilter) {
        return false
      }
      if (subjectFilter !== 'all' && task.subject !== subjectFilter) {
        return false
      }
      if (q) {
        const matches =
          task.title.toLowerCase().includes(q) ||
          task.description.toLowerCase().includes(q) ||
          task.subject.toLowerCase().includes(q)
        if (!matches) return false
      }
      return true
    })
  }, [partitioned, priorityFilter, search, statusFilter, subjectFilter, view])

  const hasActiveFilters =
    Boolean(search.trim()) ||
    priorityFilter !== 'all' ||
    statusFilter !== 'all' ||
    subjectFilter !== 'all'

  const clearFilters = () => {
    setSearch('')
    setPriorityFilter('all')
    setStatusFilter('all')
    setSubjectFilter('all')
    if (searchParams.has('q')) {
      searchParams.delete('q')
      setSearchParams(searchParams, { replace: true })
    }
  }

  const handleSaveTask = async (payload: CreateTaskInput) => {
    try {
      if (editingTask) {
        await updateTask(editingTask.id, payload)
        toast.success('Task updated')
        setEditingTask(null)
      } else {
        await createTask(payload)
        toast.success('Task created')
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save task')
    }
  }

  const handleToggleComplete = async (task: Task) => {
    try {
      const updated = await toggleTaskCompleted(task)
      toast.success(
        updated.status === 'completed' ? 'Task completed' : 'Task reopened',
      )
    } catch {
      toast.error('Could not update task')
    }
  }

  const handleChangeStatus = async (task: Task, status: TaskStatus) => {
    try {
      await updateTask(task.id, { status })
      toast.success(`Status updated to ${status.replace('_', ' ')}`)
    } catch {
      toast.error('Could not update status')
    }
  }

  const confirmDelete = async () => {
    if (!taskToDelete) return
    try {
      await deleteTask(taskToDelete.id)
      toast.success('Task deleted')
    } catch {
      toast.error('Could not delete task')
    } finally {
      setTaskToDelete(null)
    }
  }

  const handleFocusTask = (task: Task) => {
    setSelectedTaskId(task.id)
    navigate('/app/focus')
  }

  return (
    <AppLayout title="Tasks">
      <div className="space-y-6">
        {/* Top bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            value={view}
            onValueChange={(v) => setView(v as TaskViewTab)}
          >
            <TabsList>
              <TabsTrigger value="today">
                Today
                <span className="ml-1 font-mono text-[11px] text-muted">
                  {partitioned.today.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="upcoming">
                Upcoming
                <span className="ml-1 font-mono text-[11px] text-muted">
                  {partitioned.upcoming.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="completed">
                Completed
                <span className="ml-1 font-mono text-[11px] text-muted">
                  {partitioned.completed.length}
                </span>
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <Button
            onClick={() => {
              setEditingTask(null)
              setModalOpen(true)
            }}
          >
            <Plus className="h-4 w-4" />
            Add task
          </Button>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks by title, subject, or notes..."
              className="pl-9 h-9 bg-secondary/60"
              aria-label="Search tasks"
            />
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <Select
              value={priorityFilter}
              onValueChange={(v) =>
                setPriorityFilter(v as 'all' | TaskPriority)
              }
            >
              <SelectTrigger className="h-9 sm:w-[158px] text-xs">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Filter className="h-3.5 w-3.5 shrink-0 text-muted" />
                  <SelectValue placeholder="Priority" />
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All priorities</SelectItem>
                <SelectItem value="high">High priority</SelectItem>
                <SelectItem value="medium">Medium priority</SelectItem>
                <SelectItem value="low">Low priority</SelectItem>
              </SelectContent>
            </Select>

            {view !== 'completed' && (
              <Select
                value={statusFilter}
                onValueChange={(v) => setStatusFilter(v as 'all' | TaskStatus)}
              >
                <SelectTrigger className="h-9 sm:w-[144px] text-xs">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_progress">In progress</SelectItem>
                </SelectContent>
              </Select>
            )}

            <Select
              value={subjectFilter}
              onValueChange={setSubjectFilter}
            >
              <SelectTrigger className="h-9 col-span-2 sm:w-[160px] text-xs">
                <SelectValue placeholder="Subject" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All subjects</SelectItem>
                {subjects.map((sub) => (
                  <SelectItem key={sub} value={sub}>
                    {sub}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="h-9 px-2.5 text-xs col-span-2 sm:col-span-1"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </Button>
            )}
          </div>
        </div>

        {/* Task list */}
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : visibleTasks.length === 0 ? (
          <EmptyState
            icon={CheckSquare}
            title={
              hasActiveFilters
                ? 'No matching tasks'
                : view === 'today'
                  ? 'No tasks scheduled for today'
                  : view === 'upcoming'
                    ? 'No upcoming tasks'
                    : 'No completed tasks yet'
            }
            description={
              hasActiveFilters
                ? 'Try adjusting your search keywords or clearing active filters.'
                : view === 'completed'
                  ? 'Tasks you check off will appear here as a clean record of completed work.'
                  : 'Create a task with a subject and priority to keep your study plan focused.'
            }
            action={
              hasActiveFilters ? (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingTask(null)
                    setModalOpen(true)
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Create task
                </Button>
              )
            }
          />
        ) : (
          <div className="space-y-2.5">
            {visibleTasks.map((task) => (
              <TaskItemRow
                key={task.id}
                task={task}
                timeFormat={timeFormat}
                onToggleComplete={handleToggleComplete}
                onChangeStatus={handleChangeStatus}
                onStartFocus={handleFocusTask}
                onEdit={(t) => {
                  setEditingTask(t)
                  setModalOpen(true)
                }}
                onDelete={(t) => setTaskToDelete(t)}
              />
            ))}
          </div>
        )}
      </div>

      <TaskFormModal
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open)
          if (!open) setEditingTask(null)
        }}
        initialTask={editingTask}
        defaultDueDateToday={view === 'today'}
        onSubmitTask={handleSaveTask}
      />

      <AlertDialog
        open={Boolean(taskToDelete)}
        onOpenChange={(open) => {
          if (!open) setTaskToDelete(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete task?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{taskToDelete?.title}&rdquo; will be permanently deleted.
              Any past focus sessions linked to this task will remain in your
              progress history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  )
}
