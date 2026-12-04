import {describe,it,expect} from 'vitest'
import {policyChange,routineChange,routineEqual,type GamePolicy,type GameRoutine} from '../src/features/orbit/gameConfigModel'
const policy:GamePolicy={game_key:'game',game_name:'Game',play_tier:2,story_focus:true,game_kind:'live_service',routine_policy:'deferred',limited_event_policy:'deferred',sort_order:2,effective_on:'2026-12-01',updated_at:'2026-12-01T00:00:00Z'}
const routine:GameRoutine={game_key:'game',board:'daily',task_key:'stable-id',title:'task',note:'note',url:'https://example.com',enabled:true,lane:'must',unlock_hint:'unlock',sort_order:3,active_from:'2026-12-01',active_until:null}
describe('ORBIT game configuration',()=>{
 it('preserves full expected row and Classic tier policy mapping',()=>{
  expect(policyChange(policy,1)).toMatchObject({expected:policy,next:{game_key:'game',play_tier:1,routine_policy:'required',limited_event_policy:'priority',story_focus:true,sort_order:2}})
  expect(policyChange({...policy,play_tier:3,routine_policy:'none'},2).next).toMatchObject({routine_policy:'required',limited_event_policy:'deferred'});
  expect(policyChange(policy,5).next).toMatchObject({routine_policy:'none',limited_event_policy:'none'})
  expect(()=>policyChange(policy,6)).toThrow();expect(()=>policyChange(policy,2)).toThrow()
 })
 it('retains immutable keys, ordering and date boundaries when editing a routine',()=>{
  const next=routineChange(routine,{title:'updated',note:'note',url:'',enabled:false,lane:'optional'})
  expect(next).toMatchObject({game_key:'game',board:'daily',task_key:'stable-id',sort_order:3,active_from:'2026-12-01',unlock_hint:'unlock',enabled:false})
  expect(routineEqual({...routine,title:'updated',url:'',enabled:false,lane:'optional'},next)).toBe(true)
 })
 it('rejects wrong board lanes and unsafe links',()=>{
  expect(()=>routineChange(routine,{title:'x',note:'',url:'',enabled:true,lane:'sprint'})).toThrow()
  expect(()=>routineChange(routine,{title:'x',note:'',url:'javascript:alert(1)',enabled:true,lane:'must'})).toThrow()
 })
})

import {tierLabels as orbitLabels,tierGreekNames as orbitGreek,tierClassicalNames as orbitClassical,tierSymbols as orbitSymbols,isRequiredRoutineTier as orbitRequired} from '../src/features/orbit/gameConfigModel'
import {expect as orbitExpect,it as orbitIt} from 'vitest'
orbitIt('maps all five existing numeric policies to ORBIT-5 without changing routine semantics',()=>{
 orbitExpect([1,2,3,4,5].map(n=>orbitLabels[n])).toEqual(['α 核心','β 伴随','γ 自由','δ 观测','ε 休眠'])
 orbitExpect([1,2,3,4,5].map(n=>orbitClassical[n])).toEqual(['天枢','辅弼','游曜','候辰','藏曜'])
 orbitExpect([1,2,3,4,5].map(n=>orbitGreek[n])).toEqual(['Πυρήνας','Συνοδός','Ελευθερία','Παρατήρηση','Αδράνεια'])
 orbitExpect([1,2,3,4,5].map(n=>orbitSymbols[n])).toEqual(['α','β','γ','δ','ε'])
 orbitExpect([1,2,3,4,5].map(orbitRequired)).toEqual([true,true,false,false,false])
})
