import { useMemo, useState } from 'react'
import { format, parseISO } from 'date-fns'
import {
  ArrowUpRight,
  BarChart3,
  Bell,
  CalendarClock,
  Check,
  CheckCheck,
  Crown,
  Timer,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { AppLayout } from '@/components/layout/AppLayout'
import { EmptyState } from '@/components/common/EmptyState'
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/contexts/AuthContext'
import { useWorkspace } from '@/contexts/WorkspaceContext'
import type { NotificationType } from '@/types/database'
import { formatTimePreference } from '@/utils/formatters'
import { cn } from '@/lib/utils'

type FilterTab = 'all' | 'unread' | 'read'

function getIcon(type: NotificationType) {
  switch (type) {
    case 'focus_completed':
      return Timer
    case 'task_reminder':
      return CalendarClock
    case 'weekly_summary':
      return BarChart3
    case 'new_leader':
      return Crown
    case 'rank_overtake':
      return ArrowUpRight
    default:
      return Bell
  }
}

export default function NotificationsPage() {
  const { settings } = useAuth()
  const {
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    clearAllNotifications,
  } = useWorkspace()

  const [tab, setTab] = useState<FilterTab>('all')
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false)

  const timeFormat = settings?.time_format || '12h'

  const filtered = useMemo(() => {
    if (tab === 'unread') return notifications.filter((n) => !n.is_read)
    if (tab === 'read') return notifications.filter((n) => n.is_read)
    return notifications
  }, [notifications, tab])

  const handleMarkAllRead = async () => {
    await markAllNotificationsRead()
    toast.success('All notifications marked as read')
  }

  const handleClearAll = async () => {
    await clearAllNotifications()
    setClearConfirmOpen(false)
    toast.success('Notifications cleared')
  }

  return (
    <AppLayout title="Notifications">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs value={tab} onValueChange={(v) => setTab(v as FilterTab)}>
            <TabsList>
              <TabsTrigger value="all">
                All
                <span className="ml-1 font-mono text-[11px] text-muted">
                  {notifications.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="unread">
                Unread
                <span className="ml-1 font-mono text-[11px] text-muted">
                  {unreadNotificationCount}
                </span>
              </TabsTrigger>
              <TabsTrigger value="read">
                Read
                <span className="ml-1 font-mono text-[11px] text-muted">
                  {notifications.length - unreadNotificationCount}
                </span>
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={unreadNotificationCount === 0}
              onClick={() => void handleMarkAllRead()}
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={notifications.length === 0}
              onClick={() => setClearConfirmOpen(true)}
              className="text-foreground-secondary hover:text-danger"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear all
            </Button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={
              tab === 'unread'
                ? 'All caught up'
                : tab === 'read'
                  ? 'No read notifications'
                  : 'No notifications yet'
            }
            description={
              tab === 'unread'
                ? 'You have no unread notifications right now.'
                : 'Notifications appear here when focus sessions finish, tasks come due, or weekly summaries are ready.'
            }
          />
        ) : (
          <div className="space-y-2.5">
            {filtered.map((item) => {
              const Icon = getIcon(item.type)
              const createdDate = parseISO(item.created_at)
              return (
                <div
                  key={item.id}
                  className={cn(
                    'flex items-start justify-between gap-4 rounded-2xl border p-4 transition-colors',
                    item.is_read
                      ? 'border-border bg-card/70'
                      : 'border-accent/30 bg-card',
                  )}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={cn(
                        'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border',
                        item.is_read
                          ? 'border-border bg-secondary text-foreground-secondary'
                          : 'border-accent/30 bg-accent/12 text-accent-ink',
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-foreground">
                          {item.title}
                        </p>
                        {!item.is_read && (
                          <span
                            className="h-1.5 w-1.5 rounded-full bg-accent shrink-0"
                            aria-label="Unread"
                          />
                        )}
                      </div>
                      <p className="text-sm text-foreground-secondary leading-relaxed">
                        {item.message}
                      </p>
                      <p className="font-mono text-[11px] text-muted">
                        {format(createdDate, 'MMM d')} ·{' '}
                        {formatTimePreference(createdDate, timeFormat)}
                      </p>
                    </div>
                  </div>

                  {!item.is_read && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void markNotificationRead(item.id)}
                      className="shrink-0 text-xs"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Mark read
                    </Button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      <AlertDialog open={clearConfirmOpen} onOpenChange={setClearConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear all notifications?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes all read and unread entries from your notification
              centre.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleClearAll()}>
              Clear all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  )
}
