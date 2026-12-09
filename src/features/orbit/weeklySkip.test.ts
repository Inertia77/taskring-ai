import {describe,it,expect} from 'vitest'
import {projectOrbit,routineKey,businessDate,type Action,type OrbitData} from './orbitData'
import {canSkipWeekly,weeklySkipKey,withActionOutcome,isSettled,limitedOutcome} from './limitedOutcome'
import {executionStats,processedStats} from './orbitStats'
import {phaseProgress} from './dashboardPhaseModel'
import {makeReceipt,restoreReceipt} from './actionReceipts'
const task:Action={id:'week',title:'自由周常',domain:'游戏',period:'weekly',optional:true,required:false,done:false,game:'zzz',tier:1}
describe('free weekly skip',()=>{
 it('is isolated by the existing Monday 04:00 JST business-week boundary',()=>{
  const key=(d:string)=>weeklySkipKey(routineKey('weekly','zzz','challenge',businessDate(Date.parse(d))))
  expect(key('2026-12-07T04:00:00+09:00')).toBe(key('2026-12-14T03:59:59+09:00'))
  expect(key('2026-12-14T04:00:00+09:00')).not.toBe(key('2026-12-14T03:59:59+09:00'))
  expect(key('2026-12-07T04:00:00+09:00')).not.toBe(routineKey('weekly','zzz','challenge','2026-12-07'))
 })
 it('reprojects a saved cloud record on every day of the week and starts next week unskipped',()=>{
  const routine={game_key:'zzz',board:'weekly',task_key:'challenge',title:'自由周常',enabled:true,lane:'optional',active_from:null,active_until:null,archived_at:null,sort_order:1,url:null}
  const games=[{game_key:'zzz',game_name:'绝区零',play_tier:1,sort_order:1}]
  const key=routineKey('weekly','zzz','challenge','2026-12-07')
  const state={revision:2,state_meta:{[weeklySkipKey(key)]:{value:'1'}}}
  const read=(date:string)=>projectOrbit({},state,[routine],games,[],Date.parse(date)).actions[0]
  expect(read('2026-12-09T12:00:00+09:00')).toMatchObject({done:false,skipped:true,keys:[key]})
  expect(read('2026-12-14T03:59:59+09:00')).toMatchObject({done:false,skipped:true})
  expect(read('2026-12-14T04:00:00+09:00')).toMatchObject({done:false,skipped:false})
  const completed={...state,state_meta:{...state.state_meta,[key]:{value:'1'}}}
  expect(projectOrbit({},completed,[routine],games,[],Date.parse('2026-12-09T12:00:00+09:00')).actions[0]).toMatchObject({done:true,skipped:false})
  const required={...routine,lane:'sprint'}
  expect(projectOrbit({},state,[required],games,[],Date.parse('2026-12-09T12:00:00+09:00')).actions[0]).toMatchObject({optional:false,done:false})
 })
 it('skips only optional weekly routines without creating completion credit',()=>{
  expect(canSkipWeekly(task)).toBe(true)
  for(const a of [{...task,optional:false},{...task,period:'daily' as const},{...task,aiCollab:true},{...task,period:'limited' as const}])expect(canSkipWeekly(a)).toBe(false)
  const skipped=withActionOutcome(task,'SKIP')
  expect(isSettled(skipped)).toBe(true)
  expect(limitedOutcome(skipped)).toBe('SKIP')
  expect(executionStats([skipped])).toEqual({done:0,total:1})
  expect(processedStats([skipped])).toEqual({done:1,total:1})
  expect(phaseProgress([skipped],true,0).weekly).toEqual({done:1,total:1})
  expect(phaseProgress([skipped],false,0).weekly).toEqual({done:0,total:0})
  expect(skipped.opsState).toBeUndefined()
  expect(isSettled(withActionOutcome(skipped,'NONE'))).toBe(false)
  expect(withActionOutcome(skipped,'DONE')).toMatchObject({done:true,skipped:false})
 })
 it('projects personal optional weekly skips without affecting required or AI work',()=>{
  const config={tasks:[{id:'p',code:'t001',title:'个人可选周常',plan_mode:'weekly',optional:true,time_category:'life'},{id:'r',code:'t002',title:'必要周常',plan_mode:'weekly',optional:false},{id:'ai',code:'t003',title:'协作周常',plan_mode:'weekly',optional:true,ai_enabled:true}]}
  const keys=['t001','t002','t003'].map(c=>weeklySkipKey('taskring_github_v2_2026-12-07_'+c+'_next_week_done'))
  const state={revision:1,state_meta:Object.fromEntries(keys.map(k=>[k,{value:'1'}]))}
  const read=(d:string)=>projectOrbit(config,state,[],[],[],Date.parse(d))
  const current=read('2026-12-13T23:00:00+09:00')
  expect(current.actions[0]).toMatchObject({done:false,skipped:true})
  expect(current.actions[1].skipped).toBeFalsy()
  expect(current.actions[2].skipped).toBeFalsy()
  expect(phaseProgress(current.actions,true,0).weekly).toEqual({done:1,total:1})
  expect(phaseProgress(current.actions,false,0).weekly).toEqual({done:0,total:1})
  expect(read('2026-12-14T04:00:00+09:00').actions[0]).toMatchObject({done:false,skipped:false})
 })
 it('restores explicit skip through receipt without changing the completion definition',()=>{
  const data:OrbitData={actions:[withActionOutcome(task,'SKIP')],games:[],date:'2026-12-09',revision:1,refs:[]}
  const receipt=makeReceipt('r',data.date,[task],data,false,'SKIP')
  expect(receipt.verb).toBe('已标记不做')
  expect(restoreReceipt(receipt,[receipt],data)?.before).toBe('NONE')
 })
})
