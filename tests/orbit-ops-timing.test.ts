import {describe,it,expect} from 'vitest'
import {resolveOpsTiming,formatOpsDeadline,type OpsTiming} from '../src/features/orbit/opsTiming'
import {dueSoonActions} from '../src/features/orbit/orbitStats'
import {projectOrbit,type Action} from '../src/features/orbit/orbitData'

const at=(s:string)=>Date.parse(s+'+09:00')
const base:OpsTiming={open_at:null,open_date:'2026-12-04',deadline_at:null,deadline_date:'2026-12-06',claim_end_at:null,gameplay_end_at:null,lifecycle_status:'ACTIVE',verification:'CONFIRMED'}
describe('game activity timing contract',()=>{
 it('treats date-only start and deadline as entire JST civil days, independent of 04:00 reset',()=>{
  expect(resolveOpsTiming(base,at('2026-12-03T23:59:59.999')).state).toBe('upcoming')
  expect(resolveOpsTiming(base,at('2026-12-04T00:00:00')).state).toBe('ready')
  expect(resolveOpsTiming(base,at('2026-12-06T23:59:59.999')).state).toBe('ready')
  const end=resolveOpsTiming(base,at('2026-12-07T00:00:00'))
  expect(end.state).toBe('expired')
  expect(end.deadlineMs).toBe(at('2026-12-06T23:59:59.999'))
  expect(formatOpsDeadline(end.deadlineMs,end.dateOnly)).toBe('截止 2026-12-06（全天 JST）')
 })
 it('preserves exact offset timestamps and existing claim/deadline/gameplay precedence',()=>{
  const row={...base,open_at:'2026-12-04T03:00:00Z',deadline_at:'2026-12-06T10:00:00+09:00',gameplay_end_at:'2026-12-06T09:00:00+09:00',claim_end_at:'2026-12-06T12:00:00+09:00'}
  expect(resolveOpsTiming(row,at('2026-12-03T23:59:59')).state).toBe('upcoming')
  const beforeOpen=resolveOpsTiming(row,at('2026-12-04T11:59:59'))
  expect(beforeOpen.state).toBe('ready')
  expect(beforeOpen.timeHint).toContain('稍后实际开放')
  expect(resolveOpsTiming(row,at('2026-12-04T12:00:00')).state).toBe('ready')
  const timing=resolveOpsTiming(row,at('2026-12-06T12:00:00'))
  expect(timing.state).toBe('ready')
  expect(timing.dateOnly).toBe(false)
  expect(timing.deadlineMs).toBe(at('2026-12-06T12:00:00'))
  const afterCutoff=resolveOpsTiming(row,at('2026-12-06T12:00:00.001'))
  expect(afterCutoff.state).toBe('ready')
  expect(afterCutoff.timeHint).toContain('仅补记完成')
  expect(resolveOpsTiming(row,at('2026-12-07T00:00:00')).state).toBe('expired')
 })
 it('does not turn malformed, timezone-less, inverted or unverified dates into actionable deadlines',()=>{
  for(const patch of [{open_at:'2026-12-04T12:00:00'},{deadline_date:'2026-02-30'},{deadline_date:'2026-12-03'},{verification:'PENDING'}]){
   const timing=resolveOpsTiming({...base,...patch},at('2026-12-04T15:00:00'))
   expect(timing.state).toBe('verify')
   expect(timing.deadlineMs).toBeUndefined()
  }
  const unknown=resolveOpsTiming({...base,deadline_date:null},at('2026-12-04T15:00:00'))
  expect(unknown.state).toBe('ready')
  expect(unknown.deadlineMs).toBeUndefined()
  expect(resolveOpsTiming({...base,verification:'PENDING'},0,true).state).toBe('done')
 })
 it('uses the same timing state for game projection and deadline radar',()=>{
  const now=at('2026-12-04T01:00:00')
  const ops={...base,id:'ops-date-only',game:'ZZZ',task_name:'日期精度示例',user_action:'NONE',archived_at:null,updated_at:'2026-12-01T00:00:00Z',source_url:null}
  const data=projectOrbit({}, {revision:0,state_meta:{}},[],[{game_key:'zzz',game_name:'绝区零',play_tier:1,sort_order:1}],[ops],now)
  expect(data.date).toBe('2026-12-03')
  const a=data.actions[0] as Action
  expect(a.opsState).toBe('ready')
  expect(a.disabled).toBe(false)
  expect(a.deadlineDateOnly).toBe(true)
  expect(dueSoonActions([a],now)).toEqual([a])
  expect(dueSoonActions([{...a,openMs:now+3600000}],now)).toEqual([])
  expect(dueSoonActions([{...a,deadlineMs:now-1}],now)).toEqual([])
 })
})
