import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AlertCircle, Eye, EyeOff, Info, Loader2, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/contexts/AuthContext'

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
})

type LoginFormValues = z.infer<typeof loginSchema>

export default function LoginPage() {
  const { signIn, isBackendConfigured, enterDemoMode } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ||
    '/app'

  const [showPassword, setShowPassword] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null)
    try {
      await signIn(values.email, values.password)
      toast.success('Signed in to LOCKIN')
      navigate(from, { replace: true })
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to sign in. Please retry.',
      )
    }
  }

  const handleDemo = async () => {
    await enterDemoMode()
    toast.info('Entered local Demo Mode', {
      description: 'Changes are saved only in your browser.',
    })
    navigate('/app', { replace: true })
  }

  return (
    <AuthLayout
      title="Sign in to LOCKIN"
      subtitle="Welcome back. Continue where you left off."
      footer={
        <>
          New to LOCKIN?{' '}
          <Link
            to="/signup"
            className="font-medium text-accent-ink hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        {!isBackendConfigured && (
          <div className="rounded-xl border border-warning/30 bg-warning/10 p-3.5 text-xs space-y-2.5">
            <div className="flex items-start gap-2 text-foreground-secondary leading-relaxed">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              <span>
                <strong className="font-medium text-foreground">
                  PostgreSQL backend not connected yet.
                </strong>{' '}
                Run the Express server with <code>DATABASE_URL</code> (or deploy
                via <code>render.yaml</code> on Render), or explore the full
                workspace right now in local Demo Mode.
              </span>
            </div>
            <Button
              type="button"
              variant="default"
              size="sm"
              className="w-full"
              onClick={handleDemo}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Continue in Demo Mode (Local Only)
            </Button>
          </div>
        )}

        {authError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs text-danger"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@university.edu"
              {...register('email')}
            />
            {errors.email && (
              <p className="text-xs text-danger">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">Password</Label>
              <Link
                to="/forgot-password"
                className="text-xs text-foreground-secondary hover:text-foreground transition-colors"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                className="pr-10"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-foreground-secondary hover:text-foreground"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-danger">{errors.password.message}</p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={isSubmitting || !isBackendConfigured}
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>
      </div>
    </AuthLayout>
  )
}
