import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

export default function AboutPage() {
  return (
    <PublicLayout>
      <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
        <header className="space-y-4">
          <p className="text-xs font-medium uppercase tracking-widest text-accent-ink">
            About LOCKIN
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl leading-[1.12]">
            A quieter way to organize student work.
          </h1>
          <p className="text-base sm:text-lg text-foreground-secondary leading-relaxed">
            Built around the belief that focus is protected by subtraction, not
            by adding another layer of configuration.
          </p>
        </header>

        <blockquote className="my-12 rounded-2xl border border-border bg-card p-6 sm:p-8">
          <p className="text-xs font-medium uppercase tracking-wider text-accent-ink">
            Mission
          </p>
          <p className="mt-3 text-lg sm:text-xl font-medium text-foreground leading-relaxed">
            &ldquo;LOCKIN exists to make productivity simpler. We believe that
            getting things done should not require complicated systems. Plan
            your work, focus on what matters and understand your progress.&rdquo;
          </p>
        </blockquote>

        <div className="space-y-10 text-sm sm:text-[15px] text-foreground-secondary leading-7">
          <section className="space-y-3">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              What LOCKIN is
            </h2>
            <p>
              LOCKIN is a minimalist student productivity workspace that brings
              task organization, deep-focus timing, and straightforward progress
              tracking into one cohesive tool. Instead of bouncing between a
              to-do list, a separate timer app, and scattered notes, LOCKIN
              keeps your daily priorities and your focus sessions directly
              connected.
            </p>
          </section>

          <Separator />

          <section className="space-y-3">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Why it was created
            </h2>
            <p>
              Students often spend more energy maintaining elaborate templates,
              custom dashboards, and color-coded systems than actually doing
              their coursework. Productivity software has grown louder—filled
              with notifications, streak anxiety, and endless toggles that turn
              studying into workspace administration.
            </p>
            <p>
              LOCKIN was created to return to fundamentals: open the app, see
              what needs your attention today, work on one thing at a time, and
              close the day knowing what you accomplished.
            </p>
          </section>

          <Separator />

          <section className="space-y-3">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Our philosophy
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2">
              {[
                {
                  title: 'Simplicity over complexity',
                  body: 'Every screen should make sense in seconds without needing a setup guide or multi-step onboarding.',
                },
                {
                  title: 'Functionality over decoration',
                  body: 'Visual restraint keeps your attention on the work itself rather than competing with it.',
                },
                {
                  title: 'Honest progress over gamification',
                  body: 'Charts reflect your real study sessions and completed tasks without turning learning into a competitive score.',
                },
                {
                  title: 'Calm defaults',
                  body: 'Sensible defaults—like 50-minute focus blocks and clean Today views—let you start working immediately.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-border bg-card p-5"
                >
                  <h3 className="text-sm font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-foreground-secondary leading-relaxed">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <Separator />

          <section className="space-y-3">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              What makes LOCKIN different
            </h2>
            <p>
              LOCKIN connects intent with execution. When you add an assignment
              or study task, you can launch a timed focus session directly
              against it. That session is accurately measured using real
              timestamps—even if you switch tabs or refresh your browser—and
              immediately reflected in your subject breakdown and weekly view.
            </p>
          </section>

          <Separator />

          <section className="space-y-3">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Problems we aim to solve
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                Fragmented study workflows split across unrelated task apps,
                browser timers, and spreadsheets.
              </li>
              <li>
                Overwhelming interfaces that create friction before you even
                begin studying.
              </li>
              <li>
                Unclear daily priorities when assignments span multiple
                subjects and deadlines.
              </li>
              <li>
                Lack of calm, factual visibility into how much time each
                subject actually receives.
              </li>
            </ul>
          </section>
        </div>

        <div className="mt-14 flex flex-wrap items-center gap-3 border-t border-border pt-8">
          <Button asChild>
            <Link to="/signup">
              Start using LOCKIN
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/contact">Get in touch</Link>
          </Button>
        </div>
      </article>
    </PublicLayout>
  )
}
