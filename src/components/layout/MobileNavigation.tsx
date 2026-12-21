import { NavLink, useNavigate } from 'react-router-dom'
import { LogOut, X } from 'lucide-react'
import { BrandLogo } from '@/components/common/BrandLogo'
import { PRIMARY_NAV, SECONDARY_NAV } from '@/components/layout/Sidebar'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'

interface MobileNavigationProps {
  drawerOpen: boolean
  onOpenChange: (open: boolean) => void
}

export function MobileNavigation({
  drawerOpen,
  onOpenChange,
}: MobileNavigationProps) {
  const { signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    onOpenChange(false)
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <>
      {/* Slide-over drawer for mobile & tablet */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-[2px]"
            onClick={() => onOpenChange(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-[272px] max-w-[82vw] flex-col border-r border-border bg-secondary shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <BrandLogo size="sm" />
              <Button
                variant="ghost"
                size="iconSm"
                onClick={() => onOpenChange(false)}
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex flex-1 flex-col justify-between overflow-y-auto px-3 py-4">
              <nav className="space-y-1" aria-label="Main mobile navigation">
                {PRIMARY_NAV.map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => onOpenChange(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-accent/12 text-accent-ink'
                            : 'text-foreground-secondary hover:bg-elevated hover:text-foreground',
                        )
                      }
                    >
                      <Icon className="h-[18px] w-[18px]" />
                      <span>{item.label}</span>
                    </NavLink>
                  )
                })}
              </nav>

              <div className="space-y-1 border-t border-border pt-4">
                {SECONDARY_NAV.map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => onOpenChange(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-accent/12 text-accent-ink'
                            : 'text-foreground-secondary hover:bg-elevated hover:text-foreground',
                        )
                      }
                    >
                      <Icon className="h-[18px] w-[18px]" />
                      <span>{item.label}</span>
                    </NavLink>
                  )
                })}

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-danger transition-colors hover:bg-danger/10"
                >
                  <LogOut className="h-[18px] w-[18px]" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compact mobile bottom tab bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-0 inset-x-0 z-30 flex h-16 items-center justify-around border-t border-border bg-secondary/95 backdrop-blur-md px-1 lg:hidden"
      >
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex flex-1 flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-medium transition-colors',
                  isActive
                    ? 'text-accent-ink'
                    : 'text-foreground-secondary hover:text-foreground',
                )
              }
            >
              <Icon className="h-[18px] w-[18px]" />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>
    </>
  )
}
