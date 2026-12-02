import { useCallback, useEffect, useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { createDailyPlanRepository } from '../data/dailyPlans/dailyPlanRepository'
import { createExecutionRepository } from '../data/execution/executionRepository'
import { EMPTY_SYNC_SUMMARY, type OfflineCommand, type SyncSummary } from '../data/offline/models'
import { getDefaultOfflineRepository } from '../data/offline/offlineRepository'
import { createOfflineServerReconciliationRepository } from '../data/offline/reconciliationRepository'
import { createOutboxSyncEngine, type OutboxSyncEngine } from '../data/offline/syncEngine'
import { useOutboxAutoSync } from '../data/offline/useOutboxAutoSync'
import { historyQueryKeys, managementQueryKeys, todayQueryKeys } from '../data/queryKeys'
import { supabase } from '../lib/supabaseClient'

/** Native task/plan outbox shared by the original shell and ORBIT. */
export function useNativePlanSync(userId:string,online:boolean,enabled=true){
  const queryClient = useQueryClient()
  const offlineRepository = useMemo(() => enabled && userId ? getDefaultOfflineRepository() : null, [enabled, userId])
  const dailyPlanRepository = useMemo(() => {
    if (!enabled || !userId || !supabase) return null
    return createDailyPlanRepository(supabase, userId)
  }, [enabled, userId])
  const executionRepository = useMemo(() => {
    if (!enabled || !userId || !supabase) return null
    return createExecutionRepository(supabase)
  }, [enabled, userId])
  const serverReconciliationRepository = useMemo(() => {
    if (!enabled || !userId || !supabase) return null
    return createOfflineServerReconciliationRepository(supabase, userId)
  }, [enabled, userId])

  const reconcile = useCallback(async (command: OfflineCommand) => {
    if (!offlineRepository || !dailyPlanRepository || !serverReconciliationRepository) {
      throw new Error('Authoritative reconciliation is unavailable.')
    }

    // Verify that the immutable server Event/Feedback row exists before local ack removal.
    await serverReconciliationRepository.assertAcknowledged(command)

    const plan = await dailyPlanRepository.getActivePlan(command.plan_date)
    if (plan) {
      const items = await dailyPlanRepository.getPlanItems(plan.id)
      await offlineRepository.saveTodaySnapshot(userId, command.plan_date, { plan, items })
    } else {
      await offlineRepository.clearTodaySnapshot(userId, command.plan_date)
    }

    // Invalidate and await active server reads before the outbox command is removed.
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: todayQueryKeys.plan(userId, command.plan_date) }),
      queryClient.invalidateQueries({ queryKey: todayQueryKeys.candidates(userId, command.plan_date) }),
      queryClient.invalidateQueries({ queryKey: managementQueryKeys.tasks(userId) }),
      queryClient.invalidateQueries({ queryKey: historyQueryKeys.events(userId) }),
      queryClient.invalidateQueries({ queryKey: historyQueryKeys.feedback(userId) }),
    ])
  }, [dailyPlanRepository, offlineRepository, queryClient, serverReconciliationRepository, userId])

  const syncEngine: OutboxSyncEngine | null = useMemo(() => {
    if (!offlineRepository || !executionRepository) return null
    return createOutboxSyncEngine({
      userId,
      repository: offlineRepository,
      executionRepository,
      reconcile,
    })
  }, [executionRepository, offlineRepository, reconcile, userId])

  const syncNow = useCallback((force = true) => {
    if (!syncEngine) return Promise.resolve({ ...EMPTY_SYNC_SUMMARY })
    return syncEngine.syncNow(force)
  }, [syncEngine])

  // Covers authenticated startup and every effective offline -> online transition.
  useOutboxAutoSync(online && enabled, syncEngine)

  useEffect(() => {
    if (!enabled || !userId) return
    return () => {
      queryClient.removeQueries({ queryKey: ['inbox', userId] })
      queryClient.removeQueries({ queryKey: managementQueryKeys.root(userId) })
      queryClient.removeQueries({ queryKey: todayQueryKeys.root(userId) })
      queryClient.removeQueries({ queryKey: historyQueryKeys.root(userId) })
    }
  }, [enabled, queryClient, userId])

  return {offlineRepository,syncNow}
}
