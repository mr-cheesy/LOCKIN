# LOCKIN — Focus on what matters.

A minimalist, production-ready full-stack student productivity platform built with React, Vite, TypeScript, Tailwind CSS, shadcn/ui, Recharts, Framer Motion, **Express**, and **PostgreSQL**—ready for one-click deployment on **Render**.

## Features

- **Public Website**: Landing Page (`/`), editorial About (`/about`), Contact (`/contact`), Help & Support (`/help`), Privacy Policy (`/privacy`), and Terms of Service (`/terms`).
- **Authentication**: Email/password sign-up & login backed by `bcryptjs` + signed JWT tokens on PostgreSQL, password changes, account deletion, and an explicit local **Demo Mode** when running without `DATABASE_URL`.
- **Dashboard (`/app`)**: Time-aware greeting, daily focus goal progress, quick stats from real records, Today's tasks, upcoming deadlines, weekly focus chart, and Daily Standings summary.
- **Task Management (`/app/tasks`)**: Full CRUD with Today / Upcoming / Completed views, priority & status filters, subject categorization, `⌘K` / `Ctrl+K` global search, due dates/times, estimated durations, and one-click focus launch.
- **Focus Timer (`/app/focus`)**: Timestamp-accurate countdown resistant to tab throttling and refreshes, deterministic UUID session deduplication, completed & interrupted session logging, customizable intervals (default 50 / 10 / 20 min), synthesized ambient sounds, distraction counter, and fullscreen zen mode.
- **Global Daily Rankings & Friend Groups (`/app/rankings`)**: Daily global focus leaderboard with opt-in visibility toggle, friend study groups with shareable invite codes (`LOCK-XXXX`), proportional daily time comparisons, and automatic server-side leader takeover & overtake logs/notifications.
- **Progress Analytics (`/app/progress`)**: 7 / 30 / 90-day views with daily/weekly/monthly totals, consistency streak, focus-time bar chart, daily activity trend, subject distribution, and activity heatmap—100% derived from real records.
- **Profile & Settings (`/app/profile`, `/app/settings`)**: Persistent avatar uploads, editable identity, productivity defaults, Dark / Light / System themes, accent colors, 12h/24h time format, first day of week, notification toggles, JSON data export, password change, and confirmed account deletion.

## Deploy to Render (One-Click Blueprint)

Push this repository to GitHub and open **Render Dashboard → New + → Blueprint**. [`render.yaml`](./render.yaml) automatically provisions a Render PostgreSQL database (`lockin-db`) + the LOCKIN Node Web Service (`lockin`) and initializes all tables on startup.

See [`RENDER_SETUP.md`](./RENDER_SETUP.md) for full local and Render instructions.
