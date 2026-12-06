import {describe,it,expect} from 'vitest'
import {routineRequired,routinePhaseKey,seatError,phaseMembership} from '../src/features/orbit/gameConfigModel'
import {projectOrbit} from '../src/features/orbit/orbitData'
import {dialProgress} from '../src/features/orbit/starDialModel'
describe('four-seat and two-phase policy',()=>{
 it('keeps the fixed core and at most two seats per rank',()=>{
  const p=[{game_key:'zzz',play_tier:1},{game_key:'wuwa',play_tier:1},{game_key:'nte',play_tier:2},{game_key:'hsr',play_tier:2}]
  expect(seatError(p,'zzz',3)).toBeTruthy()
  expect(seatError(p,'new',1)).toBeTruthy()
  expect(seatError(p,'new',2)).toBeTruthy()
  expect(seatError(p,'wuwa',3)).toBeNull()
 })
 it('changes only the selected phase list and never duplicates a key',()=>{
  const initial={phase_one_routines:['a'],phase_one_limited:['b']}
  expect(phaseMembership(initial,'routine','a',true)).toEqual(initial)
  expect(phaseMembership(initial,'limited','b',false)).toEqual({phase_one_routines:['a'],phase_one_limited:[]})
  expect(phaseMembership(initial,'routine','c',true)).toEqual({phase_one_routines:['a','c'],phase_one_limited:['b']})
 })
 it('keeps gamma routines visible and optional except explicit maintenance',()=>{
  const key=routinePhaseKey('onmyoji','daily','guild30')
  const settings={phase_one_routines:[key]}
  expect(routineRequired(3,'must',key,settings)).toBe(true)
  expect(routineRequired(3,'must','other',settings)).toBe(false)
  expect(routineRequired(1,'optional',key,settings)).toBe(false)
  const games=[{game_key:'onmyoji',game_name:'阴阳师',play_tier:3,sort_order:1}]
  const routines=['guild30','region'].map(task_key=>({game_key:'onmyoji',board:'daily',task_key,title:task_key,lane:'must',enabled:true,archived_at:null,active_from:null,active_until:null,sort_order:0,url:null}))
  const d=projectOrbit({settings},{revision:1,state_meta:{}},routines,games,[],Date.parse('2026-12-06T21:00:00+09:00'))
  expect(d.actions.map(a=>[a.title,a.optional,a.required])).toEqual([['guild30',false,true],['region',true,false]])
  expect(dialProgress(d).core.total).toBe(1)
  expect(dialProgress(d).tiers[2].total).toBe(1)
 })
})
