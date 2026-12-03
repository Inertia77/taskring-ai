import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createDailyPlanRepository, type DailyPlanRepository } from '../../data/dailyPlans/dailyPlanRepository'
import {
  DailyPlanPublishError,
  TODAY_BUCKETS,
  type ActiveTodayPlan,
  type PublishPlanItemInput,
} from '../../data/dailyPlans/models'
import { createExecutionRepository, type ExecutionRepository } from '../../data/execution/executionRepository'
import type { TaskAction } from '../../data/execution/models'
import {
  commandDisplayAction,
  commandsForPlanItem,
  applyOptimisticProjection,
} from '../../data/offline/projection'
import {
  getDefaultOfflineRepository,
  type OfflineRepository,
} from '../../data/offline/offlineRepository'
import type { SyncSummary } from '../../data/offline/models'
import { useOfflineCommands } from '../../data/offline/useOfflineCommands'
import { historyQueryKeys, managementQueryKeys, todayQueryKeys } from '../../data/queryKeys'
import { planDateForInstant, planningDateLabel, resolvePlanningTimeZone } from '../../data/planningDate'
import { supabase } from '../../lib/supabaseClient'
import {bucketZh,executionZh} from './todayLabels'
import { DailyPlanBuilder } from './DailyPlanBuilder'
import { TodayExecutionControls, type ExecutionDetails } from './TodayExecutionControls'

interface TodayPageProps {
  userId: string
  online: boolean
  repository?: DailyPlanRepository
  executionRepository?: ExecutionRepository
  offlineRepository?: OfflineRepository | null
  syncNow?: (force?: boolean) => Promise<SyncSummary>
  planningTimeZone?: string
  now?: Date
  actionClock?: () => Date
  idFactory?: () => string
  compact?: boolean
  summaryOnly?: boolean
  localized?: boolean
  showCompleted?: boolean
  onOpenPlan?: () => void
}

function readableError(error: unknown) {
  if (error instanceof DailyPlanPublishError) return error.message
  return 'Today’s plan could not be loaded. Please try again.'
}

function dueLabel(value: string | null, timeZone: string) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat(undefined, {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

function commandTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(date)
}

function executionSummary(item: ActiveTodayPlan['items'][number]) {
  const event = item.latestEvent
  if (!event) return null
  const parts: string[] = []
  if (event.progress_percent !== null) parts.push(`${event.progress_percent}%`)
  if (event.remaining_minutes !== null) parts.push(`${event.remaining_minutes} min remaining`)
  if (event.actual_minutes !== null) parts.push(`${event.actual_minutes} min actual`)
  if (event.reason) parts.push(event.reason)
  return parts.length ? parts.join(' · ') : null
}

interface TodayPlanProps {
  plan: ActiveTodayPlan
  timeZone: string
  online: boolean
  busy: boolean
  commands: Awaited<ReturnType<OfflineRepository['listUserCommands']>>
  onEdit: () => void
  onAction: (itemId: string, action: TaskAction, details?: ExecutionDetails) => Promise<void>
  onFeedback: (itemId: string, content: string) => Promise<void>
  onDiscard: (localId: string) => Promise<void>
  compact?: boolean
  localized?: boolean
  showCompleted?: boolean
}

function TodayPlan({ plan, timeZone, online, busy, commands, onEdit, onAction, onFeedback, onDiscard, compact=false, localized=false, showCompleted=true }: TodayPlanProps) {
  const executionStarted = plan.items.some((item) => item.current_state !== 'planned' || Boolean(item.latestEvent))

  const visibleItems=plan.items.filter(item=>!compact||showCompleted||item.current_state!=='done'||commandsForPlanItem(commands,item.id).length>0)
  return (
    <div className={'today-plan-stack'+((compact||localized)?' or-native-compact-stack':'')}>
      {!compact&&<section className="today-plan-summary" aria-label="Published plan">
        <div>
          <p className="status-label">{localized?"已发布计划":"Published plan"}</p>
          <strong>{localized?'版本 ':'Revision '}{plan.plan.revision}</strong>
        </div>
        <button type="button" className="secondary-button" onClick={onEdit} disabled={executionStarted || !online}>{localized?"编辑今日计划":"Edit Today’s Plan"}</button>
      </section>}

      {!compact&&plan.plan.brief ? (
        <section className="today-brief" aria-label="Plan brief">
          <p className="status-label">{localized?"计划摘要":"Plan brief"}</p>
          <p>{plan.plan.brief}</p>
        </section>
      ) : null}

      {!compact&&executionStarted ? (
        <p className="offline-note" role="status">{localized?"执行已开始，计划版本已锁定；后续操作将记录执行事件。":"Execution has started. Plan history is locked; actions below record immutable execution facts."}</p>
      ) : null}

      {TODAY_BUCKETS.map(({ value, label }) => {
        const items = visibleItems.filter((item) => item.bucket === value).sort((a, b) => a.position - b.position)
        if (!items.length) return null
        return (
          <section className="today-bucket" key={value} aria-labelledby={`today-${value}`}>
            <div className="today-bucket-heading">
              <h2 id={`today-${value}`}>{(compact||localized)?bucketZh[value]:label}</h2>
              <span>{items.length}</span>
            </div>
            <div className="today-item-list">
              {items.map((item) => {
                const due = dueLabel(item.task.due_at, timeZone)
                const summary = executionSummary(item)
                const itemCommands = commandsForPlanItem(commands, item.id)
                const conflict = itemCommands.find((command) => command.sync_state === 'conflict')
                return (
                  <article className={`today-item execution-state-${item.current_state}`} data-priority={item.current_state==='done'?'done':item.bucket==='must'?'must':item.bucket==='bonus'?'optional':'regular'} key={item.id}>
                    <div className="today-item-heading">
                      <div>
                        <h3>{item.task.title}</h3>
                        {item.project ? <p>{item.project.title}</p> : null}
                      </div>
                      <div className="sync-chip-row">
                        {item.current_state !== 'planned' ? <span className="status-chip">{(compact||localized)?executionZh[item.current_state]||item.current_state:item.current_state}</span> : null}
                        {conflict ? <span className="sync-badge conflict">{(compact||localized)?'同步冲突':'Sync issue'}</span> : itemCommands.length ? <span className="sync-badge pending">{(compact||localized)?'待同步':'Pending Sync'}</span> : null}
                      </div>
                    </div>
                    <div className="metadata-row">
                      {item.planned_minutes !== null ? <span>{item.planned_minutes} {(compact||localized)?'分钟':'min planned'}</span> : null}
                      {due ? <span>{(compact||localized)?'截止':'Due'} {due}</span> : null}
                      {item.task.priority_hint ? <span>{item.task.priority_hint}</span> : null}
                      {item.task.task_kind !== 'normal' ? <span>{item.task.task_kind}</span> : null}
                      {item.current_state === 'partial' && item.task.remaining_minutes !== null ? <span>{item.task.remaining_minutes} {(compact||localized)?'分钟剩余':'min remaining'}</span> : null}
                    </div>
                    {summary ? <p className="execution-summary">{(compact||localized)?'最新云端记录：':'Latest server event:'} {summary}</p> : null}
                    {conflict ? (
                      <div className="sync-issue-panel" role="alert">
                        <strong>{(compact||localized)?'同步冲突':'Sync issue'}</strong>
                        <p>{commandDisplayAction(conflict)} at {commandTime(conflict.created_at)} could not sync.</p>
                        <p>{conflict.last_error ?? 'Server state changed.'}</p>
                        <button type="button" className="tertiary-button" onClick={() => void onDiscard(conflict.local_id)}>{(compact||localized)?'清除本地待同步操作':'Discard local pending command'}</button>
                      </div>
                    ) : null}
                    <TodayExecutionControls
                      item={item}
                      localized={compact||localized}
                      busy={busy}
                      online={online}
                      blockedReason={conflict ? 'Resolve the Sync issue before recording another action on this item.' : null}
                      onAction={(action, details) => onAction(item.id, action, details)}
                      onFeedback={(content) => onFeedback(item.id, content)}
                    />
                  </article>
                )
              })}
            </div>
          </section>
        )
      })}

      {compact&&plan.items.length>0&&visibleItems.length===0?<p className="or-muted">今日已发布任务均已完成，可打开“显示已完成”查看。</p>:null}
      {!compact&&plan.items.length === 0 ? (
        <div className="empty-state">
          <strong>{localized?"今日计划为空。":"This published plan is empty."}</strong>
          <p>{localized?"编辑计划以添加任务。":"Edit the plan to add active tasks."}</p>
        </div>
      ) : null}
    </div>
  )
}

export function TodayPage({
  userId,
  online,
  repository,
  executionRepository,
  offlineRepository,
  syncNow,
  planningTimeZone,
  now,
  actionClock = () => new Date(),
  idFactory = () => crypto.randomUUID(),
  compact=false,
  summaryOnly=false,
  localized=false,
  showCompleted=true,
  onOpenPlan,
}: TodayPageProps) {
  const queryClient = useQueryClient()
  const [builderOpen, setBuilderOpen] = useState(false)
  const [queueBusy, setQueueBusy] = useState(false)
  const [syncBusy, setSyncBusy] = useState(false)
  const [actionMessage, setActionMessage] = useState<{ kind: 'error' | 'success'; text: string } | null>(null)
  const timeZone = planningTimeZone ?? resolvePlanningTimeZone()
  const instant = now ?? new Date()
  const planDate = planDateForInstant(instant, timeZone)
  const dateLabel = planningDateLabel(instant, timeZone)

  const resolvedRepository = useMemo(() => {
    if (repository) return repository
    if (!supabase) return null
    return createDailyPlanRepository(supabase, userId)
  }, [repository, userId])

  const resolvedExecutionRepository = useMemo(() => {
    if (executionRepository) return executionRepository
    if (!supabase) return null
    return createExecutionRepository(supabase)
  }, [executionRepository])

  const resolvedOfflineRepository = useMemo(() => {
    if (offlineRepository !== undefined) return offlineRepository
    return getDefaultOfflineRepository()
  }, [offlineRepository])

  const { commands } = useOfflineCommands(resolvedOfflineRepository, userId)
  const todayCommands = useMemo(
    () => commands.filter((command) => command.plan_date === planDate),
    [commands, planDate],
  )

  const serverTodayQuery = useQuery({
    queryKey: todayQueryKeys.plan(userId, planDate),
    queryFn: async (): Promise<ActiveTodayPlan | null> => {
      if (!resolvedRepository) throw new Error('Supabase is not configured.')
      const plan = await resolvedRepository.getActivePlan(planDate)
      if (!plan) return null
      const items = await resolvedRepository.getPlanItems(plan.id)
      return { plan, items }
    },
    enabled: online || !resolvedOfflineRepository,
  })

  const offlineSnapshotQuery = useQuery({
    queryKey: ['offline-today-snapshot', userId, planDate],
    queryFn: async () => {
      if (!resolvedOfflineRepository) return null
      return resolvedOfflineRepository.getTodaySnapshot(userId, planDate)
    },
    enabled: !online && Boolean(resolvedOfflineRepository),
    networkMode: 'always',
  })

  useEffect(() => {
    if (!online || !resolvedOfflineRepository || !serverTodayQuery.isSuccess) return
    if (serverTodayQuery.data) {
      void resolvedOfflineRepository.saveTodaySnapshot(userId, planDate, serverTodayQuery.data)
    } else {
      void resolvedOfflineRepository.clearTodaySnapshot(userId, planDate)
    }
  }, [online, planDate, resolvedOfflineRepository, serverTodayQuery.data, serverTodayQuery.isSuccess, userId])

  const candidateQuery = useQuery({
    queryKey: todayQueryKeys.candidates(userId, planDate),
    queryFn: () => {
      if (!resolvedRepository) throw new Error('Supabase is not configured.')
      return resolvedRepository.getCandidateTasks()
    },
    enabled: builderOpen && (online || !resolvedOfflineRepository),
  })

  const authoritativePlan = online || !resolvedOfflineRepository
    ? serverTodayQuery.data ?? null
    : offlineSnapshotQuery.data?.plan ?? null
  const displayedPlan = useMemo(
    () => applyOptimisticProjection(authoritativePlan, todayCommands),
    [authoritativePlan, todayCommands],
  )

  const invalidateExecutionSurfaces = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: todayQueryKeys.plan(userId, planDate) }),
      queryClient.invalidateQueries({ queryKey: todayQueryKeys.candidates(userId, planDate) }),
      queryClient.invalidateQueries({ queryKey: managementQueryKeys.tasks(userId) }),
      queryClient.invalidateQueries({ queryKey: historyQueryKeys.events(userId) }),
      queryClient.invalidateQueries({ queryKey: historyQueryKeys.feedback(userId) }),
    ])
  }

  const publishMutation = useMutation({
    mutationFn: async (items: PublishPlanItemInput[]) => {
      if (!resolvedRepository) throw new Error('Supabase is not configured.')
      return resolvedRepository.publishPlan({
        planDate,
        basePlanId: serverTodayQuery.data?.plan.id ?? null,
        items,
      })
    },
    onSuccess: async (result) => {
      setActionMessage({ kind: 'success', text: localized?'已发布版本 '+result.revision:`Revision ${result.revision} published.` })
      setBuilderOpen(false)
      await invalidateExecutionSurfaces()
    },
    onError: (error) => {
      if (error instanceof DailyPlanPublishError && error.kind === 'stale') {
        setActionMessage({ kind: 'error', text: `${error.message} Reload Today before trying again.` })
        return
      }
      setActionMessage({ kind: 'error', text: readableError(error) })
    },
  })

  const trySync = async (force = false) => {
    if (!online || !syncNow) return null
    setSyncBusy(true)
    try {
      const result = await syncNow(force)
      if (result.conflicts > 0) {
        setActionMessage({ kind: 'error', text: 'One or more local actions have a Sync issue. Review them before continuing.' })
      } else if (result.acknowledged > 0) {
        setActionMessage({ kind: 'success', text: `${result.acknowledged} pending action${result.acknowledged === 1 ? '' : 's'} synced.` })
      }
      return result
    } finally {
      setSyncBusy(false)
    }
  }

  const publish = async (items: PublishPlanItemInput[]) => {
    if (!online) {
      setActionMessage({ kind: 'error', text: "Connect to the internet to publish today's plan. Nothing was saved offline." })
      return
    }
    setActionMessage(null)
    await publishMutation.mutateAsync(items).catch(() => undefined)
  }

  const recordAction = async (itemId: string, action: TaskAction, details?: ExecutionDetails) => {
    setActionMessage(null)
    const expectedState = displayedPlan?.items.find((item) => item.id === itemId)?.current_state
    if (!expectedState) throw new Error('This Today item is no longer available. Refresh Today.')

    if (resolvedOfflineRepository) {
      const occurredAt = actionClock().toISOString()
      const eventId = idFactory()
      setQueueBusy(true)
      try {
        await resolvedOfflineRepository.enqueueExecution({
          localId: `execution:${eventId}`,
          userId,
          planDate,
          eventId,
          planItemId: itemId,
          expectedState,
          action,
          occurredAt,
          createdAt: occurredAt,
          ...details,
        })
        setActionMessage({ kind: 'success', text: online ? ((compact||localized)?"操作已保存在本机，正在同步…":"Action saved. Syncing…") : ((compact||localized)?"操作已保存在本机，待同步。":"Action saved on this device. Pending Sync.") })
      } finally {
        setQueueBusy(false)
      }
      if (online) await trySync(false)
      return
    }

    if (!online) throw new Error('Connect to the internet to record this action. Nothing was saved offline.')
    if (!resolvedExecutionRepository) throw new Error('Execution service is unavailable.')
    await resolvedExecutionRepository.recordAction({
      eventId: idFactory(),
      planItemId: itemId,
      expectedState,
      action,
      occurredAt: actionClock().toISOString(),
      ...details,
    })
    setActionMessage({ kind: 'success', text: ((compact||localized)?"操作已记录。":"Action recorded.") })
    await invalidateExecutionSurfaces()
  }

  const addFeedback = async (itemId: string, content: string) => {
    setActionMessage(null)
    if (resolvedOfflineRepository) {
      const createdAt = actionClock().toISOString()
      const feedbackId = idFactory()
      setQueueBusy(true)
      try {
        await resolvedOfflineRepository.enqueueFeedback({
          localId: `feedback:${feedbackId}`,
          userId,
          planDate,
          feedbackId,
          planItemId: itemId,
          content,
          createdAt,
        })
        setActionMessage({ kind: 'success', text: online ? ((compact||localized)?"备注已保存在本机，正在同步…":"Feedback saved. Syncing…") : ((compact||localized)?"备注已保存在本机，待同步。":"Feedback saved on this device. Pending Sync.") })
      } finally {
        setQueueBusy(false)
      }
      if (online) await trySync(false)
      return
    }

    if (!online) throw new Error('Connect to the internet to record this action. Nothing was saved offline.')
    if (!resolvedExecutionRepository) throw new Error('Feedback service is unavailable.')
    await resolvedExecutionRepository.addFeedback({ feedbackId: idFactory(), planItemId: itemId, content })
    setActionMessage({ kind: 'success', text: ((compact||localized)?"备注已保存。":"Feedback saved.") })
    await queryClient.invalidateQueries({ queryKey: historyQueryKeys.feedback(userId) })
  }

  const discardCommand = async (localId: string) => {
    if (!resolvedOfflineRepository) return
    await resolvedOfflineRepository.deleteCommand(localId)
    setActionMessage({ kind: 'success', text: ((compact||localized)?"已清除本地待同步操作，不会撤销已发生的云端写入。":"Local pending command discarded. This does not undo a server write.") })
    if (online) await serverTodayQuery.refetch()
  }

  const openBuilder = () => {
    setActionMessage(null)
    setBuilderOpen(true)
  }

  const loading = online || !resolvedOfflineRepository ? serverTodayQuery.isPending : offlineSnapshotQuery.isPending
  const loadError = online || !resolvedOfflineRepository ? serverTodayQuery.isError : offlineSnapshotQuery.isError
  const loaded = online || !resolvedOfflineRepository ? serverTodayQuery.isSuccess : offlineSnapshotQuery.isSuccess
  const hasOfflineSnapshot = Boolean(offlineSnapshotQuery.data)

  if(compact)return <section className={'or-panel or-native or-native-today'+(summaryOnly?' or-native-dashboard-summary':'')} aria-label="今日单次任务">
    <div className="or-section-head"><h3>单次任务与项目</h3><button onClick={onOpenPlan}>管理计划 ›</button></div>
    <div className="or-native-plan-caption"><span>{planDate} · JST 00:00 换日</span>{loaded&&authoritativePlan&&<strong>已确认 {authoritativePlan.items.filter(item=>item.current_state==='done').length}/{authoritativePlan.items.length}</strong>}</div>
    {!online&&<p className="or-muted">离线快照；未同步操作不计入已确认完成数。</p>}
    {todayCommands.length>0&&<div className="or-native-sync"><span>{todayCommands.length} 项本地操作 · {todayCommands.some(x=>x.sync_state==='conflict')?'需处理冲突':'待同步'}</span>{syncNow&&<button disabled={!online||syncBusy} onClick={()=>void trySync(true)}>同步</button>}</div>}
    {actionMessage&&<p className={'action-message '+actionMessage.kind} role={actionMessage.kind==='error'?'alert':'status'}>{actionMessage.text}</p>}
    {loading?<p className="or-muted">读取今日计划…</p>:loadError?<div role="alert"><p className="or-muted">今日计划读取失败。</p><button disabled={!online} onClick={()=>void serverTodayQuery.refetch()}>重试</button></div>:loaded&&!authoritativePlan?<p className="or-muted">{online?(summaryOnly?'今日尚未发布单次任务计划。':'今日尚未发布单次任务计划。点击管理计划进行手动安排。'):'本机没有今日计划的离线快照。'}</p>:loaded&&displayedPlan&&!summaryOnly?<TodayPlan plan={displayedPlan} timeZone={timeZone} online={online} busy={queueBusy||syncBusy} commands={todayCommands} compact showCompleted={showCompleted} onEdit={()=>onOpenPlan?.()} onAction={recordAction} onFeedback={addFeedback} onDiscard={discardCommand}/>:null}
    {loaded&&authoritativePlan?.items.length===0&&<p className="or-muted">今日计划为空。</p>}
    {!summaryOnly&&<p className="or-native-plan-note">单次任务保留原计划日期与执行历史；循环任务仍按 04:00 业务日重置。</p>}
  </section>

  return (
    <section className="page-stack today-page" aria-labelledby="today-title">
      <header className="page-heading">
        <p className="page-kicker">{dateLabel} · {timeZone}</p>
        <h1 id="today-title">{localized?"今日计划":"Today"}</h1>
        <p className="page-summary">{localized?'计划与执行记录 · '+planDate:'Your published plan and human execution record for '+planDate+'.'}</p>
      </header>

      {!online ? (
        <p className="offline-note" role="status">{localized?"离线模式：使用本机最近的快照，操作与备注进入待同步队列。":"Offline mode. Today uses the last local snapshot when available; execution and feedback are stored as Pending Sync."}</p>
      ) : null}

      {!online && hasOfflineSnapshot ? (
        <p className="offline-snapshot-label" role="status">Offline snapshot · saved {commandTime(offlineSnapshotQuery.data!.saved_at)}</p>
      ) : null}

      {todayCommands.length > 0 && syncNow ? (
        <section className="sync-summary-card" aria-label="Offline sync status">
          <div>
            <strong>{todayCommands.length} local command{todayCommands.length === 1 ? '' : 's'}</strong>
            <p>{todayCommands.some((command) => command.sync_state === 'conflict') ? 'Sync issue needs attention.' : 'Pending Sync'}</p>
          </div>
          <button type="button" className="secondary-button" disabled={!online || syncBusy} onClick={() => void trySync(true)}>{localized?"立即同步":"Sync Now"}</button>
        </section>
      ) : null}

      {actionMessage ? <p className={`action-message ${actionMessage.kind}`} role={actionMessage.kind === 'error' ? 'alert' : 'status'}>{actionMessage.text}</p> : null}

      {loading ? (
        <section className="today-loading" aria-live="polite"><strong>{localized?"读取今日计划…":"Loading today’s plan…"}</strong></section>
      ) : null}

      {loadError ? (
        <section className="empty-state" role="alert">
          <strong>{localized?"今日计划暂不可用。":"Today’s plan is unavailable."}</strong>
          <p>{online ? readableError(serverTodayQuery.error) : 'The offline snapshot could not be read from this device.'}</p>
          {online ? <button type="button" className="secondary-button" onClick={() => void serverTodayQuery.refetch()}>{localized?"重试":"Try Again"}</button> : null}
        </section>
      ) : null}

      {!online && resolvedOfflineRepository && loaded && !authoritativePlan && !builderOpen ? (
        <section className="empty-state">
          <strong>{localized?"本机没有今日计划快照。":"No offline Today plan is available."}</strong>
          <p>{localized?"请联网读取已发布计划后再离线执行。":"Connect once to load today’s published plan before using execution actions offline."}</p>
        </section>
      ) : null}

      {(online || !resolvedOfflineRepository) && serverTodayQuery.isSuccess && !serverTodayQuery.data && !builderOpen ? (
        <section className="empty-state">
          <strong>{localized?"今日尚未发布计划。":"No plan published for today."}</strong>
          <p>{localized?"从现有任务中手动安排今日计划。":"Build a manual plan from your active Task definitions."}</p>
          <button type="button" className="primary-button" onClick={openBuilder}>{localized?"创建今日计划":"Build Today Plan"}</button>
        </section>
      ) : null}

      {loaded && displayedPlan && !builderOpen ? (
        <TodayPlan
          plan={displayedPlan}
          timeZone={timeZone}
          online={online}
          busy={queueBusy || syncBusy}
          commands={todayCommands}
          localized={localized}
          onEdit={openBuilder}
          onAction={recordAction}
          onFeedback={addFeedback}
          onDiscard={discardCommand}
        />
      ) : null}

      {builderOpen ? (
        <DailyPlanBuilder
          localized={localized}
          currentPlan={displayedPlan}
          candidates={(candidateQuery.data ?? []).filter((task) => task.status === 'active')}
          loadingCandidates={candidateQuery.isPending}
          candidateError={candidateQuery.isError ? (localized?'无法读取可选任务。':'Active tasks could not be loaded.') : null}
          busy={publishMutation.isPending}
          onClose={() => setBuilderOpen(false)}
          onPublish={publish}
        />
      ) : null}
    </section>
  )
}
