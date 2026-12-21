import crypto from 'node:crypto'
import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { getPool } from '../db.js'
import {
  requireAuth,
  signAuthToken,
  type AuthenticatedRequest,
} from '../middleware/auth.js'

const router = Router()

const signupSchema = z.object({
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  email: z.string().trim().email('Valid email required.').max(254),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128)
    .regex(/[A-Za-z]/, 'Include at least one letter.')
    .regex(/[0-9]/, 'Include at least one number.'),
})

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
})

const changePasswordSchema = z.object({
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128)
    .regex(/[A-Za-z]/, 'Include at least one letter.')
    .regex(/[0-9]/, 'Include at least one number.'),
})

const forgotPasswordSchema = z.object({
  email: z.string().trim().email(),
})

const resetPasswordSchema = z.object({
  token: z.string().trim().min(10),
  newPassword: z
    .string()
    .min(8)
    .max(128)
    .regex(/[A-Za-z]/)
    .regex(/[0-9]/),
})

function formatUserPayload(userRow: Record<string, unknown>, settingsRow: Record<string, unknown>) {
  return {
    user: {
      id: userRow.id,
      email: userRow.email,
      provider: 'email',
      emailConfirmed: Boolean(userRow.email_verified),
      createdAt: userRow.created_at,
    },
    profile: {
      id: userRow.id,
      full_name: userRow.full_name,
      username: userRow.username,
      bio: userRow.bio,
      avatar_url: userRow.avatar_url,
      created_at: userRow.created_at,
      updated_at: userRow.updated_at,
    },
    settings: settingsRow,
  }
}

router.post('/signup', async (req, res) => {
  const parsed = signupSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid signup input.' })
    return
  }

  try {
    const db = getPool()
    const email = parsed.data.email.toLowerCase()
    const existing = await db.query('select id from users where lower(email) = $1', [email])
    if (existing.rows.length > 0) {
      res.status(409).json({ error: 'An account with this email already exists.' })
      return
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12)
    const userRes = await db.query(
      `insert into users (email, password_hash, full_name)
       values ($1, $2, $3)
       returning id, email, full_name, username, bio, avatar_url, email_verified, created_at, updated_at`,
      [email, passwordHash, parsed.data.fullName],
    )
    const userRow = userRes.rows[0]

    const settingsRes = await db.query(
      `insert into user_settings (user_id)
       values ($1)
       returning *`,
      [userRow.id],
    )

    const token = signAuthToken({ userId: userRow.id, email: userRow.email })
    res.status(201).json({
      token,
      ...formatUserPayload(userRow, settingsRes.rows[0]),
    })
  } catch (err) {
    console.error('Signup error:', err)
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to create account.',
    })
  }
})

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid email and password.' })
    return
  }

  try {
    const db = getPool()
    const email = parsed.data.email.toLowerCase()
    const userRes = await db.query(
      `select id, email, password_hash, full_name, username, bio, avatar_url, email_verified, created_at, updated_at
       from users where lower(email) = $1 limit 1`,
      [email],
    )

    if (userRes.rows.length === 0) {
      res.status(401).json({ error: 'Invalid email address or password.' })
      return
    }

    const userRow = userRes.rows[0]
    const valid = await bcrypt.compare(parsed.data.password, userRow.password_hash)
    if (!valid) {
      res.status(401).json({ error: 'Invalid email address or password.' })
      return
    }

    let settingsRes = await db.query(
      'select * from user_settings where user_id = $1 limit 1',
      [userRow.id],
    )
    if (settingsRes.rows.length === 0) {
      settingsRes = await db.query(
        'insert into user_settings (user_id) values ($1) returning *',
        [userRow.id],
      )
    }

    const token = signAuthToken({ userId: userRow.id, email: userRow.email })
    res.json({
      token,
      ...formatUserPayload(userRow, settingsRes.rows[0]),
    })
  } catch (err) {
    console.error('Login error:', err)
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to sign in.',
    })
  }
})

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const db = getPool()
    const userRes = await db.query(
      `select id, email, full_name, username, bio, avatar_url, email_verified, created_at, updated_at
       from users where id = $1 limit 1`,
      [req.userId],
    )

    if (userRes.rows.length === 0) {
      res.status(401).json({ error: 'Account no longer exists.' })
      return
    }

    let settingsRes = await db.query(
      'select * from user_settings where user_id = $1 limit 1',
      [req.userId],
    )
    if (settingsRes.rows.length === 0) {
      settingsRes = await db.query(
        'insert into user_settings (user_id) values ($1) returning *',
        [req.userId],
      )
    }

    res.json(formatUserPayload(userRes.rows[0], settingsRes.rows[0]))
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to load account.',
    })
  }
})

router.post(
  '/change-password',
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    const parsed = changePasswordSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password.' })
      return
    }

    try {
      const db = getPool()
      const hash = await bcrypt.hash(parsed.data.newPassword, 12)
      await db.query('update users set password_hash = $1 where id = $2', [
        hash,
        req.userId,
      ])
      res.json({ ok: true })
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to update password.',
      })
    }
  },
)

router.post('/forgot-password', async (req, res) => {
  const parsed = forgotPasswordSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid email address.' })
    return
  }

  try {
    const db = getPool()
    const email = parsed.data.email.toLowerCase()
    const userRes = await db.query('select id from users where lower(email) = $1', [
      email,
    ])

    if (userRes.rows.length > 0) {
      const rawToken = crypto.randomBytes(24).toString('hex')
      const tokenHash = crypto
        .createHash('sha256')
        .update(rawToken)
        .digest('hex')
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString()

      await db.query(
        'update users set reset_token_hash = $1, reset_token_expires_at = $2 where id = $3',
        [tokenHash, expiresAt, userRes.rows[0].id],
      )
    }

    // Honest response: no external SMTP is pre-configured by default on Render
    res.json({
      ok: true,
      emailDelivered: false,
      message:
        'A password reset token has been generated. Note: outgoing reset emails require connecting an SMTP provider (such as Resend or Postmark) in server/routes/auth.ts.',
    })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to process reset request.',
    })
  }
})

router.post('/reset-password', async (req, res) => {
  const parsed = resetPasswordSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid reset token or weak password.' })
    return
  }

  try {
    const db = getPool()
    const tokenHash = crypto
      .createHash('sha256')
      .update(parsed.data.token)
      .digest('hex')

    const userRes = await db.query(
      `select id from users
       where reset_token_hash = $1
         and reset_token_expires_at > timezone('utc', now())
       limit 1`,
      [tokenHash],
    )

    if (userRes.rows.length === 0) {
      res.status(400).json({ error: 'Reset token is invalid or has expired.' })
      return
    }

    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12)
    await db.query(
      `update users
       set password_hash = $1, reset_token_hash = null, reset_token_expires_at = null
       where id = $2`,
      [passwordHash, userRes.rows[0].id],
    )

    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to reset password.',
    })
  }
})

router.delete('/account', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const db = getPool()
    await db.query('delete from users where id = $1', [req.userId])
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to delete account.',
    })
  }
})

export default router
