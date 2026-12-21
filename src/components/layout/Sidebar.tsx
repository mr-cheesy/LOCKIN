import { Link, NavLink } from 'react-router-dom'
import {
  BarChart3,
  CheckSquare,
  HelpCircle,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Timer,
  Trophy,
  User,
} from 'lucide-react'
import { BrandLogo } from '@/components/common/BrandLogo'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { useFocusTimer } from '@/contexts/FocusTimerContext'
import { formatSecondsToClock } from '@/utils/formatters'
import { cn } from '@/lib/utils'

export const PRIMARY_NAV = [
  { to: '/app', label: 'Home', icon: Home, end: true },
  { to: '/app/tasks', label: 'Tasks', icon: CheckSquare, end: false },
  { to: '/app/focus', label: 'Focus', icon: Timer, end: false },
  { to: '/app/rankings', label: 'Rankings', icon: Trophy, end: false },
  { to: '/app/progress', label: 'Progress', icon: BarChart3, end: false },
] as const

export const SECONDARY_NAV = [
  { to: '/app/profile', label: 'Profile', icon: User },
  { to: '/app/settings', label: 'Settings', icon: Settings },
  { to: '/help', label: 'Help & Support', icon: HelpCircle },
] as const

interface SidebarProps {
  collapsed: boolean
  onToggleCollapse: () => void
}

export function Sidebar({ collapsed, onToggleCollapse }: SidebarProps) {
  const { status, remainingSeconds, sessionType } = useFocusTimer()

  const renderNavItem = (item: {
    to: string
    label: string
    icon: React.ComponentType<{ className?: string }>
    end?: boolean
  }) => {
    const Icon = item.icon
    const link = (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        className={({ isActive }) =>
          cn(
            'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
            collapsed && 'justify-center px-2',
            isActive
              ? 'bg-accent/12 text-accent-ink'
              : 'text-foreground-secondary hover:bg-elevated hover:text-foreground',
          )
        }
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <span
                className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-accent"
                aria-hidden="true"
              />
            )}
            <Icon className="h-[18px] w-[18px] shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </>
        )}
      </NavLink>
    )

    if (!collapsed) return link

    return (
      <Tooltip key={item.to} delayDuration={150}>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent side="right">{item.label}</TooltipContent>
      </Tooltip>
    )
  }

  return (
    <TooltipProvider>
      <aside
        aria-label="Workspace navigation"
        className={cn(
          'hidden lg:flex flex-col border-r border-border bg-secondary shrink-0 transition-[width] duration-200 ease-out h-screen sticky top-0',
          collapsed ? 'w-[72px]' : 'w-[244px]',
        )}
      >
        {/* Top Brand + Collapse toggle */}
        <div
          className={cn(
            'flex h-16 items-center border-b border-border px-4',
            collapsed ? 'justify-center px-2' : 'justify-between',
          )}
        >
          <Link
            to="/app"
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 rounded-lg"
            aria-label="LOCKIN Home"
          >
            <BrandLogo compact={collapsed} size="sm" />
          </Link>
          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="rounded-lg p-1.5 text-foreground-secondary hover:bg-elevated hover:text-foreground transition-colors"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Main navigation */}
        <div className="flex flex-1 flex-col justify-between overflow-y-auto px-3 py-4">
          <div className="space-y-1">
            {PRIMARY_NAV.map((item) => renderNavItem(item))}

            {status !== 'idle' && (
              <Link
                to="/app/focus"
                className={cn(
                  'mt-4 flex items-center gap-2.5 rounded-xl border border-accent/30 bg-accent/10 px-3 py-2 text-xs transition-colors hover:bg-accent/15',
                  collapsed && 'justify-center px-2',
                )}
                title="Active focus timer"
              >
                <span
                  className={cn(
                    'h-2 w-2 shrink-0 rounded-full bg-accent',
                    status === 'running' && 'animate-pulse',
                  )}
                />
                {!collapsed && (
                  <div className="flex flex-1 items-center justify-between min-w-0">
                    <span className="truncate font-medium text-accent-ink">
                      {sessionType === 'focus' ? 'Focusing' : 'On break'}
                    </span>
                    <span className="font-mono font-semibold text-foreground tabular-nums">
                      {formatSecondsToClock(remainingSeconds)}
                    </span>
                  </div>
                )}
              </Link>
            )}
          </div>

          {/* Bottom navigation */}
          <div className="space-y-1 border-t border-border pt-4">
            {SECONDARY_NAV.map((item) => renderNavItem(item))}

            {collapsed && (
              <Tooltip delayDuration={150}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={onToggleCollapse}
                    className="mt-2 flex w-full items-center justify-center rounded-xl p-2.5 text-foreground-secondary hover:bg-elevated hover:text-foreground transition-colors"
                    aria-label="Expand sidebar"
                  >
                    <PanelLeftOpen className="h-4 w-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right">Expand sidebar</TooltipContent>
              </Tooltip>
            )}
          </div>
        </div>
      </aside>
    </TooltipProvider>
  )
}
