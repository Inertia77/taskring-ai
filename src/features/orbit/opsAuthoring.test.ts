import {describe,it,expect} from 'vitest'
import {emptyOpsDraft,newOpsChange,isDuplicateOps,expectedOpsServer,opsGameCode,type NewOpsIdentity} from './opsConfigModel'
import type {GameConfig,GamePolicy} from './gameConfigModel'
const policy=(key:string,tier:number):GamePolicy=>({game_key:key,game_name:key,play_tier:tier,story_focus:false,game_kind:'live_service',routine_policy:'required',limited_event_policy:'deferred',sort_order:10,effective_on:'2026-12-10'})
const cfg:GameConfig={policies:[policy('zzz',1),policy('endfield',3),policy('azur_promilia',3),policy('genshin',5)],routines:{revision:1,rows:[]},operations:[]}
const identity:NewOpsIdentity={gameKey:'zzz',server:'GLOBAL',title:'测试活动',period:'3.4',taskType:'LIMITED_TIME'}
const now=Date.parse('2026-12-10T00:00:00+09:00')
describe('new operations',()=>{
 it('creates date-only verified rows without inventing timestamps',()=>{
  const next=newOpsChange(cfg,identity,{...emptyOpsDraft,open_date:'2026-12-10',deadline_date:'2026-12-20',verification:'CONFIRMED',source_url:'https://example.com'},'test',now,true)
  expect(next).toMatchObject({expected:null,next:{game:'ZZZ',server:'GLOBAL',user_action:'NONE',lifecycle_status:'ACTIVE',deadline_at:null,deadline_date:'2026-12-20',source_level:'MANUAL'}})
 })
 it('preserves unknown dates and rejects unconfirmed verified input',()=>{
  expect(newOpsChange(cfg,identity,emptyOpsDraft,'test',now,false).next.verification).toBe('TO_VERIFY')
  expect(()=>newOpsChange(cfg,identity,{...emptyOpsDraft,verification:'CONFIRMED',deadline_date:'2026-12-20',source_url:'https://example.com'},'test',now,false)).toThrow()
 })
 it('enforces region, aliases and active live-service scope',()=>{
  expect(opsGameCode('endfield')).toBe('ENF')
  expect(expectedOpsServer('azur_promilia')).toBe('CN')
  expect(()=>newOpsChange(cfg,{...identity,server:'CN'},emptyOpsDraft,'test',now,false)).toThrow()
  expect(()=>newOpsChange(cfg,{...identity,gameKey:'genshin'},emptyOpsDraft,'test',now,false)).toThrow()
 })
 it('recognizes duplicates with normalized title and period',()=>{
  expect(isDuplicateOps({game:'ZZZ',server:'GLOBAL',task_name:' 测试活动 ',period:'３.４'},identity)).toBe(true)
  expect(isDuplicateOps({game:'ZZZ',server:'GLOBAL',task_name:'测试活动',period:'3.5'},identity)).toBe(false)
 })
})
