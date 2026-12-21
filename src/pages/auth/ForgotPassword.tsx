import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/contexts/AuthContext'

const forgotSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
})

type ForgotFormValues = z.infer<typeof forgotSchema>

export default function ForgotPasswordPage() {
  const { requestPasswordReset, isBackendConfigured } = useAuth()
  const [serverMessage, setServerMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotSchema),
  })

  const onSubmit = async (values: ForgotFormValues) => {
    setError(null)
    try {
      const msg = await requestPasswordReset(values.email)
      setServerMessage(msg)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not process reset request. Please try again.',
      )
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email address to request a password reset."
      footer={
        <Link to="/login" className="font-medium text-accent-ink hover:underline">
          Back to Sign in
        </Link>
      }
    >
      {serverMessage ? (
        <div className="space-y-4 py-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/30 bg-accent/12 text-accent-ink">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-sm text-foreground-secondary leading-relaxed">
            {serverMessage}
          </p>
          <Button asChild variant="outline" className="w-full">
            <Link to="/login">Return to Sign in</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {!isBackendConfigured && (
            <div className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-foreground-secondary">
              Password reset requires the Render PostgreSQL backend running with{' '}
              <code>DATABASE_URL</code>.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="forgot-email">Email address</Label>
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              placeholder="you@university.edu"
              {...register('email')}
            />
            {errors.email && (
              <p className="text-xs text-danger">{errors.email.message}</p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={isSubmitting || !isBackendConfigured}
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isSubmitting ? 'Requesting...' : 'Request reset'}
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
