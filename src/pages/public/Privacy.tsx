import { Link } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { Separator } from '@/components/ui/separator'

export default function PrivacyPage() {
  return (
    <PublicLayout>
      <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
        <header className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-widest text-accent-ink">
            Legal
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="text-sm text-muted">
            Draft template — Last updated: December 2026
          </p>
        </header>

        <div className="my-8 flex items-start gap-3 rounded-2xl border border-warning/30 bg-warning/10 p-4 text-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <div className="space-y-1 text-foreground-secondary leading-relaxed">
            <p className="font-medium text-foreground">
              Notice: Legal review required before public launch
            </p>
            <p>
              This Privacy Policy accurately describes LOCKIN&apos;s technical
              data architecture, but it has not yet been reviewed by qualified
              legal counsel. Before commercial release, the service operator
              must insert legal entity details, jurisdiction-specific rights
              (such as GDPR, CCPA/CPRA, or FERPA disclosures), data retention
              schedules, and a verified privacy contact.
            </p>
          </div>
        </div>

        <div className="space-y-8 text-sm sm:text-[15px] text-foreground-secondary leading-7">
          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-foreground">
              1. Information we collect
            </h2>
            <p>
              When you create and use a LOCKIN account, the application stores
              only the information necessary to provide your workspace:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-foreground">Account &amp; Profile:</strong>{' '}
                Email address, authentication provider metadata, full name,
                optional username, optional bio, and optional profile avatar.
              </li>
              <li>
                <strong className="text-foreground">Workspace Content:</strong>{' '}
                Tasks (titles, descriptions, subjects, priorities, due dates,
                completion status), focus session records (start/end timestamps,
                duration, session type, linked task), preferences, and in-app
                notifications.
              </li>
              <li>
                <strong className="text-foreground">Contact Submissions:</strong>{' '}
                Name, email, subject, and message submitted voluntarily through
                the Contact page.
              </li>
            </ul>
          </section>

          <Separator />

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-foreground">
              2. How information is used
            </h2>
            <p>Your information is used strictly to operate LOCKIN:</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Authenticate your account and keep your session active.</li>
              <li>Store and sync your tasks, focus sessions, and settings.</li>
              <li>
                Compute your personal progress charts and consistency metrics
                from your own recorded activity.
              </li>
              <li>Deliver in-app reminders you have opted into.</li>
              <li>Respond to inquiries submitted via the Contact form.</li>
            </ul>
          </section>

          <Separator />

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-foreground">
              3. Data storage &amp; local state
            </h2>
            <p>
              In a configured deployment, account data is stored in PostgreSQL
              hosted on Render. Small amounts of
              non-sensitive state—such as your selected color theme and an
              active focus timer snapshot—are stored in your browser&apos;s{' '}
              <code>localStorage</code> so timers remain accurate across page
              refreshes. When running in Demo Mode without a backend connected,
              all data stays exclusively in your browser&apos;s local storage.
            </p>
            <p className="text-xs text-muted">
              [Requires legal review: specify hosting region, sub-processor list
              such as Render, and retention period for backups.]
            </p>
          </section>

          <Separator />

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-foreground">
              4. Account security
            </h2>
            <p>
              Passwords are never stored in plain text by LOCKIN; passwords are
              hashed using bcrypt before storage, and API routes validate signed
              JWT tokens so authenticated queries can access only records
              belonging to your user ID or groups you have explicitly joined.
            </p>
          </section>

          <Separator />

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-foreground">
              5. Your privacy rights &amp; data export
            </h2>
            <p>
              You can view, edit, and export your account data at any time from{' '}
              <strong className="text-foreground">Settings &rarr; Privacy</strong>{' '}
              in JSON format.
            </p>
            <p className="text-xs text-muted">
              [Requires legal review: add statutory rights applicable to your
              operating region, Data Protection Officer details if applicable,
              and minimum age requirements.]
            </p>
          </section>

          <Separator />

          <section className="space-y-2.5">
            <h2 className="text-lg font-semibold text-foreground">
              6. Data deletion
            </h2>
            <p>
              You may permanently delete your account from{' '}
              <strong className="text-foreground">Profile</strong> or{' '}
              <strong className="text-foreground">Settings &rarr; Account</strong>.
              Deleting your account removes your authentication record and
              cascades deletion across your profile, tasks, focus sessions,
              settings, notifications, and uploaded avatars.
            </p>
          </section>
        </div>

        <div className="mt-12 border-t border-border pt-6 text-sm text-foreground-secondary">
          Questions about privacy? Reach out via the{' '}
          <Link to="/contact" className="text-accent-ink hover:underline">
            Contact page
          </Link>
          .
        </div>
      </article>
    </PublicLayout>
  )
}
