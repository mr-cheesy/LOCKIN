import { isSameDay, parseISO } from 'date-fns'
import { apiFetch } from '@/lib/api'
import {
  DEMO_USER_ID,
  loadDemoDatabase,
  saveDemoDatabase,
  type DemoStudyGroup,
} from '@/services/demoStore'
import type {
  CreateGroupInput,
  FocusSession,
  NotificationType,
  Profile,
  RankingEntry,
  RankingEvent,
  StudyGroup,
} from '@/types/database'
import { formatMinutes, generateUuid } from '@/utils/formatters'

function generateInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 4; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return `LOCK-${code}`
}

export function getUserTodayFocusStats(sessions: FocusSession[]): {
  totalSeconds: number
  sessionsCount: number
  lastSessionAt: string | null
} {
  const today = new Date()
  let totalSeconds = 0
  let sessionsCount = 0
  let lastSessionAt: string | null = null

  for (const s of sessions) {
    if (
      s.session_type === 'focus' &&
      s.duration_seconds > 0 &&
      isSameDay(parseISO(s.started_at), today)
    ) {
      totalSeconds += s.duration_seconds
      if (s.status === 'completed') sessionsCount += 1
      if (!lastSessionAt || s.ended_at > lastSessionAt) {
        lastSessionAt = s.ended_at
      }
    }
  }

  return { totalSeconds, sessionsCount, lastSessionAt }
}

function rankEntries(
  rows: Array<Omit<RankingEntry, 'rank'>>,
  currentUserId: string,
): RankingEntry[] {
  const sorted = [...rows].sort((a, b) => {
    if (b.total_seconds !== a.total_seconds) {
      return b.total_seconds - a.total_seconds
    }
    if (a.last_session_at && b.last_session_at) {
      return a.last_session_at.localeCompare(b.last_session_at)
    }
    return a.full_name.localeCompare(b.full_name)
  })

  return sorted.map((row, idx) => ({
    ...row,
    rank: idx + 1,
    is_current_user: row.user_id === currentUserId,
  }))
}

export interface DetectedOvertakeAnnouncement {
  event: RankingEvent
  toastTitle: string
  toastDescription: string
  notification: {
    title: string
    message: string
    type: NotificationType
    dedupe_key: string
  }
}

export const rankingsService = {
  async getGlobalDailyRankings(
    userId: string,
    profile: Profile | null,
    sessions: FocusSession[],
    isDemoMode: boolean,
  ): Promise<RankingEntry[]> {
    if (isDemoMode) {
      const dbLocal = loadDemoDatabase()
      const myStats = getUserTodayFocusStats(sessions)

      const rows: Array<Omit<RankingEntry, 'rank'>> = dbLocal.demo_peers
        .filter((p) => p.is_global_public && p.daily_seconds > 0)
        .map((p) => ({
          user_id: p.id,
          full_name: p.full_name,
          username: p.username,
          avatar_url: p.avatar_url,
          total_seconds: p.daily_seconds,
          sessions_count: p.sessions_count,
          last_session_at: p.last_session_at,
        }))

      rows.push({
        user_id: userId,
        full_name: profile?.full_name || dbLocal.profile.full_name || 'You',
        username: profile?.username ?? dbLocal.profile.username,
        avatar_url: profile?.avatar_url ?? dbLocal.profile.avatar_url,
        total_seconds: myStats.totalSeconds,
        sessions_count: myStats.sessionsCount,
        last_session_at: myStats.lastSessionAt,
      })

      return rankEntries(rows, userId)
    }

    const res = await apiFetch<{ entries: RankingEntry[] }>(
      '/api/rankings/global',
    )
    return res.entries
  },

  async listGroups(
    userId: string,
    profile: Profile | null,
    sessions: FocusSession[],
    isDemoMode: boolean,
  ): Promise<StudyGroup[]> {
    if (isDemoMode) {
      const dbLocal = loadDemoDatabase()
      const myStats = getUserTodayFocusStats(sessions)
      const peerMap = new Map(dbLocal.demo_peers.map((p) => [p.id, p]))

      const joinedGroups = dbLocal.study_groups.filter((g) =>
        g.member_ids.includes(userId),
      )

      return joinedGroups.map((g) => {
        const memberRows: Array<Omit<RankingEntry, 'rank'>> = []
        for (const memberId of g.member_ids) {
          if (memberId === userId) {
            memberRows.push({
              user_id: userId,
              full_name:
                profile?.full_name || dbLocal.profile.full_name || 'You',
              username: profile?.username ?? dbLocal.profile.username,
              avatar_url: profile?.avatar_url ?? dbLocal.profile.avatar_url,
              total_seconds: myStats.totalSeconds,
              sessions_count: myStats.sessionsCount,
              last_session_at: myStats.lastSessionAt,
              role: g.created_by === userId ? 'owner' : 'member',
            })
          } else {
            const peer = peerMap.get(memberId)
            if (peer) {
              memberRows.push({
                user_id: peer.id,
                full_name: peer.full_name,
                username: peer.username,
                avatar_url: peer.avatar_url,
                total_seconds: peer.daily_seconds,
                sessions_count: peer.sessions_count,
                last_session_at: peer.last_session_at,
                role: g.created_by === peer.id ? 'owner' : 'member',
              })
            }
          }
        }

        const rankedMembers = rankEntries(memberRows, userId)
        const leader =
          rankedMembers.length > 0 && rankedMembers[0].total_seconds > 0
            ? rankedMembers[0]
            : null

        return {
          id: g.id,
          name: g.name,
          description: g.description,
          invite_code: g.invite_code,
          created_by: g.created_by,
          created_at: g.created_at,
          updated_at: g.updated_at,
          member_count: rankedMembers.length,
          members: rankedMembers,
          leader,
          my_role: g.created_by === userId ? 'owner' : 'member',
        }
      })
    }

    const res = await apiFetch<{ groups: StudyGroup[] }>('/api/groups')
    return res.groups
  },

  async createGroup(
    userId: string,
    input: CreateGroupInput,
    isDemoMode: boolean,
  ): Promise<{ id: string; invite_code: string; name: string }> {
    if (isDemoMode) {
      const dbLocal = loadDemoDatabase()
      const now = new Date().toISOString()
      const newGroup: DemoStudyGroup = {
        id: generateUuid(),
        name: input.name.trim(),
        description: (input.description || '').trim(),
        invite_code: generateInviteCode(),
        created_by: userId,
        created_at: now,
        updated_at: now,
        member_ids: [userId],
      }
      dbLocal.study_groups = [newGroup, ...dbLocal.study_groups]
      saveDemoDatabase(dbLocal)
      return {
        id: newGroup.id,
        invite_code: newGroup.invite_code,
        name: newGroup.name,
      }
    }

    return apiFetch<{ id: string; invite_code: string; name: string }>(
      '/api/groups',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    )
  },

  async joinGroupByCode(
    userId: string,
    inviteCode: string,
    isDemoMode: boolean,
  ): Promise<{ id: string; name: string }> {
    const normalized = inviteCode.trim().toUpperCase()
    if (!normalized) {
      throw new Error('Enter an invite code to join a group.')
    }

    if (isDemoMode) {
      const dbLocal = loadDemoDatabase()
      const found = dbLocal.study_groups.find(
        (g) => g.invite_code.toUpperCase() === normalized,
      )
      if (!found) {
        throw new Error(
          `No group found for code "${normalized}". Try "LOCK-DEMO" in Demo Mode.`,
        )
      }
      if (!found.member_ids.includes(userId)) {
        found.member_ids = [...found.member_ids, userId]
        found.updated_at = new Date().toISOString()
        saveDemoDatabase(dbLocal)
      }
      return { id: found.id, name: found.name }
    }

    return apiFetch<{ id: string; name: string }>('/api/groups/join', {
      method: 'POST',
      body: JSON.stringify({ inviteCode: normalized }),
    })
  },

  async leaveGroup(
    userId: string,
    groupId: string,
    isDemoMode: boolean,
  ): Promise<void> {
    if (isDemoMode) {
      const dbLocal = loadDemoDatabase()
      dbLocal.study_groups = dbLocal.study_groups.map((g) =>
        g.id === groupId
          ? { ...g, member_ids: g.member_ids.filter((m) => m !== userId) }
          : g,
      )
      saveDemoDatabase(dbLocal)
      return
    }

    await apiFetch(`/api/groups/${groupId}/leave`, { method: 'POST' })
  },

  async deleteGroup(
    userId: string,
    groupId: string,
    isDemoMode: boolean,
  ): Promise<void> {
    if (isDemoMode) {
      const dbLocal = loadDemoDatabase()
      dbLocal.study_groups = dbLocal.study_groups.filter(
        (g) => !(g.id === groupId && g.created_by === userId),
      )
      dbLocal.ranking_events = dbLocal.ranking_events.filter(
        (e) => e.group_id !== groupId,
      )
      saveDemoDatabase(dbLocal)
      return
    }

    await apiFetch(`/api/groups/${groupId}`, { method: 'DELETE' })
  },

  async getRankingEvents(
    scope: 'global' | 'group',
    groupId: string | null,
    isDemoMode: boolean,
  ): Promise<RankingEvent[]> {
    if (isDemoMode) {
      const dbLocal = loadDemoDatabase()
      return dbLocal.ranking_events
        .filter((e) =>
          scope === 'global'
            ? e.scope === 'global'
            : e.scope === 'group' && e.group_id === groupId,
        )
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 25)
    }

    const qs = new URLSearchParams({ scope })
    if (groupId) qs.set('groupId', groupId)
    const res = await apiFetch<{ events: RankingEvent[] }>(
      `/api/rankings/events?${qs.toString()}`,
    )
    return res.events
  },

  evaluateDemoUserOvertakes(params: {
    userId: string
    actorName: string
    prevTodaySeconds: number
    newTodaySeconds: number
    sessionId: string
  }): DetectedOvertakeAnnouncement[] {
    if (params.newTodaySeconds <= params.prevTodaySeconds) return []
    const dbLocal = loadDemoDatabase()
    const announcements: DetectedOvertakeAnnouncement[] = []
    const nowIso = new Date().toISOString()
    const peerMap = new Map(dbLocal.demo_peers.map((p) => [p.id, p]))

    const myGroups = dbLocal.study_groups.filter((g) =>
      g.member_ids.includes(params.userId),
    )

    for (const group of myGroups) {
      const others = group.member_ids
        .filter((id) => id !== params.userId)
        .map((id) => peerMap.get(id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))

      const passedPeers = others
        .filter(
          (p) =>
            p.daily_seconds > 0 &&
            p.daily_seconds >= params.prevTodaySeconds &&
            p.daily_seconds < params.newTodaySeconds,
        )
        .sort((a, b) => b.daily_seconds - a.daily_seconds)

      const newRank =
        1 +
        others.filter((p) => p.daily_seconds > params.newTodaySeconds).length
      const prevRank =
        1 +
        others.filter((p) => p.daily_seconds > params.prevTodaySeconds).length

      if (passedPeers.length > 0) {
        const topPassed = passedPeers[0]
        const tookLead = newRank === 1 && prevRank > 1
        const event: RankingEvent = {
          id: generateUuid(),
          scope: 'group',
          group_id: group.id,
          group_name: group.name,
          actor_user_id: params.userId,
          actor_name: params.actorName,
          overtaken_user_id: topPassed.id,
          overtaken_name: topPassed.full_name,
          event_type: tookLead ? 'new_leader' : 'overtake',
          new_rank: newRank,
          daily_seconds: params.newTodaySeconds,
          created_at: nowIso,
        }
        dbLocal.ranking_events = [event, ...dbLocal.ranking_events]

        const minsStr = formatMinutes(Math.round(params.newTodaySeconds / 60))
        announcements.push({
          event,
          toastTitle: tookLead
            ? `New #1 Leader in ${group.name}!`
            : `Moved up to #${newRank} in ${group.name}`,
          toastDescription: `You passed ${topPassed.full_name} with ${minsStr} focused today.`,
          notification: {
            title: tookLead
              ? `You lead ${group.name}!`
              : `Overtake in ${group.name}`,
            message: `You passed ${topPassed.full_name} with ${minsStr} focused today (#${newRank}).`,
            type: tookLead ? 'new_leader' : 'rank_overtake',
            dedupe_key: `demo-overtake:${group.id}:${params.sessionId}`,
          },
        })
      }
    }

    const publicPeers = dbLocal.demo_peers.filter((p) => p.is_global_public)
    const passedGlobal = publicPeers
      .filter(
        (p) =>
          p.daily_seconds > 0 &&
          p.daily_seconds >= params.prevTodaySeconds &&
          p.daily_seconds < params.newTodaySeconds,
      )
      .sort((a, b) => b.daily_seconds - a.daily_seconds)

    const newGlobalRank =
      1 +
      publicPeers.filter((p) => p.daily_seconds > params.newTodaySeconds).length
    const prevGlobalRank =
      1 +
      publicPeers.filter((p) => p.daily_seconds > params.prevTodaySeconds)
        .length

    if (passedGlobal.length > 0) {
      const topPassed = passedGlobal[0]
      const tookLead = newGlobalRank === 1 && prevGlobalRank > 1
      const event: RankingEvent = {
        id: generateUuid(),
        scope: 'global',
        group_id: null,
        group_name: null,
        actor_user_id: params.userId,
        actor_name: params.actorName,
        overtaken_user_id: topPassed.id,
        overtaken_name: topPassed.full_name,
        event_type: tookLead ? 'new_leader' : 'overtake',
        new_rank: newGlobalRank,
        daily_seconds: params.newTodaySeconds,
        created_at: nowIso,
      }
      dbLocal.ranking_events = [event, ...dbLocal.ranking_events]

      const minsStr = formatMinutes(Math.round(params.newTodaySeconds / 60))
      announcements.push({
        event,
        toastTitle: tookLead
          ? 'You took #1 on Global Daily Focus!'
          : `Climbed to #${newGlobalRank} Globally`,
        toastDescription: `You passed ${topPassed.full_name} (${minsStr} today).`,
        notification: {
          title: tookLead
            ? 'New Global Daily Leader!'
            : `Ranked #${newGlobalRank} on Global Daily Focus`,
          message: `You passed ${topPassed.full_name} with ${minsStr} focused today.`,
          type: tookLead ? 'new_leader' : 'rank_overtake',
          dedupe_key: `demo-global:${params.sessionId}`,
        },
      })
    }

    if (announcements.length > 0) {
      saveDemoDatabase(dbLocal)
    }

    return announcements
  },

  simulateDemoFriendFocus(params: {
    groupId: string
    userId: string
    userName: string
    userTodaySeconds: number
    addedMinutes: number
  }): {
    friendName: string
    newFriendSeconds: number
    announcements: DetectedOvertakeAnnouncement[]
  } | null {
    const dbLocal = loadDemoDatabase()
    const group = dbLocal.study_groups.find((g) => g.id === params.groupId)
    if (!group) return null

    const peerIdsInGroup = group.member_ids.filter((id) => id !== params.userId)
    const peersInGroup = dbLocal.demo_peers.filter((p) =>
      peerIdsInGroup.includes(p.id),
    )
    if (peersInGroup.length === 0) return null

    const allParticipants = [
      {
        id: params.userId,
        name: params.userName,
        seconds: params.userTodaySeconds,
      },
      ...peersInGroup.map((p) => ({
        id: p.id,
        name: p.full_name,
        seconds: p.daily_seconds,
      })),
    ].sort((a, b) => b.seconds - a.seconds)

    const currentLeaderId = allParticipants[0]?.id
    const challenger =
      peersInGroup
        .filter((p) => p.id !== currentLeaderId)
        .sort((a, b) => b.daily_seconds - a.daily_seconds)[0] || peersInGroup[0]

    const prevSeconds = challenger.daily_seconds
    const nextSeconds = prevSeconds + params.addedMinutes * 60
    const nowIso = new Date().toISOString()

    challenger.daily_seconds = nextSeconds
    challenger.sessions_count += 1
    challenger.last_session_at = nowIso

    const announcements: DetectedOvertakeAnnouncement[] = []
    const othersInGroup = allParticipants.filter((p) => p.id !== challenger.id)
    const passed = othersInGroup
      .filter((p) => p.seconds >= prevSeconds && p.seconds < nextSeconds)
      .sort((a, b) => b.seconds - a.seconds)

    const newRank =
      1 + othersInGroup.filter((p) => p.seconds > nextSeconds).length
    const prevRank =
      1 + othersInGroup.filter((p) => p.seconds > prevSeconds).length

    if (passed.length > 0) {
      const topPassed = passed[0]
      const tookLead = newRank === 1 && prevRank > 1
      const event: RankingEvent = {
        id: generateUuid(),
        scope: 'group',
        group_id: group.id,
        group_name: group.name,
        actor_user_id: challenger.id,
        actor_name: challenger.full_name,
        overtaken_user_id: topPassed.id,
        overtaken_name: topPassed.name,
        event_type: tookLead ? 'new_leader' : 'overtake',
        new_rank: newRank,
        daily_seconds: nextSeconds,
        created_at: nowIso,
      }
      dbLocal.ranking_events = [event, ...dbLocal.ranking_events]

      const minsStr = formatMinutes(Math.round(nextSeconds / 60))
      announcements.push({
        event,
        toastTitle: tookLead
          ? `New Leader in ${group.name}: ${challenger.full_name}`
          : `${challenger.full_name} moved to #${newRank}`,
        toastDescription: `${challenger.full_name} passed ${topPassed.id === DEMO_USER_ID ? 'you' : topPassed.name} with ${minsStr} focused today.`,
        notification: {
          title: tookLead
            ? `New leader in ${group.name}`
            : `Rank change in ${group.name}`,
          message: `${challenger.full_name} passed ${topPassed.id === DEMO_USER_ID ? 'your daily time' : topPassed.name} (${minsStr} today) to claim #${newRank}.`,
          type: tookLead ? 'new_leader' : 'rank_overtake',
          dedupe_key: `demo-sim:${event.id}`,
        },
      })
    }

    const globalOthers = [
      {
        id: params.userId,
        name: params.userName,
        seconds: params.userTodaySeconds,
      },
      ...dbLocal.demo_peers
        .filter((p) => p.id !== challenger.id && p.is_global_public)
        .map((p) => ({ id: p.id, name: p.full_name, seconds: p.daily_seconds })),
    ]
    const passedGlobal = globalOthers
      .filter((p) => p.seconds >= prevSeconds && p.seconds < nextSeconds)
      .sort((a, b) => b.seconds - a.seconds)
    const newGlobalRank =
      1 + globalOthers.filter((p) => p.seconds > nextSeconds).length
    const prevGlobalRank =
      1 + globalOthers.filter((p) => p.seconds > prevSeconds).length

    if (passedGlobal.length > 0 && challenger.is_global_public) {
      const topGlobal = passedGlobal[0]
      const tookGlobalLead = newGlobalRank === 1 && prevGlobalRank > 1
      const globalEvent: RankingEvent = {
        id: generateUuid(),
        scope: 'global',
        group_id: null,
        group_name: null,
        actor_user_id: challenger.id,
        actor_name: challenger.full_name,
        overtaken_user_id: topGlobal.id,
        overtaken_name: topGlobal.name,
        event_type: tookGlobalLead ? 'new_leader' : 'overtake',
        new_rank: newGlobalRank,
        daily_seconds: nextSeconds,
        created_at: nowIso,
      }
      dbLocal.ranking_events = [globalEvent, ...dbLocal.ranking_events]
    }

    saveDemoDatabase(dbLocal)

    return {
      friendName: challenger.full_name,
      newFriendSeconds: nextSeconds,
      announcements,
    }
  },
}
