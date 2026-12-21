import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Check,
  Copy,
  Crown,
  Globe,
  LogOut,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { AppLayout } from '@/components/layout/AppLayout'
import { EmptyState } from '@/components/common/EmptyState'
import {
  CreateGroupModal,
  JoinGroupModal,
} from '@/components/rankings/GroupModals'
import { RankEventsFeed } from '@/components/rankings/RankEventsFeed'
import { RankingRow } from '@/components/rankings/RankingRow'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/contexts/AuthContext'
import { useWorkspace } from '@/contexts/WorkspaceContext'
import {
  getUserTodayFocusStats,
  rankingsService,
} from '@/services/rankingsService'
import type {
  CreateGroupInput,
  RankingEntry,
  RankingEvent,
  StudyGroup,
} from '@/types/database'
import { formatMinutes } from '@/utils/formatters'
import { cn } from '@/lib/utils'

export default function RankingsPage() {
  const { user, profile, settings, isDemoMode, updateSettings } = useAuth()
  const { focusSessions, addNotification } = useWorkspace()

  const [activeTab, setActiveTab] = useState<'global' | 'groups'>('global')
  const [globalEntries, setGlobalEntries] = useState<RankingEntry[]>([])
  const [globalEvents, setGlobalEvents] = useState<RankingEvent[]>([])
  const [groups, setGroups] = useState<StudyGroup[]>([])
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null)
  const [groupEvents, setGroupEvents] = useState<RankingEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [joinOpen, setJoinOpen] = useState(false)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const [groupActionConfirm, setGroupActionConfirm] = useState<{
    group: StudyGroup
    action: 'leave' | 'delete'
  } | null>(null)

  const timeFormat = settings?.time_format || '12h'
  const isGlobalPublic = settings?.profile_visibility === 'public'

  const loadRankings = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setLoadError(null)
    try {
      const [globalList, gEvents, myGroups] = await Promise.all([
        rankingsService.getGlobalDailyRankings(
          user.id,
          profile,
          focusSessions,
          isDemoMode,
        ),
        rankingsService.getRankingEvents('global', null, isDemoMode),
        rankingsService.listGroups(user.id, profile, focusSessions, isDemoMode),
      ])
      setGlobalEntries(globalList)
      setGlobalEvents(gEvents)
      setGroups(myGroups)
      setSelectedGroupId((prev) => {
        if (prev && myGroups.some((g) => g.id === prev)) return prev
        return myGroups[0]?.id || null
      })
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load rankings.',
      )
    } finally {
      setLoading(false)
    }
  }, [focusSessions, isDemoMode, profile, user])

  useEffect(() => {
    void loadRankings()
  }, [loadRankings])

  useEffect(() => {
    if (!selectedGroupId || !user) {
      setGroupEvents([])
      return
    }
    let mounted = true
    rankingsService
      .getRankingEvents('group', selectedGroupId, isDemoMode)
      .then((ev) => {
        if (mounted) setGroupEvents(ev)
      })
      .catch(() => {
        if (mounted) setGroupEvents([])
      })
    return () => {
      mounted = false
    }
  }, [isDemoMode, selectedGroupId, groups, user])

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === selectedGroupId) || null,
    [groups, selectedGroupId],
  )

  const myGlobalEntry = useMemo(
    () => globalEntries.find((e) => e.is_current_user) || null,
    [globalEntries],
  )

  const globalLeader = useMemo(
    () =>
      globalEntries.length > 0 && globalEntries[0].total_seconds > 0
        ? globalEntries[0]
        : null,
    [globalEntries],
  )

  const nextAheadGlobal = useMemo(() => {
    if (!myGlobalEntry || myGlobalEntry.rank <= 1) return null
    return globalEntries.find((e) => e.rank === myGlobalEntry.rank - 1) || null
  }, [globalEntries, myGlobalEntry])

  const handleToggleGlobalVisibility = async (checked: boolean) => {
    try {
      await updateSettings({
        profile_visibility: checked ? 'public' : 'private',
      })
      toast.success(
        checked
          ? 'Your daily focus time is now visible on Global Rankings'
          : 'Hidden from public Global Rankings (your groups still work)',
      )
      void loadRankings()
    } catch {
      toast.error('Could not update ranking visibility')
    }
  }

  const handleCreateGroup = async (input: CreateGroupInput) => {
    if (!user) return
    try {
      const created = await rankingsService.createGroup(
        user.id,
        input,
        isDemoMode,
      )
      toast.success(`Group "${created.name}" created`, {
        description: `Share invite code ${created.invite_code} with friends.`,
      })
      await loadRankings()
      setSelectedGroupId(created.id)
      setActiveTab('groups')
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Could not create group.',
      )
    }
  }

  const handleJoinGroup = async (inviteCode: string) => {
    if (!user) return
    const joined = await rankingsService.joinGroupByCode(
      user.id,
      inviteCode,
      isDemoMode,
    )
    toast.success(`Joined "${joined.name}"`)
    await loadRankings()
    setSelectedGroupId(joined.id)
    setActiveTab('groups')
  }

  const handleCopyInviteCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedCode(code)
      toast.success(`Copied invite code ${code}`)
      window.setTimeout(() => setCopiedCode(null), 2000)
    } catch {
      toast.info(`Invite code: ${code}`)
    }
  }

  const handleConfirmGroupAction = async () => {
    if (!user || !groupActionConfirm) return
    const { group, action } = groupActionConfirm
    try {
      if (action === 'delete') {
        await rankingsService.deleteGroup(user.id, group.id, isDemoMode)
        toast.success(`Deleted "${group.name}"`)
      } else {
        await rankingsService.leaveGroup(user.id, group.id, isDemoMode)
        toast.success(`Left "${group.name}"`)
      }
      await loadRankings()
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Could not update group.',
      )
    } finally {
      setGroupActionConfirm(null)
    }
  }

  const handleSimulateDemoFriend = async () => {
    if (!user || !selectedGroup || !isDemoMode) return
    const myToday = getUserTodayFocusStats(focusSessions)
    const result = rankingsService.simulateDemoFriendFocus({
      groupId: selectedGroup.id,
      userId: user.id,
      userName: profile?.full_name || 'Alex Rivera',
      userTodaySeconds: myToday.totalSeconds,
      addedMinutes: 25,
    })

    if (!result) {
      toast.info('Add or join a group with friends to test friend activity.')
      return
    }

    if (result.announcements.length > 0) {
      for (const item of result.announcements) {
        toast.info(item.toastTitle, { description: item.toastDescription })
        await addNotification(item.notification)
      }
    } else {
      toast.info(`${result.friendName} logged 25m of focus`, {
        description: `Total today: ${formatMinutes(Math.round(result.newFriendSeconds / 60))}`,
      })
    }

    await loadRankings()
  }

  const groupLeadMarginMinutes = useMemo(() => {
    if (!selectedGroup || selectedGroup.members.length < 2) return null
    const first = selectedGroup.members[0]
    const second = selectedGroup.members[1]
    if (!first || first.total_seconds <= 0) return null
    return Math.max(0, Math.round((first.total_seconds - second.total_seconds) / 60))
  }, [selectedGroup])

  return (
    <AppLayout title="Rankings">
      <div className="space-y-6">
        {/* Header bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Daily focus rankings &amp; groups
            </h2>
            <p className="mt-0.5 text-sm text-foreground-secondary">
              Compare today&apos;s focused time globally or with study friends.
              Every pass updates the leader automatically.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setJoinOpen(true)}
            >
              <UserPlus className="h-4 w-4" />
              Join group
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setCreateOpen(true)}
            >
              <Plus className="h-4 w-4" />
              Create group
            </Button>
            <Button asChild size="sm">
              <Link to="/app/focus">
                <Play className="h-3.5 w-3.5 fill-current" />
                Focus now
              </Link>
            </Button>
          </div>
        </div>

        {loadError && (
          <div className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
            {loadError}
          </div>
        )}

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as 'global' | 'groups')}
          className="space-y-6"
        >
          <TabsList>
            <TabsTrigger value="global">
              <Globe className="h-3.5 w-3.5" />
              Global daily
            </TabsTrigger>
            <TabsTrigger value="groups">
              <Users className="h-3.5 w-3.5" />
              Friend groups
              <span className="ml-1 font-mono text-[11px] text-muted">
                {groups.length}
              </span>
            </TabsTrigger>
          </TabsList>

          {/* ================= GLOBAL DAILY RANKING ================= */}
          <TabsContent value="global" className="space-y-6 mt-0">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Card className="p-4 flex flex-col justify-between">
                <span className="text-xs text-foreground-secondary">
                  Daily global leader
                </span>
                {loading ? (
                  <Skeleton className="mt-2 h-7 w-28" />
                ) : globalLeader ? (
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Crown className="h-4 w-4 shrink-0 text-accent-ink" />
                      <span className="truncate font-semibold text-foreground">
                        {globalLeader.is_current_user
                          ? 'You'
                          : globalLeader.full_name}
                      </span>
                    </div>
                    <span className="font-mono text-sm font-semibold text-accent-ink tabular-nums">
                      {formatMinutes(Math.round(globalLeader.total_seconds / 60))}
                    </span>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted">No sessions today yet</p>
                )}
              </Card>

              <Card className="p-4 flex flex-col justify-between">
                <span className="text-xs text-foreground-secondary">
                  Your standing today
                </span>
                {loading ? (
                  <Skeleton className="mt-2 h-7 w-24" />
                ) : myGlobalEntry ? (
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="font-mono text-2xl font-semibold text-foreground tabular-nums">
                      #{myGlobalEntry.rank}
                    </span>
                    <span className="font-mono text-xs text-foreground-secondary tabular-nums">
                      {formatMinutes(
                        Math.round(myGlobalEntry.total_seconds / 60),
                      )}{' '}
                      focused
                    </span>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted">Unranked today</p>
                )}
              </Card>

              <Card className="p-4 flex flex-col justify-between">
                <span className="text-xs text-foreground-secondary">
                  Next overtake
                </span>
                {loading ? (
                  <Skeleton className="mt-2 h-7 w-32" />
                ) : myGlobalEntry && myGlobalEntry.rank === 1 && myGlobalEntry.total_seconds > 0 ? (
                  <p className="mt-2 text-sm font-medium text-accent-ink">
                    Holding #1 overall today
                  </p>
                ) : nextAheadGlobal && myGlobalEntry ? (
                  <div className="mt-2 space-y-0.5">
                    <p className="text-sm font-medium text-foreground truncate">
                      {formatMinutes(
                        Math.max(
                          1,
                          Math.ceil(
                            (nextAheadGlobal.total_seconds -
                              myGlobalEntry.total_seconds) /
                              60,
                          ),
                        ),
                      )}{' '}
                      to pass {nextAheadGlobal.full_name}
                    </p>
                    <p className="text-[11px] text-muted">
                      Moves you up to #{nextAheadGlobal.rank}
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-muted">
                    Start a focus session to climb today&apos;s board.
                  </p>
                )}
              </Card>
            </div>

            {/* Opt-in visibility bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-foreground">
                  Show me on Global Daily Rankings
                </p>
                <p className="text-xs text-foreground-secondary">
                  Only your display name, avatar, and today&apos;s focus minutes
                  are shared—never your tasks or notes.
                </p>
              </div>
              <Switch
                checked={isGlobalPublic}
                onCheckedChange={(v) => void handleToggleGlobalVisibility(v)}
                aria-label="Show on Global Daily Rankings"
              />
            </div>

            {/* Board + Live Overtakes */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.45fr_1fr]">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Today&apos;s Global Leaderboard</CardTitle>
                      <CardDescription className="mt-1">
                        Resets daily. Ranked by total focused time logged today.
                      </CardDescription>
                    </div>
                    <Badge variant="default" className="font-mono">
                      {globalEntries.length} ranked
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="space-y-2.5">
                      <Skeleton className="h-16 w-full" />
                      <Skeleton className="h-16 w-full" />
                      <Skeleton className="h-16 w-full" />
                    </div>
                  ) : globalEntries.length === 0 ? (
                    <EmptyState
                      icon={Trophy}
                      title="No daily focus logged yet"
                      description="Complete a focus session to claim today's #1 spot on the global board."
                      action={
                        <Button asChild size="sm">
                          <Link to="/app/focus">Start focusing</Link>
                        </Button>
                      }
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {globalEntries.map((entry) => (
                        <RankingRow
                          key={entry.user_id}
                          entry={entry}
                          leaderSeconds={globalEntries[0]?.total_seconds || 0}
                        />
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle>Lead &amp; overtake log</CardTitle>
                  <CardDescription>
                    Recorded automatically every time someone passes another
                    student in daily focus time.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <RankEventsFeed
                    events={globalEvents}
                    currentUserId={user?.id || ''}
                    timeFormat={timeFormat}
                  />
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ================= FRIEND GROUPS ================= */}
          <TabsContent value="groups" className="space-y-6 mt-0">
            {loading ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Skeleton className="h-28 w-full" />
                <Skeleton className="h-28 w-full" />
              </div>
            ) : groups.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No study groups yet"
                description="Create a private group for your friends or join one with an invite code to compare daily focus times and track the daily leader."
                action={
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Button size="sm" onClick={() => setCreateOpen(true)}>
                      <Plus className="h-4 w-4" />
                      Create group
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setJoinOpen(true)}
                    >
                      <UserPlus className="h-4 w-4" />
                      Join with invite code
                    </Button>
                  </div>
                }
              />
            ) : (
              <>
                {/* Group selector strip */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {groups.map((group) => {
                    const isSelected = group.id === selectedGroup?.id
                    return (
                      <button
                        key={group.id}
                        type="button"
                        onClick={() => setSelectedGroupId(group.id)}
                        className={cn(
                          'flex flex-col justify-between rounded-2xl border p-4 text-left transition-colors',
                          isSelected
                            ? 'border-accent bg-accent/[0.07]'
                            : 'border-border bg-card hover:border-border-strong',
                        )}
                      >
                        <div className="flex items-start justify-between gap-2 w-full">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {group.name}
                            </p>
                            <p className="mt-0.5 text-xs text-muted">
                              {group.member_count}{' '}
                              {group.member_count === 1 ? 'member' : 'members'}
                            </p>
                          </div>
                          <span className="rounded-md border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-foreground-secondary shrink-0">
                            {group.invite_code}
                          </span>
                        </div>

                        <div className="mt-3.5 flex items-center justify-between border-t border-border/70 pt-2.5 text-xs">
                          {group.leader ? (
                            <>
                              <span className="inline-flex items-center gap-1.5 truncate text-foreground-secondary">
                                <Crown className="h-3.5 w-3.5 shrink-0 text-accent-ink" />
                                <span className="truncate font-medium text-foreground">
                                  {group.leader.is_current_user
                                    ? 'You lead'
                                    : group.leader.full_name}
                                </span>
                              </span>
                              <span className="font-mono text-[11px] text-accent-ink tabular-nums shrink-0">
                                {formatMinutes(
                                  Math.round(group.leader.total_seconds / 60),
                                )}
                              </span>
                            </>
                          ) : (
                            <span className="text-muted">No leader today yet</span>
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>

                {/* Selected group comparison view */}
                {selectedGroup && (
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.45fr_1fr]">
                    <Card>
                      <CardHeader className="pb-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="space-y-1">
                            <CardTitle className="text-lg">
                              {selectedGroup.name}
                            </CardTitle>
                            {selectedGroup.description && (
                              <CardDescription>
                                {selectedGroup.description}
                              </CardDescription>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                void handleCopyInviteCode(
                                  selectedGroup.invite_code,
                                )
                              }
                              className="font-mono text-xs"
                            >
                              {copiedCode === selectedGroup.invite_code ? (
                                <Check className="h-3.5 w-3.5 text-accent-ink" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              {selectedGroup.invite_code}
                            </Button>

                            {selectedGroup.my_role === 'owner' ? (
                              <Button
                                variant="ghost"
                                size="iconSm"
                                className="text-foreground-secondary hover:text-danger"
                                aria-label="Delete group"
                                title="Delete group"
                                onClick={() =>
                                  setGroupActionConfirm({
                                    group: selectedGroup,
                                    action: 'delete',
                                  })
                                }
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="iconSm"
                                className="text-foreground-secondary hover:text-danger"
                                aria-label="Leave group"
                                title="Leave group"
                                onClick={() =>
                                  setGroupActionConfirm({
                                    group: selectedGroup,
                                    action: 'leave',
                                  })
                                }
                              >
                                <LogOut className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </div>

                        {/* Leader banner */}
                        {selectedGroup.leader && (
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/30 bg-accent/10 px-3.5 py-2.5 text-xs">
                            <div className="flex items-center gap-2">
                              <Crown className="h-4 w-4 shrink-0 text-accent-ink" />
                              <span className="text-foreground">
                                <strong className="font-semibold">
                                  {selectedGroup.leader.is_current_user
                                    ? 'You are'
                                    : `${selectedGroup.leader.full_name} is`}
                                </strong>{' '}
                                leading today with{' '}
                                <span className="font-mono font-semibold">
                                  {formatMinutes(
                                    Math.round(
                                      selectedGroup.leader.total_seconds / 60,
                                    ),
                                  )}
                                </span>
                                {groupLeadMarginMinutes !== null &&
                                groupLeadMarginMinutes > 0
                                  ? ` (+${formatMinutes(groupLeadMarginMinutes)} ahead)`
                                  : ''}
                              </span>
                            </div>

                            {isDemoMode && selectedGroup.members.length > 1 && (
                              <button
                                type="button"
                                onClick={() => void handleSimulateDemoFriend()}
                                className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-foreground-secondary hover:text-foreground transition-colors"
                              >
                                <Sparkles className="h-3 w-3 text-warning" />
                                Demo: Friend focuses +25m
                              </button>
                            )}
                          </div>
                        )}
                      </CardHeader>

                      <CardContent className="space-y-2.5">
                        {selectedGroup.members.map((member) => (
                          <RankingRow
                            key={member.user_id}
                            entry={member}
                            leaderSeconds={
                              selectedGroup.members[0]?.total_seconds || 0
                            }
                          />
                        ))}
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle>Group leader changes</CardTitle>
                        <CardDescription>
                          Updates whenever a member passes someone else in daily
                          focus time.
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <RankEventsFeed
                          events={groupEvents}
                          currentUserId={user?.id || ''}
                          timeFormat={timeFormat}
                          emptyMessage="No passes recorded in this group yet today. Start a focus session to claim #1."
                        />
                      </CardContent>
                    </Card>
                  </div>
                )}
              </>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <CreateGroupModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreateGroup={handleCreateGroup}
      />

      <JoinGroupModal
        open={joinOpen}
        onOpenChange={setJoinOpen}
        isDemoMode={isDemoMode}
        onJoinGroup={handleJoinGroup}
      />

      <AlertDialog
        open={Boolean(groupActionConfirm)}
        onOpenChange={(open) => {
          if (!open) setGroupActionConfirm(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {groupActionConfirm?.action === 'delete'
                ? `Delete "${groupActionConfirm.group.name}"?`
                : `Leave "${groupActionConfirm?.group.name}"?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {groupActionConfirm?.action === 'delete'
                ? 'This removes the study group and its invite code for all members. Personal focus sessions are not affected.'
                : 'You will stop appearing in this group’s daily comparison until you rejoin with an invite code.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleConfirmGroupAction()}>
              {groupActionConfirm?.action === 'delete'
                ? 'Delete group'
                : 'Leave group'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  )
}
