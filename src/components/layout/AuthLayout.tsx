import { Link } from 'react-router-dom'
import { ArrowLeft, Moon, Sun } from 'lucide-react'
import { BrandLogo } from '@/components/common/BrandLogo'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/contexts/ThemeContext'

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: React.ReactNode
  footer?: React.ReactNode
}

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: AuthLayoutProps) {
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex h-16 items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-foreground-secondary hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to LOCKIN
        </Link>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          aria-label="Toggle theme"
        >
          {resolvedTheme === 'dark' ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </Button>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-[400px] space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <Link to="/" aria-label="LOCKIN Home">
              <BrandLogo size="md" />
            </Link>
            <div className="space-y-1.5 pt-1">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                {title}
              </h1>
              <p className="text-sm text-foreground-secondary">{subtitle}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 sm:p-7">
            {children}
          </div>

          {footer && (
            <div className="text-center text-sm text-foreground-secondary">
              {footer}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
