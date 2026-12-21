import { useState } from 'react'
import { RotateCcw, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Sidebar } from '@/components/layout/Sidebar'
import { Header } from '@/components/layout/Header'
import { MobileNavigation } from '@/components/layout/MobileNavigation'
import { CommandSearchModal } from '@/components/layout/CommandSearchModal'
import { useAuth } from '@/contexts/AuthContext'
import { useWorkspace } from '@/contexts/WorkspaceContext'

const SIDEBAR_COLLAPSED_KEY = 'lockin_sidebar_collapsed'

interface AppLayoutProps {
  title: string
  children: React.ReactNode
  hideChrome?: boolean
}

export function AppLayout({
  title,
  children,
  hideChrome = false,
}: AppLayoutProps) {
  const { isDemoMode, resetDemoData } = useAuth()
  const { refreshAll } = useWorkspace()

  const [collapsed, setCollapsed] = useState<boolean>(
    () => localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true',
  )
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next))
      return next
    })
  }

  const handleResetDemo = async () => {
    await resetDemoData()
    await refreshAll()
    toast.success('Demo workspace reset to sample data')
  }

  if (hideChrome) {
    return (
      <div className="min-h-screen bg-background text-foreground">{children}</div>
    )
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar collapsed={collapsed} onToggleCollapse={toggleCollapse} />

      <div className="flex flex-1 flex-col min-w-0">
        <Header
          title={title}
          onOpenMobileMenu={() => setMobileDrawerOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
        />

        {isDemoMode && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-warning/25 bg-warning/8 px-4 py-2 text-xs sm:px-6">
            <div className="flex items-center gap-2 text-foreground-secondary">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-warning" />
              <span>
                <strong className="font-medium text-foreground">
                  Demo Mode
                </strong>{' '}
                — Sample data is stored locally in your browser and not synced
                to a cloud account.
              </span>
            </div>
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground-secondary hover:text-foreground transition-colors"
            >
              <RotateCcw className="h-3 w-3" />
              Reset demo data
            </button>
          </div>
        )}

        <main className="flex-1 pb-24 lg:pb-10">
          <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
            {children}
          </div>
        </main>
      </div>

      <MobileNavigation
        drawerOpen={mobileDrawerOpen}
        onOpenChange={setMobileDrawerOpen}
      />

      <CommandSearchModal open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  )
}
