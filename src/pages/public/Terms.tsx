import { Link } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { Separator } from '@/components/ui/separator'

export default function TermsPage() {
  return (
    <PublicLayout>
      <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
        <header className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-widest text-accent-ink">
            Legal
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Terms of Service
          </h1>
          <p className="text-sm text-muted">
            Draft template — Last updated: December 2026
          </p>
        </header>

        <div className="my-8 flex items-start gap-3 rounded-2xl border border-warning/30 bg-warning/10 p-4 text-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <div className="space-y-1 text-foreground-secondary leading-relaxed">
            <p className="font-medium text-foreground">
              Notice: Operator details &amp; legal review required
            </p>
            <p>
              No legal entity, business registration, or governing jurisdiction
              has been filled in for this deployment yet. Before making LOCKIN
              publicly available as a commercial service, replace operator
              placeholders and have these terms reviewed by legal counsel.
            </p>
          </div>
        </div>

        <div className="space-y-8 text-sm sm:text-[15px] text-foreground-secondary leading-7">
          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-foreground">
              1. Acceptable usage
            </h2>
            <p>
              LOCKIN is designed as a personal productivity workspace for
              students and individual learners. By accessing or using LOCKIN,
              you agree not to misuse the service, attempt unauthorized access
              to other accounts or backend systems, upload malicious content, or
              interfere with service availability.
            </p>
          </section>

          <Separator />

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-foreground">
              2. User accounts
            </h2>
            <p>
              To store your tasks and focus sessions across devices, you must
              register an account with a valid email address or supported
              sign-in provider. You are responsible for maintaining the
              confidentiality of your login credentials and for activity that
              occurs under your account.
            </p>
          </section>

          <Separator />

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-foreground">
              3. User responsibilities &amp; content ownership
            </h2>
            <p>
              You retain ownership of all tasks, notes, and focus logs you enter
              into LOCKIN. You are responsible for keeping backups of critical
              academic deadlines or coursework and can export your data in JSON
              format from Settings at any time.
            </p>
          </section>

          <Separator />

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-foreground">
              4. Service limitations
            </h2>
            <p>
              LOCKIN is provided on an &ldquo;as is&rdquo; and &ldquo;as
              available&rdquo; basis without uninterrupted uptime guarantees.
              Browser notifications, timers, and local storage features depend
              on your device, browser permissions, and network availability.
            </p>
          </section>

          <Separator />

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-foreground">
              5. Account termination
            </h2>
            <p>
              You may stop using LOCKIN and delete your account at any time from
              your Profile or Settings page. The service operator reserves the
              right to suspend or terminate accounts that violate these terms or
              threaten the security of the platform.
            </p>
          </section>

          <Separator />

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-foreground">
              6. Changes to the service and terms
            </h2>
            <p>
              Features and these Terms of Service may be updated as LOCKIN
              evolves. Material updates will be reflected by updating the date
              at the top of this page. Continued use of the service after
              changes take effect constitutes acceptance of the revised terms.
            </p>
            <p className="text-xs text-muted">
              [Requires legal review: insert governing law, dispute resolution,
              limitation of liability clauses, and operator identity.]
            </p>
          </section>
        </div>

        <div className="mt-12 border-t border-border pt-6 text-sm text-foreground-secondary">
          See also our{' '}
          <Link to="/privacy" className="text-accent-ink hover:underline">
            Privacy Policy
          </Link>{' '}
          or reach out via{' '}
          <Link to="/contact" className="text-accent-ink hover:underline">
            Contact
          </Link>
          .
        </div>
      </article>
    </PublicLayout>
  )
}
