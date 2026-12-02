import {describe,it,expect} from 'vitest'
import {stepChanges,projectOrbit,type Config} from '../src/features/orbit/orbitData'
const now=Date.parse('2026-12-02T12:00:00+09:00')
const config:Config={tasks:[{id:'a',code:'t001',title:'daily',plan_mode:'daily',days:[3],steps:[{id:'a1',code:'s1',title:'one'},{id:'a2',code:'s2',title:'two'}]},{id:'b',code:'t002',title:'weekly',plan_mode:'weekly',steps:[{id:'b1',code:'s1',title:'three'}]}]}
describe('Classic independent step execution',()=>{
 it('daily step completes parent only when every child is done; unchecking reopens it',()=>{
  const [daily]=projectOrbit(config,{revision:1,state_meta:{'taskring_github_v2_2026-11-30_t001_s1_d3':{value:'1'}}},[],[],[],now).actions
  expect(stepChanges(daily,daily.steps![1].key,true)).toEqual({[daily.steps![1].key]:true,[daily.id]:true})
  expect(stepChanges(daily,daily.steps![0].key,false)).toEqual({[daily.steps![0].key]:false,[daily.id]:false})
 })
 it('weekly step never modifies parent',()=>{
  const weekly=projectOrbit(config,{revision:1,state_meta:{}},[],[],[],now).actions[1]
  expect(stepChanges(weekly,weekly.steps![0].key,true)).toEqual({[weekly.steps![0].key]:true})
  expect(()=>stepChanges(weekly,'unrelated',true)).toThrow()
 })
 it('weekly child edits change the full step fingerprint without altering parent fingerprint',()=>{
  const get=(state_meta:Record<string,{value:string}>)=>projectOrbit(config,{revision:1,state_meta},[],[],[],now).actions[1]
  const before=get({}),after=get({[before.steps![0].key]:{value:'1'}})
  expect(before.stateStamp).toBe(after.stateStamp);expect(before.stepStamp).not.toBe(after.stepStamp)
 })
})
