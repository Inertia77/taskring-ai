import {describe,it,expect} from 'vitest'
import {patchTaskConfig} from './orbitData'
import {applyConfigPatch} from './configPatch'
import {newPolicyChange,newRoutineChange,type GameConfig,type GamePolicy} from './gameConfigModel'
const policy=(key:string,tier:number):GamePolicy=>({game_key:key,game_name:key,play_tier:tier,story_focus:false,game_kind:'live_service',routine_policy:'required',limited_event_policy:'deferred',sort_order:10,effective_on:'2026-12-10'})
describe('control authoring',()=>{
 it('creates an AI definition with independent identity and protected historical codes',()=>{
  const draft={title:'AI 调查',url:'',domain:'事务' as const,mode:'scheduled' as const,days:[2,5],optional:false,ai:{prompt:'完整执行说明',chatUrl:'',archiveUrl:''}}
  const result=patchTaskConfig({retired_task_codes:['t009']},draft,null,['taskring_github_v2_2026-12-07_t011_d2'])
  expect(result.tasks?.[0]).toMatchObject({code:'t012',ai_enabled:true,core:false,optional:false,note:'完整执行说明',days:[2,5],plan_mode:'scheduled'})
  expect(()=>patchTaskConfig({}, {...draft,ai:{...draft.ai,prompt:''}},null)).toThrow()
  expect(()=>patchTaskConfig({}, {...draft,days:[8]},null)).toThrow()
 })
 it('preserves game tier seats and rejects duplicates',()=>{
  const policies=[policy('zzz',1),policy('wuwa',1)]
  const draft={game_key:'new_game',game_name:'新游戏',play_tier:4,game_kind:'live_service' as const}
  expect(newPolicyChange(policies,draft,'2026-12-10')).toMatchObject({expected:null,next:{play_tier:4,routine_policy:'none'}})
  expect(()=>newPolicyChange(policies,{...draft,play_tier:1},'2026-12-10')).toThrow()
  expect(()=>newPolicyChange(policies,{...draft,game_key:'zzz'},'2026-12-10')).toThrow()
 })
 it('creates a distinct optional routine only for an existing non-dormant game',()=>{
  const cfg:GameConfig={policies:[policy('zzz',1)],routines:{revision:1,rows:[]},operations:[]}
  const edit={title:'每周挑战',note:'',url:'',enabled:true,lane:'optional'}
  const key='orbit-12345678-1234-1234-1234-123456789abc'
  expect(newRoutineChange(cfg,'zzz','weekly',key,edit)).toMatchObject({op:'upsert',task_key:key,board:'weekly',lane:'optional'})
  expect(()=>newRoutineChange(cfg,'missing','weekly',key,edit)).toThrow()
  expect(()=>newRoutineChange(cfg,'zzz','daily',key,{...edit,lane:'steady'})).toThrow()
 })
 it('reorders only complete permutations without changing node metadata or IDs',()=>{
  const items=[{id:'a',title:'数学',subjectCode:'MAT'},{id:'b',title:'物理',subjectCode:'PHY',enabled:false}]
  const base={sequences:{KNOWLEDGE:{items,end:'loop'}}}
  const patch=(ids:string[])=>({version:1,operations:[{type:'reorderSequence',track:'KNOWLEDGE',ids}]})
  expect(applyConfigPatch(base,patch(['b','a'])).configuration.sequences?.KNOWLEDGE.items).toEqual([items[1],items[0]])
  for(const ids of [['a'],['a','a'],['a','c']])expect(()=>applyConfigPatch(base,patch(ids))).toThrow()
  expect(base.sequences.KNOWLEDGE.items).toEqual(items)
 })
})
