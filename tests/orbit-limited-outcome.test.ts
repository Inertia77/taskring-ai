import {describe,it,expect} from 'vitest'
import {projectOrbit} from '../src/features/orbit/orbitData'
import {limitedOutcome,limitedOutcomePatch,withLimitedOutcome,limitedState} from '../src/features/orbit/limitedOutcome'
import {gameProgress,isDueSoon} from '../src/features/orbit/orbitStats'
const now=Date.parse('2026-12-06T12:00:00+09:00')
const game={game_key:'zzz',game_name:'绝区零',play_tier:1,sort_order:1}
const base={id:'e',game:'ZZZ',task_name:'event',user_action:'NONE',archived_at:null,updated_at:'2026-12-06T01:00:00Z',open_at:'2026-12-07T00:00:00Z',open_date:null,deadline_at:'2026-12-10T00:00:00Z',deadline_date:null,claim_end_at:null,gameplay_end_at:null,lifecycle_status:'UPCOMING',verification:'CONFIRMED',source_url:null}
const project=(rows:Parameters<typeof projectOrbit>[4])=>projectOrbit({}, {revision:1,state_meta:{}},[],[game],rows,now).actions
describe('limited task user outcomes',()=>{
 it('keeps skipped and completed mutually exclusive and retains source readiness on undo',()=>{
  const a=project([base])[0]
  expect(limitedState(a)).toBe('upcoming')
  const skipped=withLimitedOutcome(a,'SKIP')
  expect(skipped.done).toBe(false)
  expect(limitedOutcome(skipped)).toBe('SKIP')
  expect(limitedState(skipped)).toBe('skipped')
  const completed=withLimitedOutcome(skipped,'DONE')
  expect(completed.skipped).toBe(false)
  expect(completed.done).toBe(true)
  const restored=withLimitedOutcome(completed,'NONE')
  expect(limitedState(restored)).toBe('upcoming')
  expect(restored.disabled).toBe(true)
 })
 it('reads same-day SKIP archives without counting them as completed or actionable',()=>{
  const rows=project([{...base,user_action:'SKIP',archived_at:'2026-12-06T02:00:00Z',lifecycle_status:'ARCHIVED'},{...base,id:'old',user_action:'SKIP',archived_at:'2026-12-04T02:00:00Z',lifecycle_status:'ARCHIVED'}])
  expect(rows).toHaveLength(1)
  expect(rows[0].skipped).toBe(true)
  expect(rows[0].done).toBe(false)
  expect(gameProgress(rows,now).regular).toEqual({done:0,total:0})
  expect(gameProgress(rows,now).blockedLimited).toBe(0)
  expect(isDueSoon(rows[0],now)).toBe(false)
 })
 it('uses existing archive contract without changing source verification or timestamps',()=>{
  const a=project([{...base,verification:'TO_VERIFY'}])[0]
  expect(limitedState(a)).toBe('verify')
  expect(limitedOutcomePatch(a,'SKIP',now)).toEqual({user_action:'SKIP',archive_reason:'SKIP',lifecycle_status:'ARCHIVED',archived_at:null})
  expect(limitedOutcomePatch(a,'DONE',now)).toMatchObject({user_action:'DONE',archive_reason:'DONE'})
  expect(limitedOutcomePatch(a,'NONE',now)).toEqual({user_action:'NONE',archive_reason:null,archived_at:null,lifecycle_status:'UPCOMING'})
 })
})
