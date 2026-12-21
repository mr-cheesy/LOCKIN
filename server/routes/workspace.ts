import { Router } from 'express'
import { z } from 'zod'
import { getPool } from '../db.js'
import {
  optionalAuth,
  requireAuth,
  type AuthenticatedRequest,
} from '../middleware/auth.js'
import { detectAndRecordOvertakes } from './rankings.js'

const router = Router()

// ============================================================================
// PROFILE
// ============================================================================
const profilePatchSchema = z.object({
  full_name: z.string().trim().min(1).max(80).optional(),
  username: z
    .string()
    .trim()
    .nullable()
    .optional()
    .refine(
      (v) =>
        v === undefined ||
        v === null ||
        v === '' ||
        (v.length >= 3 && v.length <= 30 && /^[a-z0-9_.-]+$/i.test(v)),
      'Invalid username format.',
    ),
  bio: z.string().max(300).optional(),
  avatar_url: z.string().max(3_000_000).nullable().optional(),
})

router.get('/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const db = getPool()
    const result = await db.query(
      `select id, full_name, username, bio, avatar_url, created_at, updated_at
       from users where id = $1 limit 1`,
      [req.userId],
    )
    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Profile not found.' })
      return
    }
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Error' })
  }
})

router.patch('/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = profilePatchSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile fields.' })
    return
  }

  try {
    const db = getPool()
    const fields: string[] = []
    const values: unknown[] = []
    let idx = 1

    if (parsed.data.full_name !== undefined) {
      fields.push(`full_name = $${idx++}`)
      values.push(parsed.data.full_name)
    }
    if (parsed.data.username !== undefined) {
      fields.push(`username = $${idx++}`)
      values.push(parsed.data.username ? parsed.data.username.toLowerCase() : null)
    }
    if (parsed.data.bio !== undefined) {
      fields.push(`bio = $${idx++}`)
      values.push(parsed.data.bio)
    }
    if (parsed.data.avatar_url !== undefined) {
      fields.push(`avatar_url = $${idx++}`)
      values.push(parsed.data.avatar_url)
    }

    if (fields.length === 0) {
      const current = await db.query(
        'select id, full_name, username, bio, avatar_url, created_at, updated_at from users where id = $1',
        [req.userId],
      )
      res.json(current.rows[0])
      return
    }

    values.push(req.userId)
    const updated = await db.query(
      `update users set ${fields.join(', ')} where id = $${idx}
       returning id, full_name, username, bio, avatar_url, created_at, updated_at`,
      values,
    )
    res.json(updated.rows[0])
  } catch (err: unknown) {
    const pgCode = (err as { code?: string })?.code
    if (pgCode === '23505') {
      res.status(409).json({
        error: 'That username is already taken. Please choose another.',
      })
      return
    }
    res.status(500).json({ error: err instanceof Error ? err.message : 'Update failed.' })
  }
})

// ============================================================================
// USER SETTINGS
// ============================================================================
const settingsPatchSchema = z.object({
  theme: z.enum(['dark', 'light', 'system']).optional(),
  accent_color: z.enum(['lime', 'sky', 'amber', 'coral', 'violet']).optional(),
  daily_focus_goal: z.number().int().min(15).max(960).optional(),
  focus_duration: z.number().int().min(5).max(180).optional(),
  short_break_duration: z.number().int().min(1).max(60).optional(),
  long_break_duration: z.number().int().min(5).max(90).optional(),
  default_task_priority: z.enum(['low', 'medium', 'high']).optional(),
  language: z.string().max(16).optional(),
  time_format: z.enum(['12h', '24h']).optional(),
  first_day_of_week: z.enum(['monday', 'sunday']).optional(),
  timezone: z.string().max(80).optional(),
  auto_start_breaks: z.boolean().optional(),
  sound_enabled: z.boolean().optional(),
  profile_visibility: z.enum(['private', 'public']).optional(),
  analytics_enabled: z.boolean().optional(),
  notification_preferences: z
    .object({
      task_reminders: z.boolean(),
      focus_completion: z.boolean(),
      daily_reminders: z.boolean(),
      weekly_summary: z.boolean(),
    })
    .partial()
    .optional(),
})

router.get('/settings', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const db = getPool()
    let result = await db.query(
      'select * from user_settings where user_id = $1 limit 1',
      [req.userId],
    )
    if (result.rows.length === 0) {
      result = await db.query(
        'insert into user_settings (user_id) values ($1) returning *',
        [req.userId],
      )
    }
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Error' })
  }
})

router.patch('/settings', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = settingsPatchSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid settings.' })
    return
  }

  try {
    const db = getPool()
    const data = parsed.data
    const fields: string[] = []
    const values: unknown[] = []
    let idx = 1

    const scalarKeys = [
      'theme',
      'accent_color',
      'daily_focus_goal',
      'focus_duration',
      'short_break_duration',
      'long_break_duration',
      'default_task_priority',
      'language',
      'time_format',
      'first_day_of_week',
      'timezone',
      'auto_start_breaks',
      'sound_enabled',
      'profile_visibility',
      'analytics_enabled',
    ] as const

    for (const key of scalarKeys) {
      if (data[key] !== undefined) {
        fields.push(`${key} = $${idx++}`)
        values.push(data[key])
      }
    }

    if (data.notification_preferences !== undefined) {
      fields.push(
        `notification_preferences = notification_preferences || $${idx++}::jsonb`,
      )
      values.push(JSON.stringify(data.notification_preferences))
    }

    if (fields.length === 0) {
      const current = await db.query(
        'select * from user_settings where user_id = $1',
        [req.userId],
      )
      res.json(current.rows[0])
      return
    }

    values.push(req.userId)
    const updated = await db.query(
      `update user_settings set ${fields.join(', ')} where user_id = $${idx} returning *`,
      values,
    )
    res.json(updated.rows[0])
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Update failed.' })
  }
})

// ============================================================================
// TASKS
// ============================================================================
const createTaskSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional().default(''),
  subject: z.string().trim().max(60).optional().default('General'),
  priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
  status: z.enum(['pending', 'in_progress', 'completed']).optional().default('pending'),
  due_date: z.string().nullable().optional().default(null),
  estimated_duration: z.number().int().min(1).max(1440).nullable().optional().default(null),
})

const updateTaskSchema = createTaskSchema.partial().extend({
  completed_at: z.string().nullable().optional(),
})

router.get('/tasks', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const db = getPool()
    const result = await db.query(
      'select * from tasks where user_id = $1 order by created_at desc',
      [req.userId],
    )
    res.json({ tasks: result.rows })
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Error' })
  }
})

router.post('/tasks', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = createTaskSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid task.' })
    return
  }

  try {
    const db = getPool()
    const d = parsed.data
    const completedAt = d.status === 'completed' ? new Date().toISOString() : null
    const result = await db.query(
      `insert into tasks (
        user_id, title, description, subject, priority, status, due_date, estimated_duration, completed_at
      ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      returning *`,
      [
        req.userId,
        d.title,
        d.description,
        d.subject || 'General',
        d.priority,
        d.status,
        d.due_date,
        d.estimated_duration,
        completedAt,
      ],
    )
    res.status(201).json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Error' })
  }
})

router.patch('/tasks/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = updateTaskSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update.' })
    return
  }

  try {
    const db = getPool()
    const d = { ...parsed.data }
    if (d.status === 'completed' && d.completed_at === undefined) {
      d.completed_at = new Date().toISOString()
    } else if (d.status && d.status !== 'completed') {
      d.completed_at = null
    }

    const fields: string[] = []
    const values: unknown[] = []
    let idx = 1

    const keys = [
      'title',
      'description',
      'subject',
      'priority',
      'status',
      'due_date',
      'estimated_duration',
      'completed_at',
    ] as const

    for (const k of keys) {
      if (d[k] !== undefined) {
        fields.push(`${k} = $${idx++}`)
        values.push(d[k])
      }
    }

    if (fields.length === 0) {
      res.status(400).json({ error: 'No fields to update.' })
      return
    }

    values.push(req.params.id, req.userId)
    const result = await db.query(
      `update tasks set ${fields.join(', ')} where id = $${idx++} and user_id = $${idx} returning *`,
      values,
    )
    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Task not found.' })
      return
    }
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Error' })
  }
})

router.delete('/tasks/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const db = getPool()
    await db.query('delete from tasks where id = $1 and user_id = $2', [
      req.params.id,
      req.userId,
    ])
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Error' })
  }
})

// ============================================================================
// FOCUS SESSIONS
// ============================================================================
const createSessionSchema = z.object({
  id: z.string().uuid(),
  task_id: z.string().uuid().nullable().optional().default(null),
  session_type: z.enum(['focus', 'short_break', 'long_break']),
  started_at: z.string(),
  ended_at: z.string(),
  duration_seconds: z.number().int().min(0).max(86400),
  status: z.enum(['completed', 'interrupted']),
  distractions_count: z.number().int().min(0).optional().default(0),
})

router.get(
  '/focus-sessions',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const db = getPool()
      const result = await db.query(
        'select * from focus_sessions where user_id = $1 order by started_at desc',
        [req.userId],
      )
      res.json({ sessions: result.rows })
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Error' })
    }
  },
)

router.post(
  '/focus-sessions',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    const parsed = createSessionSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid session.' })
      return
    }

    try {
      const db = getPool()
      const d = parsed.data
      const inserted = await db.query(
        `insert into focus_sessions (
          id, user_id, task_id, session_type, started_at, ended_at, duration_seconds, status, distractions_count
        ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        on conflict (id) do nothing
        returning *`,
        [
          d.id,
          req.userId,
          d.task_id,
          d.session_type,
          d.started_at,
          d.ended_at,
          d.duration_seconds,
          d.status,
          d.distractions_count,
        ],
      )

      let sessionRow = inserted.rows[0]
      let announcements: Awaited<ReturnType<typeof detectAndRecordOvertakes>> = []

      if (sessionRow && d.session_type === 'focus' && d.duration_seconds > 0) {
        announcements = await detectAndRecordOvertakes({
          userId: req.userId!,
          sessionId: d.id,
          addedSeconds: d.duration_seconds,
          startedAtIso: d.started_at,
        })
      } else if (!sessionRow) {
        const existing = await db.query(
          'select * from focus_sessions where id = $1 and user_id = $2',
          [d.id, req.userId],
        )
        sessionRow = existing.rows[0]
      }

      res.status(201).json({ session: sessionRow, announcements })
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Error' })
    }
  },
)

// ============================================================================
// NOTIFICATIONS
// ============================================================================
const createNotificationSchema = z.object({
  title: z.string().trim().min(1).max(160),
  message: z.string().max(600),
  type: z.enum([
    'task_reminder',
    'focus_completed',
    'weekly_summary',
    'rank_overtake',
    'new_leader',
    'system',
  ]),
  dedupe_key: z.string().nullable().optional().default(null),
})

router.get(
  '/notifications',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const db = getPool()
      const result = await db.query(
        'select * from notifications where user_id = $1 order by created_at desc limit 100',
        [req.userId],
      )
      res.json({ notifications: result.rows })
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Error' })
    }
  },
)

router.post(
  '/notifications',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    const parsed = createNotificationSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid notification.' })
      return
    }

    try {
      const db = getPool()
      const d = parsed.data
      const result = await db.query(
        `insert into notifications (user_id, title, message, type, dedupe_key)
         values ($1, $2, $3, $4, $5)
         on conflict do nothing
         returning *`,
        [req.userId, d.title, d.message, d.type, d.dedupe_key],
      )
      res.status(201).json({ notification: result.rows[0] || null })
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Error' })
    }
  },
)

router.patch(
  '/notifications/:id/read',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const db = getPool()
      await db.query(
        'update notifications set is_read = true where id = $1 and user_id = $2',
        [req.params.id, req.userId],
      )
      res.json({ ok: true })
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Error' })
    }
  },
)

router.post(
  '/notifications/read-all',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const db = getPool()
      await db.query(
        'update notifications set is_read = true where user_id = $1 and is_read = false',
        [req.userId],
      )
      res.json({ ok: true })
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Error' })
    }
  },
)

router.delete(
  '/notifications',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const db = getPool()
      await db.query('delete from notifications where user_id = $1', [req.userId])
      res.json({ ok: true })
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Error' })
    }
  },
)

// ============================================================================
// DATA EXPORT & PUBLIC CONTACT FORM
// ============================================================================
router.get(
  '/account/export',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const db = getPool()
      const [userRes, settingsRes, tasksRes, sessionsRes, notifsRes] =
        await Promise.all([
          db.query(
            'select id, email, full_name, username, bio, avatar_url, created_at, updated_at from users where id = $1',
            [req.userId],
          ),
          db.query('select * from user_settings where user_id = $1', [
            req.userId,
          ]),
          db.query(
            'select * from tasks where user_id = $1 order by created_at desc',
            [req.userId],
          ),
          db.query(
            'select * from focus_sessions where user_id = $1 order by started_at desc',
            [req.userId],
          ),
          db.query(
            'select * from notifications where user_id = $1 order by created_at desc',
            [req.userId],
          ),
        ])

      res.json({
        exported_at: new Date().toISOString(),
        source: 'lockin-render-postgres',
        profile: userRes.rows[0] || null,
        settings: settingsRes.rows[0] || null,
        tasks: tasksRes.rows,
        focus_sessions: sessionsRes.rows,
        notifications: notifsRes.rows,
      })
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Error' })
    }
  },
)

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  subject: z.string().trim().min(3).max(200),
  message: z.string().trim().min(10).max(4000),
})

router.post(
  '/contact',
  optionalAuth,
  async (req: AuthenticatedRequest, res) => {
    const parsed = contactSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please check your message fields.',
      })
      return
    }

    try {
      const db = getPool()
      const d = parsed.data
      await db.query(
        `insert into contact_submissions (user_id, name, email, subject, message)
         values ($1, $2, $3, $4, $5)`,
        [req.userId || null, d.name, d.email, d.subject, d.message],
      )
      res.status(201).json({ ok: true })
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Error' })
    }
  },
)

export default router
