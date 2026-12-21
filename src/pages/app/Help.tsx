import { Link } from 'react-router-dom'
import { ArrowRight, MessageSquare } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { PublicLayout } from '@/components/layout/PublicLayout'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/contexts/AuthContext'

const FAQ_GROUPS = [
  {
    category: 'How LOCKIN works',
    items: [
      {
        q: 'What is the intended daily workflow in LOCKIN?',
        a: 'Open Home to review your daily focus goal and today’s tasks. Add or organize coursework under Tasks, launch a timed session in Focus linked to a specific task, check off completed work, and review real trends on the Progress page.',
      },
      {
        q: 'What is Demo Mode?',
        a: 'When no PostgreSQL backend is connected via DATABASE_URL, LOCKIN lets you explore every feature locally in Demo Mode. Demo data lives solely inside your browser’s local storage and is clearly badged so you always know it is not synced to a cloud account.',
      },
      {
        q: 'Can I export my tasks and focus history?',
        a: 'Yes. Go to Settings -> Privacy and click Export JSON to download a complete archive of your profile, settings, tasks, focus sessions, and notifications.',
      },
    ],
  },
  {
    category: 'Using the focus timer',
    items: [
      {
        q: 'Does the timer stay accurate if I switch tabs or refresh the page?',
        a: 'Yes. LOCKIN calculates remaining time from real wall-clock timestamps rather than blindly counting ticks. Your active timer snapshot is stored locally so switching browser tabs or refreshing restores the exact remaining time.',
      },
      {
        q: 'What happens if I reset or skip a session halfway through?',
        a: 'If you have focused for at least 15 seconds before resetting or skipping, LOCKIN records the actual elapsed time as an interrupted session so your study history remains truthful without inflating completed session counts.',
      },
      {
        q: 'Can I change the default 50 / 10 / 20 minute intervals?',
        a: 'Yes. Click the sliders icon on the Focus page or visit Settings -> Focus to customize your Focus, Short Break, and Long Break durations. Changes save to your account and apply immediately when the timer is idle.',
      },
    ],
  },
  {
    category: 'Managing tasks',
    items: [
      {
        q: 'How are tasks sorted into Today, Upcoming, and Completed?',
        a: 'Today shows incomplete tasks due today, overdue tasks, and unscheduled tasks so nothing slips through the cracks. Upcoming holds incomplete tasks scheduled for future dates. Completed archives everything you have checked off.',
      },
      {
        q: 'How do I link a task to a focus session?',
        a: 'Click the Play icon on any task row in Home or Tasks, or choose a task directly from the task selector dropdown on the Focus page. Linking tasks also powers your Subject Distribution chart in Progress.',
      },
    ],
  },
  {
    category: 'Troubleshooting',
    items: [
      {
        q: 'I did not hear the focus completion chime.',
        a: 'Check Settings -> Focus to make sure Completion Sound Chime is enabled, and verify that your browser tab is not muted. Modern browsers require at least one interaction on the page (such as clicking Start) before allowing audio playback.',
      },
      {
        q: 'My Progress charts show an empty state.',
        a: 'LOCKIN never displays fabricated analytics. Charts populate automatically once you record your first focus session or complete your first task.',
      },
      {
        q: 'Password reset or sign-up emails are not arriving.',
        a: 'Ensure your Render Web Service has DATABASE_URL and JWT_SECRET configured (via render.yaml) and that /api/health reports database: true. Outgoing password-reset emails require attaching an SMTP provider such as Resend or Postmark.',
      },
    ],
  },
]

function HelpContent({ embedded = false }: { embedded?: boolean }) {
  return (
    <div className="mx-auto max-w-3xl space-y-8 py-2 sm:py-4">
      <div className="space-y-2">
        {!embedded && (
          <p className="text-xs font-medium uppercase tracking-widest text-accent-ink">
            Help &amp; Support
          </p>
        )}
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
          Frequently asked questions
        </h1>
        <p className="text-sm sm:text-base text-foreground-secondary leading-relaxed">
          Clear answers on planning your day, running the focus timer, and
          keeping your data organized.
        </p>
      </div>

      <div className="space-y-5">
        {FAQ_GROUPS.map((group) => (
          <Card key={group.category}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{group.category}</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <Accordion type="single" collapsible className="w-full">
                {group.items.map((item, idx) => (
                  <AccordionItem
                    key={item.q}
                    value={`${group.category}-${idx}`}
                  >
                    <AccordionTrigger>{item.q}</AccordionTrigger>
                    <AccordionContent>{item.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-elevated text-accent-ink">
            <MessageSquare className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Still need help?
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-foreground-secondary">
              Send us a question, bug report, or suggestion through the Contact
              page.
            </p>
          </div>
        </div>
        <Button asChild size="sm" className="shrink-0">
          <Link to="/contact">
            Contact support
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>
    </div>
  )
}

export default function HelpPage() {
  const { user } = useAuth()
  if (user) {
    return (
      <AppLayout title="Help & Support">
        <HelpContent embedded />
      </AppLayout>
    )
  }
  return (
    <PublicLayout>
      <div className="px-4 py-10 sm:px-6 sm:py-16">
        <HelpContent />
      </div>
    </PublicLayout>
  )
}
