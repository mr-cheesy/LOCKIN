import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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

const signupSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Enter your name (at least 2 characters).')
      .max(80, 'Name must be 80 characters or fewer.'),
    email: z.string().trim().email('Enter a valid email address.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[A-Za-z]/, 'Include at least one letter.')
      .regex(/[0-9]/, 'Include at least one number.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })

type SignupFormValues = z.infer<typeof signupSchema>

export default function SignupPage() {
  const { signUp, isBackendConfigured, enterDemoMode } = useAuth()
  const navigate = useNavigate()

  const [showPassword, setShowPassword] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
  })

  const onSubmit = async (values: SignupFormValues) => {
    setAuthError(null)
    try {
      await signUp(values.fullName, values.email, values.password)
      toast.success('Welcome to LOCKIN')
      navigate('/app', { replace: true })
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Could not create your account. Please try again.',
      )
    }
  }

  const handleDemo = async () => {
    await enterDemoMode()
    toast.info('Entered local Demo Mode')
    navigate('/app', { replace: true })
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start organizing your study day in seconds."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-accent-ink hover:underline"
          >
            Sign in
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
                Explore the full application right away in local Demo Mode
                (saved only in your browser), or deploy via{' '}
                <code>render.yaml</code>.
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
              Launch Demo Mode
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

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="signup-name">Full name</Label>
            <Input
              id="signup-name"
              autoComplete="name"
              placeholder="Your name"
              {...register('fullName')}
            />
            {errors.fullName && (
              <p className="text-xs text-danger">{errors.fullName.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="signup-email">Email</Label>
            <Input
              id="signup-email"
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
            <Label htmlFor="signup-password">Password</Label>
            <div className="relative">
              <Input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="At least 8 characters with a number"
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

          <div className="space-y-1.5">
            <Label htmlFor="signup-confirm">Confirm password</Label>
            <Input
              id="signup-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              {...register('confirmPassword')}
            />
            {errors.confirmPassword && (
              <p className="text-xs text-danger">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={isSubmitting || !isBackendConfigured}
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isSubmitting ? 'Creating account...' : 'Create account'}
          </Button>
        </form>

        <p className="pt-1 text-center text-[11px] text-muted leading-relaxed">
          By creating an account, you agree to our{' '}
          <Link to="/terms" className="underline hover:text-foreground">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link to="/privacy" className="underline hover:text-foreground">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </AuthLayout>
  )
}
