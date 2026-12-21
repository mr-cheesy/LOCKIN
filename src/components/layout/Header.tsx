import { Link, useNavigate } from 'react-router-dom'
import {
  Bell,
  HelpCircle,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  User,
} from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/contexts/AuthContext'
import { useTheme } from '@/contexts/ThemeContext'
import { useWorkspace } from '@/contexts/WorkspaceContext'
import { useFocusTimer } from '@/contexts/FocusTimerContext'
import { formatSecondsToClock, getInitials } from '@/utils/formatters'
import { cn } from '@/lib/utils'

interface HeaderProps {
  title: string
  onOpenMobileMenu: () => void
  onOpenSearch: () => void
}

export function Header({
  title,
  onOpenMobileMenu,
  onOpenSearch,
}: HeaderProps) {
  const { user, profile, signOut, updateSettings } = useAuth()
  const { resolvedTheme, setTheme } = useTheme()
  const { unreadNotificationCount } = useWorkspace()
  const { status, remainingSeconds } = useFocusTimer()
  const navigate = useNavigate()

  const handleToggleTheme = () => {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    if (user) {
      void updateSettings({ theme: next }).catch(() => {})
    }
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/85 backdrop-blur-md px-4 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <Button
          variant="ghost"
          size="iconSm"
          className="lg:hidden"
          onClick={onOpenMobileMenu}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <h1 className="truncate text-base sm:text-lg font-semibold tracking-tight text-foreground">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        {status !== 'idle' && (
          <Link
            to="/app/focus"
            className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-accent/30 bg-accent/10 px-2.5 py-1 font-mono text-xs font-medium text-accent-ink tabular-nums"
          >
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full bg-accent',
                status === 'running' && 'animate-pulse',
              )}
            />
            {formatSecondsToClock(remainingSeconds)}
          </Link>
        )}

        <Button
          variant="outline"
          size="sm"
          onClick={onOpenSearch}
          className="h-9 gap-2 px-2.5 sm:px-3 text-foreground-secondary hover:text-foreground"
          aria-label="Search workspace"
        >
          <Search className="h-4 w-4" />
          <span className="hidden sm:inline text-xs">Search</span>
          <kbd className="hidden md:inline-flex rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted">
            ⌘K
          </kbd>
        </Button>

        <Button
          asChild
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={`Notifications${unreadNotificationCount > 0 ? ` (${unreadNotificationCount} unread)` : ''}`}
        >
          <Link to="/app/notifications">
            <Bell className="h-[18px] w-[18px]" />
            {unreadNotificationCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-accent ring-2 ring-background" />
            )}
          </Link>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              aria-label="Account menu"
            >
              <Avatar className="h-8 w-8">
                {profile?.avatar_url && (
                  <AvatarImage
                    src={profile.avatar_url}
                    alt={profile.full_name || 'Profile avatar'}
                  />
                )}
                <AvatarFallback className="text-[11px]">
                  {getInitials(profile?.full_name, user?.email)}
                </AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-0.5">
                <p className="truncate text-sm font-medium text-foreground">
                  {profile?.full_name || 'Student'}
                </p>
                <p className="truncate text-xs text-muted">{user?.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate('/app/profile')}>
              <User className="h-4 w-4 text-foreground-secondary" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate('/app/settings')}>
              <Settings className="h-4 w-4 text-foreground-secondary" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate('/help')}>
              <HelpCircle className="h-4 w-4 text-foreground-secondary" />
              Help &amp; Support
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={handleToggleTheme}>
              {resolvedTheme === 'dark' ? (
                <Sun className="h-4 w-4 text-foreground-secondary" />
              ) : (
                <Moon className="h-4 w-4 text-foreground-secondary" />
              )}
              {resolvedTheme === 'dark' ? 'Light theme' : 'Dark theme'}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={handleSignOut}
              className="text-danger focus:text-danger"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
