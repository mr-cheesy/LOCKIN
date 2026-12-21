import { Router } from 'express'
import { z } from 'zod'
import { getPool } from '../db.js'
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js'

const router = Router()

function generateInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 4; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return `LOCK-${code}`
}

function formatMins(mins: number): string {
  const safe = Math.max(0, Math.round(mins))
  if (safe < 60) return `${safe}m`
  const h = Math.floor(safe / 60)
  const m = safe % 60
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

function getTodayUtcRange(baseDate: Date = new Date()): {
  dayStart: string
  dayEnd: string
  dayKey: string
} {
  const y = baseDate.getUTCFullYear()
  const m = baseDate.getUTCMonth()
  const d = baseDate.getUTCDate()
  const start = new Date(Date.UTC(y, m, d, 0, 0, 0, 0))
  const end = new Date(Date.UTC(y, m, d + 1, 0, 0, 0, 0))
  const dayKey = start.toISOString().slice(0, 10)
  return {
    dayStart: start.toISOString(),
    dayEnd: end.toISOString(),
    dayKey,
  }
}

export interface ServerOvertakeAnnouncement {
  toastTitle: string
  toastDescription: string
  event_type: 'new_leader' | 'overtake'
}

/**
 * Runs server-side whenever a user records a focus session: checks every Study
 * Group the user belongs to + Global Daily Ranking, inserts ranking_events,
 * and creates PostgreSQL notifications for both the overtaker and overtaken peers.
 */
export async function detectAndRecordOvertakes(params: {
  userId: string
  sessionId: string
  addedSeconds: number
  startedAtIso: string
}): Promise<ServerOvertakeAnnouncement[]> {
  if (params.addedSeconds <= 0) return []
  const db = getPool()
  const { dayStart, dayEnd, dayKey } = getTodayUtcRange(new Date(params.startedAtIso))
  const announcements: ServerOvertakeAnnouncement[] = []

  const actorRes = await db.query(
    `select coalesce(nullif(trim(u.full_name), ''), 'A student') as full_name,
            coalesce(us.profile_visibility, 'private') as visibility
     from users u
     left join user_settings us on us.user_id = u.id
     where u.id = $1`,
    [params.userId],
  )
  if (actorRes.rows.length === 0) return []

  const actorName: string = actorRes.rows[0].full_name
  const isActorPublic = actorRes.rows[0].visibility === 'public'

  const totalRes = await db.query(
    `select coalesce(sum(duration_seconds), 0)::int as total_seconds
     from focus_sessions
     where user_id = $1
       and session_type = 'focus'
       and duration_seconds > 0
       and started_at >= $2
       and started_at < $3`,
    [params.userId, dayStart, dayEnd],
  )

  const newTotal: number = totalRes.rows[0]?.total_seconds ?? 0
  const prevTotal = Math.max(0, newTotal - params.addedSeconds)
  const minsStr = formatMins(newTotal / 60)

  // 1. Check every study group the user belongs to
  const groupsRes = await db.query(
    `select g.id, g.name
     from study_group_members m
     join study_groups g on g.id = m.group_id
     where m.user_id = $1`,
    [params.userId],
  )

  for (const group of groupsRes.rows as Array<{ id: string; name: string }>) {
    const membersRes = await db.query(
      `select m.user_id,
              coalesce(nullif(trim(u.full_name), ''), 'A friend') as full_name,
              coalesce(sum(fs.duration_seconds), 0)::int as sec
       from study_group_members m
       join users u on u.id = m.user_id
       left join focus_sessions fs
         on fs.user_id = m.user_id
         and fs.session_type = 'focus'
         and fs.duration_seconds > 0
         and fs.started_at >= $2
         and fs.started_at < $3
       where m.group_id = $1
         and m.user_id <> $4
       group by m.user_id, u.full_name`,
      [group.id, dayStart, dayEnd, params.userId],
    )

    const others = membersRes.rows as Array<{
      user_id: string
      full_name: string
      sec: number
    }>

    const passed = others
      .filter((o) => o.sec > 0 && o.sec >= prevTotal && o.sec < newTotal)
      .sort((a, b) => b.sec - a.sec)

    const newRank = 1 + others.filter((o) => o.sec > newTotal).length
    const prevRank = 1 + others.filter((o) => o.sec > prevTotal).length

    if (passed.length > 0) {
      const topPassed = passed[0]
      const tookLead = newRank === 1 && prevRank > 1
      const eventType = tookLead ? 'new_leader' : 'overtake'

      await db.query(
        `insert into ranking_events (
          scope, group_id, actor_user_id, overtaken_user_id,
          event_type, new_rank, daily_seconds, day_key
        ) values ('group', $1, $2, $3, $4, $5, $6, $7)`,
        [
          group.id,
          params.userId,
          topPassed.user_id,
          eventType,
          newRank,
          newTotal,
          dayKey,
        ],
      )

      // Notify overtaken friend
      await db.query(
        `insert into notifications (user_id, title, message, type, dedupe_key)
         values ($1, $2, $3, $4, $5)
         on conflict do nothing`,
        [
          topPassed.user_id,
          tookLead
            ? `New leader in ${group.name}`
            : `Overtaken in ${group.name}`,
          `${actorName} passed your daily focus time (${minsStr} today) and moved to #${newRank}.`,
          tookLead ? 'new_leader' : 'rank_overtake',
          `overtake:${group.id}:${params.sessionId}:${topPassed.user_id}`,
        ],
      )

      // Notify actor
      const selfTitle = tookLead
        ? `You lead ${group.name}!`
        : `Moved up to #${newRank} in ${group.name}`
      const selfMsg = `You passed ${topPassed.full_name} with ${minsStr} focused today (#${newRank}).`
      await db.query(
        `insert into notifications (user_id, title, message, type, dedupe_key)
         values ($1, $2, $3, $4, $5)
         on conflict do nothing`,
        [
          params.userId,
          selfTitle,
          selfMsg,
          tookLead ? 'new_leader' : 'rank_overtake',
          `overtake-self:${group.id}:${params.sessionId}`,
        ],
      )

      announcements.push({
        toastTitle: tookLead ? `New #1 Leader in ${group.name}!` : selfTitle,
        toastDescription: selfMsg,
        event_type: eventType,
      })
    } else if (newRank === 1 && prevTotal === 0) {
      await db.query(
        `insert into ranking_events (
          scope, group_id, actor_user_id, overtaken_user_id,
          event_type, new_rank, daily_seconds, day_key
        ) values ('group', $1, $2, null, 'new_leader', 1, $3, $4)`,
        [group.id, params.userId, newTotal, dayKey],
      )
    }
  }

  // 2. Check Global Daily Ranking if actor opted in
  if (isActorPublic) {
    const publicRes = await db.query(
      `select fs.user_id,
              coalesce(nullif(trim(u.full_name), ''), 'A student') as full_name,
              coalesce(sum(fs.duration_seconds), 0)::int as sec
       from focus_sessions fs
       join user_settings us on us.user_id = fs.user_id and us.profile_visibility = 'public'
       join users u on u.id = fs.user_id
       where fs.session_type = 'focus'
         and fs.duration_seconds > 0
         and fs.started_at >= $1
         and fs.started_at < $2
         and fs.user_id <> $3
       group by fs.user_id, u.full_name`,
      [dayStart, dayEnd, params.userId],
    )

    const others = publicRes.rows as Array<{
      user_id: string
      full_name: string
      sec: number
    }>
    const passed = others
      .filter((o) => o.sec >= prevTotal && o.sec < newTotal)
      .sort((a, b) => b.sec - a.sec)

    const newRank = 1 + others.filter((o) => o.sec > newTotal).length
    const prevRank = 1 + others.filter((o) => o.sec > prevTotal).length

    if (passed.length > 0) {
      const topPassed = passed[0]
      const tookLead = newRank === 1 && prevRank > 1
      const eventType = tookLead ? 'new_leader' : 'overtake'

      await db.query(
        `insert into ranking_events (
          scope, group_id, actor_user_id, overtaken_user_id,
          event_type, new_rank, daily_seconds, day_key
        ) values ('global', null, $1, $2, $3, $4, $5, $6)`,
        [
          params.userId,
          topPassed.user_id,
          eventType,
          newRank,
          newTotal,
          dayKey,
        ],
      )

      const title = tookLead
        ? 'You took #1 on Global Daily Focus!'
        : `Climbed to #${newRank} Globally`
      const msg = `You passed ${topPassed.full_name} with ${minsStr} focused today.`

      await db.query(
        `insert into notifications (user_id, title, message, type, dedupe_key)
         values ($1, $2, $3, $4, $5)
         on conflict do nothing`,
        [
          params.userId,
          title,
          msg,
          tookLead ? 'new_leader' : 'rank_overtake',
          `global-overtake:${params.sessionId}`,
        ],
      )

      announcements.push({
        toastTitle: title,
        toastDescription: msg,
        event_type: eventType,
      })
    }
  }

  return announcements
}

const createGroupSchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().max(240).optional().default(''),
})

const joinGroupSchema = z.object({
  inviteCode: z.string().trim().min(4).max(16),
})

// GET /api/rankings/global
router.get('/rankings/global', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const db = getPool()
    const { dayStart, dayEnd } = getTodayUtcRange()
    const result = await db.query(
      `with daily_totals as (
         select
           fs.user_id,
           coalesce(sum(fs.duration_seconds), 0)::int as total_seconds,
           count(*) filter (where fs.status = 'completed')::int as sessions_count,
           max(fs.ended_at) as last_session_at
         from focus_sessions fs
         where fs.session_type = 'focus'
           and fs.duration_seconds > 0
           and fs.started_at >= $1
           and fs.started_at < $2
         group by fs.user_id
       )
       select
         u.id as user_id,
         coalesce(nullif(trim(u.full_name), ''), 'Student') as full_name,
         u.username,
         u.avatar_url,
         coalesce(dt.total_seconds, 0) as total_seconds,
         coalesce(dt.sessions_count, 0) as sessions_count,
         dt.last_session_at
       from users u
       left join user_settings us on us.user_id = u.id
       left join daily_totals dt on dt.user_id = u.id
       where (
         (coalesce(us.profile_visibility, 'private') = 'public' and coalesce(dt.total_seconds, 0) > 0)
         or u.id = $3
       )
       order by coalesce(dt.total_seconds, 0) desc, dt.last_session_at asc nulls last, u.created_at asc
       limit 100`,
      [dayStart, dayEnd, req.userId],
    )

    const ranked = result.rows.map((row, idx) => ({
      ...row,
      rank: idx + 1,
      is_current_user: row.user_id === req.userId,
    }))
    res.json({ entries: ranked })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to load global rankings.',
    })
  }
})

// GET /api/rankings/events?scope=global|group&groupId=...
router.get('/rankings/events', requireAuth, async (req: AuthenticatedRequest, res) => {
  const scope = req.query.scope === 'group' ? 'group' : 'global'
  const groupId = typeof req.query.groupId === 'string' ? req.query.groupId : null

  try {
    const db = getPool()
    if (scope === 'group') {
      if (!groupId) {
        res.json({ events: [] })
        return
      }
      const memberCheck = await db.query(
        'select 1 from study_group_members where group_id = $1 and user_id = $2',
        [groupId, req.userId],
      )
      if (memberCheck.rows.length === 0) {
        res.status(403).json({ error: 'Access denied to this group.' })
        return
      }
    }

    const result = await db.query(
      `select
         e.id,
         e.scope,
         e.group_id,
         g.name as group_name,
         e.actor_user_id,
         coalesce(nullif(trim(au.full_name), ''), 'Student') as actor_name,
         e.overtaken_user_id,
         coalesce(nullif(trim(ou.full_name), ''), null) as overtaken_name,
         e.event_type,
         e.new_rank,
         e.daily_seconds,
         e.created_at
       from ranking_events e
       join users au on au.id = e.actor_user_id
       left join users ou on ou.id = e.overtaken_user_id
       left join study_groups g on g.id = e.group_id
       where e.scope = $1
         and ($1 = 'global' or e.group_id = $2)
       order by e.created_at desc
       limit 25`,
      [scope, groupId],
    )

    res.json({ events: result.rows })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to load ranking events.',
    })
  }
})

// GET /api/groups
router.get('/groups', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const db = getPool()
    const { dayStart, dayEnd } = getTodayUtcRange()

    const groupsRes = await db.query(
      `select g.*
       from study_groups g
       join study_group_members m on m.group_id = g.id
       where m.user_id = $1
       order by g.created_at desc`,
      [req.userId],
    )

    const hydrated = await Promise.all(
      groupsRes.rows.map(async (g) => {
        const membersRes = await db.query(
          `with daily_totals as (
             select
               fs.user_id,
               coalesce(sum(fs.duration_seconds), 0)::int as total_seconds,
               count(*) filter (where fs.status = 'completed')::int as sessions_count,
               max(fs.ended_at) as last_session_at
             from focus_sessions fs
             where fs.session_type = 'focus'
               and fs.duration_seconds > 0
               and fs.started_at >= $2
               and fs.started_at < $3
             group by fs.user_id
           )
           select
             m.user_id,
             coalesce(nullif(trim(u.full_name), ''), 'Student') as full_name,
             u.username,
             u.avatar_url,
             m.role,
             coalesce(dt.total_seconds, 0) as total_seconds,
             coalesce(dt.sessions_count, 0) as sessions_count,
             dt.last_session_at
           from study_group_members m
           join users u on u.id = m.user_id
           left join daily_totals dt on dt.user_id = m.user_id
           where m.group_id = $1
           order by coalesce(dt.total_seconds, 0) desc, dt.last_session_at asc nulls last, m.joined_at asc`,
          [g.id, dayStart, dayEnd],
        )

        const members = membersRes.rows.map((m, idx) => ({
          ...m,
          rank: idx + 1,
          is_current_user: m.user_id === req.userId,
        }))

        const leader =
          members.length > 0 && members[0].total_seconds > 0
            ? members[0]
            : null

        return {
          ...g,
          member_count: members.length,
          members,
          leader,
          my_role: g.created_by === req.userId ? 'owner' : 'member',
        }
      }),
    )

    res.json({ groups: hydrated })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to load groups.',
    })
  }
})

// POST /api/groups
router.post('/groups', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = createGroupSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid group details.' })
    return
  }

  try {
    const db = getPool()
    const inviteCode = generateInviteCode()
    const createdRes = await db.query(
      `insert into study_groups (name, description, invite_code, created_by)
       values ($1, $2, $3, $4)
       returning id, name, invite_code`,
      [parsed.data.name, parsed.data.description, inviteCode, req.userId],
    )
    const created = createdRes.rows[0]

    await db.query(
      `insert into study_group_members (group_id, user_id, role)
       values ($1, $2, 'owner')`,
      [created.id, req.userId],
    )

    res.status(201).json(created)
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to create group.',
    })
  }
})

// POST /api/groups/join
router.post('/groups/join', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = joinGroupSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid invite code.' })
    return
  }

  try {
    const db = getPool()
    const code = parsed.data.inviteCode.toUpperCase()
    const found = await db.query(
      'select id, name from study_groups where upper(invite_code) = $1 limit 1',
      [code],
    )

    if (found.rows.length === 0) {
      res.status(404).json({ error: `No group found with invite code "${code}".` })
      return
    }

    const group = found.rows[0]
    await db.query(
      `insert into study_group_members (group_id, user_id, role)
       values ($1, $2, 'member')
       on conflict (group_id, user_id) do nothing`,
      [group.id, req.userId],
    )

    res.json(group)
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to join group.',
    })
  }
})

// POST /api/groups/:id/leave
router.post('/groups/:id/leave', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const db = getPool()
    await db.query(
      'delete from study_group_members where group_id = $1 and user_id = $2',
      [req.params.id, req.userId],
    )
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to leave group.',
    })
  }
})

// DELETE /api/groups/:id
router.delete('/groups/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const db = getPool()
    await db.query(
      'delete from study_groups where id = $1 and created_by = $2',
      [req.params.id, req.userId],
    )
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to delete group.',
    })
  }
})

export default router
