import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { BrandLogo } from '@/components/common/BrandLogo'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'

export default function NotFoundPage() {
  const { user } = useAuth()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <BrandLogo size="md" />
      <p className="mt-8 font-mono text-xs uppercase tracking-widest text-accent-ink">
        404
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
        Page not found
      </h1>
      <p className="mt-2 max-w-sm text-sm text-foreground-secondary">
        The page you requested does not exist or may have moved.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Button asChild>
          <Link to={user ? '/app' : '/'}>
            <ArrowLeft className="h-4 w-4" />
            {user ? 'Back to Workspace' : 'Back to Home'}
          </Link>
        </Button>
      </div>
    </div>
  )
}
