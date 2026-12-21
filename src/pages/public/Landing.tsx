import { useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  BarChart3,
  CalendarCheck2,
  CheckSquare,
  LayoutGrid,
  Sparkles,
  Timer,
} from 'lucide-react'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { ProductPreview } from '@/components/landing/ProductPreview'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'

const FEATURES = [
  {
    icon: CheckSquare,
    title: 'Task management',
    description:
      'Capture coursework, organize by subject and priority, and view Today, Upcoming, and Completed work without nested folders.',
  },
  {
    icon: Timer,
    title: 'Focus timer',
    description:
      'A distraction-free timestamp-accurate timer with customizable deep-work and break intervals linked directly to your tasks.',
  },
  {
    icon: BarChart3,
    title: 'Progress tracking',
    description:
      'Honest charts and activity heatmaps generated solely from your actual sessions and completed tasks—never vanity scores.',
  },
  {
    icon: CalendarCheck2,
    title: 'Daily planning',
    description:
      'Open LOCKIN to immediately see your daily focus goal, today’s priorities, and upcoming deadlines on one clear screen.',
  },
  {
    icon: LayoutGrid,
    title: 'Personal workspace',
    description:
      'Customize themes, time formats, focus durations, and notification preferences so the workspace adapts to how you study.',
  },
]

const STEPS = [
  {
    number: '01',
    title: 'Plan your day',
    description:
      'List what genuinely needs to happen today. Assign a subject, priority, and realistic duration so nothing sits ambiguously.',
  },
  {
    number: '02',
    title: 'Focus on your work',
    description:
      'Pick one task, start a 50-minute focus session, and let the interface step out of your way until the timer finishes.',
  },
  {
    number: '03',
    title: 'Track your progress',
    description:
      'Review where your study time goes across subjects and weeks to build steady, sustainable consistency.',
  },
]

export default function LandingPage() {
  const { user, isBackendConfigured, enterDemoMode } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (location.hash === '#features') {
      const el = document.getElementById('features')
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    }
  }, [location.hash])

  const handleTryDemo = async () => {
    await enterDemoMode()
    navigate('/app')
  }

  return (
    <PublicLayout>
      {/* Hero */}
      <section className="relative border-b border-border">
        <div className="mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 sm:pb-28">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="mx-auto max-w-2xl text-center"
          >
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs text-foreground-secondary">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Minimalist student productivity workspace
            </div>

            <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-6xl leading-[1.08]">
              Focus on what matters.
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-base text-foreground-secondary sm:text-lg leading-relaxed">
              LOCKIN brings your daily tasks, distraction-free focus sessions,
              and honest study progress into one calm workspace built for
              students.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              {user ? (
                <Button asChild size="lg" className="w-full sm:w-auto">
                  <Link to="/app">
                    Open Workspace
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              ) : (
                <>
                  <Button asChild size="lg" className="w-full sm:w-auto">
                    <Link to="/signup">
                      Get Started
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto"
                  >
                    <a href="#features">Explore Features</a>
                  </Button>
                  {!isBackendConfigured && (
                    <Button
                      variant="secondary"
                      size="lg"
                      onClick={handleTryDemo}
                      className="w-full sm:w-auto"
                    >
                      <Sparkles className="h-4 w-4 text-accent-ink" />
                      Try Demo Mode
                    </Button>
                  )}
                </>
              )}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.12, ease: 'easeOut' }}
            className="mt-14 sm:mt-16"
          >
            <ProductPreview interactive={false} initialTab="dashboard" />
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-b border-border py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-xl">
            <p className="text-xs font-medium uppercase tracking-widest text-accent-ink">
              Features
            </p>
            <h2 className="mt-2.5 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Everything required to study clearly. Nothing in the way.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-foreground-secondary leading-relaxed">
              Every tool in LOCKIN serves a single purpose: helping you decide
              what to work on, stay with it, and see your real momentum.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon
              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-border bg-card p-6 transition-colors hover:border-border-strong"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-elevated text-accent-ink">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-foreground">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm text-foreground-secondary leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-b border-border bg-secondary/35 py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-xl">
            <p className="text-xs font-medium uppercase tracking-widest text-accent-ink">
              How it works
            </p>
            <h2 className="mt-2.5 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Three calm steps, repeated daily.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map((step) => (
              <div
                key={step.number}
                className="rounded-2xl border border-border bg-card p-6"
              >
                <span className="font-mono text-xs font-medium text-accent-ink">
                  {step.number}
                </span>
                <h3 className="mt-3 text-base font-semibold text-foreground">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-foreground-secondary leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Product Preview */}
      <section className="border-b border-border py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-xl text-center">
            <p className="text-xs font-medium uppercase tracking-widest text-accent-ink">
              Workspace preview
            </p>
            <h2 className="mt-2.5 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Designed for clarity from the first click.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-foreground-secondary">
              Explore the Dashboard, Tasks view, and Focus Timer before creating
              your account.
            </p>
          </div>

          <div className="mt-10">
            <ProductPreview interactive initialTab="tasks" />
          </div>
        </div>
      </section>

      {/* About LOCKIN */}
      <section className="border-b border-border bg-secondary/35 py-20 sm:py-28">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="rounded-2xl border border-border bg-card p-8 sm:p-12">
            <p className="text-xs font-medium uppercase tracking-widest text-accent-ink">
              About LOCKIN
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl leading-snug">
              Productivity tools should give you back attention, not ask for
              more of it.
            </h2>
            <p className="mt-4 text-sm sm:text-base text-foreground-secondary leading-relaxed">
              LOCKIN exists to make productivity simpler. We believe that
              getting things done should not require complicated systems. Plan
              your work, focus on what matters and understand your progress.
            </p>
            <div className="mt-6">
              <Button asChild variant="outline">
                <Link to="/about">
                  Read our philosophy
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 sm:py-28">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Ready to sit down and focus?
          </h2>
          <p className="mx-auto mt-3.5 max-w-lg text-sm sm:text-base text-foreground-secondary">
            Create your personal workspace in seconds and organize today&apos;s
            study plan without clutter.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link to={user ? '/app' : '/signup'}>
                {user ? 'Go to Dashboard' : 'Get Started Free'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="w-full sm:w-auto"
            >
              <Link to="/contact">Contact us</Link>
            </Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  )
}
