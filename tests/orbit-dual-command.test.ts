import {describe,it,expect} from 'vitest'
import {personalActions,personalProgress,laneCounts,laneMatches,weeklyLane} from '../src/features/orbit/personalOpsModel'
import {projectOrbit,type Action} from '../src/features/orbit/orbitData'
import {dialProgress} from '../src/features/orbit/starDialModel'
const now=Date.parse('2026-12-06T12:00:00+09:00')
describe('Dual Command task projection',()=>{
 it('separates personal cycles without moving planned weekly records into daily or altering saved completion keys',()=>{
  const config={tasks:[{id:'d',code:'t001',title:'daily',days:[0]},{id:'w',code:'t002',title:'weekly',plan_mode:'weekly'},{id:'o',code:'t003',title:'optional',plan_mode:'weekly',optional:true},{id:'s',code:'t004',title:'speed',plan_mode:'weekly',weekly_lane:'sprint'}]}
  const state=projectOrbit(config,{revision:1,state_meta:{'taskring_github_v2_2026-11-30_t002_next_plan_2026-12-06':{value:'1'}}},[],[],[],now)
  const daily=personalActions(state.actions,'daily'),weekly=personalActions(state.actions,'weekly')
  expect(daily.map(a=>a.title)).toEqual(['daily'])
  expect(weekly.map(a=>a.title)).toEqual(['weekly','optional','speed'])
  expect(weekly[0]).toMatchObject({planned:true,required:false,keys:['taskring_github_v2_2026-11-30_t002_next_week_done']})
  expect(weekly.map(weeklyLane)).toEqual(['steady','optional','sprint'])
  expect(laneCounts(weekly)).toEqual({all:3,sprint:1,steady:1,wait:0,optional:1})
  expect(personalProgress(weekly)).toEqual({done:0,total:2})
  expect(laneMatches(weekly[0],'steady')).toBe(true)
  const completed={...state,actions:state.actions.map(a=>a.period==='weekly'?{...a,done:true}:a)}
  expect(dialProgress(completed).core).toEqual(dialProgress(state).core)
  expect(personalProgress(personalActions(completed.actions,'weekly'))).toEqual({done:2,total:2})
 })
 it('retains the existing Monday 04:00 JST weekly key rollover',()=>{
  const config={tasks:[{id:'w',code:'t001',title:'weekly',plan_mode:'weekly'}]}
  const project=(at:string)=>projectOrbit(config,{revision:1,state_meta:{}},[],[],[],Date.parse(at)).actions[0].id
  expect(project('2026-12-07T03:59:59+09:00')).toBe('taskring_github_v2_2026-11-30_t001_next_week_done')
  expect(project('2026-12-07T04:00:00+09:00')).toBe('taskring_github_v2_2026-12-07_t001_next_week_done')
 })
 it('retains learning sequences and game rhythm classification independently',()=>{
  const a:Action={id:'x',title:'x',domain:'成长',period:'sequence',required:true,optional:false,done:false}
  const b:Action={...a,id:'g',domain:'游戏',period:'weekly',lane:'wait'}
  expect(personalActions([a,b],'daily')).toEqual([a])
  expect(personalActions([a,b],'weekly')).toEqual([])
  expect(weeklyLane(b)).toBe('wait')
  expect(weeklyLane({...b,optional:true})).toBe('optional')
 })
})
