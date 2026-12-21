import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Mail,
  Send,
} from 'lucide-react'
import { toast } from 'sonner'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { AppLayout } from '@/components/layout/AppLayout'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/contexts/AuthContext'
import { configuredContactEmail } from '@/lib/api'
import { contactService } from '@/services/dataService'

const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your name (at least 2 characters).')
    .max(120, 'Name must be 120 characters or fewer.'),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address.')
    .max(254),
  subject: z
    .string()
    .trim()
    .min(3, 'Subject must be at least 3 characters.')
    .max(200, 'Subject must be 200 characters or fewer.'),
  message: z
    .string()
    .trim()
    .min(10, 'Message must be at least 10 characters.')
    .max(4000, 'Message must be 4000 characters or fewer.'),
})

type ContactFormValues = z.infer<typeof contactSchema>

function ContactContent() {
  const { user, profile, isBackendConfigured } = useAuth()
  const [submittedMode, setSubmittedMode] = useState<'server' | 'demo' | null>(
    null,
  )
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: profile?.full_name || '',
      email: user?.email && user.provider !== 'demo' ? user.email : '',
      subject: '',
      message: '',
    },
  })

  const onSubmit = async (values: ContactFormValues) => {
    setSubmitError(null)
    try {
      const result = await contactService.submit({
        ...values,
        user_id: user && user.provider !== 'demo' ? user.id : null,
      })
      setSubmittedMode(result.mode)
      reset({ name: values.name, email: values.email, subject: '', message: '' })
      toast.success(
        result.mode === 'server'
          ? 'Message saved successfully'
          : 'Message recorded locally (Demo Mode)',
      )
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to submit your message right now.'
      setSubmitError(msg)
      toast.error('Submission failed')
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="space-y-3">
        <p className="text-xs font-medium uppercase tracking-widest text-accent-ink">
          Contact
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Get in touch
        </h1>
        <p className="max-w-xl text-sm sm:text-base text-foreground-secondary leading-relaxed">
          Have feedback, found a bug, or have a question about LOCKIN? Send a
          message below and it will be recorded in our support queue.
        </p>
      </div>

      {!isBackendConfigured && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-xs sm:text-sm text-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <p className="text-foreground-secondary leading-relaxed">
            <strong className="font-medium text-foreground">Demo Mode:</strong>{' '}
            The Render PostgreSQL backend is not connected yet. Submitting this
            form validates your input and saves a copy locally in your
            browser—no message or email is transmitted until the backend is
            running with <code>DATABASE_URL</code>.
          </p>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardContent className="p-6">
            {submittedMode ? (
              <div className="py-6 text-center space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/30 bg-accent/12 text-accent-ink">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-lg font-semibold text-foreground">
                    {submittedMode === 'server'
                      ? 'Submission recorded'
                      : 'Recorded in local Demo Mode'}
                  </h2>
                  <p className="mx-auto max-w-sm text-sm text-foreground-secondary leading-relaxed">
                    {submittedMode === 'server'
                      ? 'Your message has been saved to the LOCKIN contact_submissions PostgreSQL table. Note that no automated email receipt is sent unless an SMTP service is configured.'
                      : 'Your message was validated and stored in your browser’s local storage for demonstration. Deploy on Render with PostgreSQL to store submissions in the database.'}
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => setSubmittedMode(null)}
                >
                  Send another message
                </Button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-4"
                noValidate
              >
                {submitError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-sm text-danger"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="contact-name">Name</Label>
                    <Input
                      id="contact-name"
                      placeholder="Your name"
                      autoComplete="name"
                      {...register('name')}
                    />
                    {errors.name && (
                      <p className="text-xs text-danger">{errors.name.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="contact-email">Email address</Label>
                    <Input
                      id="contact-email"
                      type="email"
                      placeholder="you@university.edu"
                      autoComplete="email"
                      {...register('email')}
                    />
                    {errors.email && (
                      <p className="text-xs text-danger">
                        {errors.email.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="contact-subject">Subject</Label>
                  <Input
                    id="contact-subject"
                    placeholder="Feedback, bug report, or question"
                    {...register('subject')}
                  />
                  {errors.subject && (
                    <p className="text-xs text-danger">
                      {errors.subject.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="contact-message">Message</Label>
                  <Textarea
                    id="contact-message"
                    rows={5}
                    placeholder="Share the details of what you need help with..."
                    {...register('message')}
                  />
                  {errors.message && (
                    <p className="text-xs text-danger">
                      {errors.message.message}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full sm:w-auto"
                  disabled={isSubmitting}
                >
                  <Send className="h-4 w-4" />
                  {isSubmitting ? 'Submitting...' : 'Submit message'}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardContent className="p-5 space-y-3">
              <h2 className="text-sm font-semibold text-foreground">
                Before you write
              </h2>
              <p className="text-sm text-foreground-secondary leading-relaxed">
                Looking for guidance on focus timer behavior, task filtering, or
                account settings? Check our Help &amp; Support guide first.
              </p>
              <Button asChild variant="outline" size="sm">
                <Link to="/help">Visit Help &amp; Support</Link>
              </Button>
            </CardContent>
          </Card>

          {configuredContactEmail && (
            <Card>
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Mail className="h-4 w-4 text-accent-ink" />
                  Direct email
                </div>
                <a
                  href={`mailto:${configuredContactEmail}`}
                  className="block text-sm text-foreground-secondary hover:text-foreground transition-colors break-all"
                >
                  {configuredContactEmail}
                </a>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ContactPage() {
  const { user } = useAuth()
  if (user) {
    return (
      <AppLayout title="Contact">
        <ContactContent />
      </AppLayout>
    )
  }
  return (
    <PublicLayout>
      <ContactContent />
    </PublicLayout>
  )
}
