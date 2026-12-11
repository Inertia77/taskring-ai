import {describe,it,expect} from 'vitest'
import {ascensionProgress} from '../src/features/orbit/ascensionModel'
import type {Action,OrbitData} from '../src/features/orbit/orbitData'
const a=(id:string,patch:Partial<Action>={}):Action=>({id,title:id,domain:'生活',period:'daily',required:true,optional:false,done:true,...patch})
const data=(actions:Action[]):OrbitData=>({actions,games:[],date:'2026-12-11',revision:1})
const event=a('event',{domain:'游戏',tier:1,period:'limited',required:false,optional:true,ops:{id:'event',game:'ZZZ',task_name:'event',user_action:'DONE',archived_at:'2026-12-11T10:00:00+09:00',updated_at:'2026-12-11T10:00:00+09:00',open_at:null,open_date:null,deadline_at:null,deadline_date:null,claim_end_at:null,gameplay_end_at:null,lifecycle_status:'ARCHIVED',verification:'CONFIRMED',source_url:null}})
describe('orbit ascension',()=>{
 it('requires a nonempty completed primary scope and gives no negative rating',()=>{
  expect(ascensionProgress(data([])).rank).toBe('voyaging')
  expect(ascensionProgress(data([a('p',{done:false}),event])).rank).toBe('voyaging')
  expect(ascensionProgress(data([a('p')])).rank).toBe('A')
 })
 it('upgrades only for actual daily free actions, not weekly or skipped work',()=>{
  const free=a('f',{required:false,optional:true})
  expect(ascensionProgress(data([a('p'),free])).rank).toBe('S')
  expect(ascensionProgress(data([a('p'),{...free,done:false,skipped:true}])).rank).toBe('A')
  expect(ascensionProgress(data([a('p'),{...free,period:'weekly'}])).rank).toBe('A')
  expect(ascensionProgress(data([a('p'),{...free,aiCollab:true}])).rank).toBe('A')
 })
 it('counts actual game events by business date, with no duplicate stars',()=>{
  const free=a('f',{required:false,optional:true})
  expect(ascensionProgress(data([a('p'),event,event]))).toMatchObject({rank:'A+',starlight:1})
  expect(ascensionProgress(data([a('p'),free,event]))).toMatchObject({rank:'S+',starlight:1})
  expect(ascensionProgress(data([a('p'),{...event,skipped:true}])).rank).toBe('A')
  expect(ascensionProgress(data([a('p'),{...event,ops:{...event.ops!,archived_at:'2026-12-11T02:00:00+09:00'}}])).rank).toBe('A')
 })
})
