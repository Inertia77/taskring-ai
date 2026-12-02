import {describe,it,expect} from 'vitest'
import {applyConfigPatch,canonicalConfig} from '../src/features/orbit/configPatch'
const cfg={tasks:[{id:'a',code:'t001',title:'A',plan_mode:'weekly',days:[1],steps:[{id:'step',code:'s01'}]}],refs:[{id:'g',title:'G',items:[{id:'r',title:'R',url:'https://example.com',custom:9}]}],sequences:{LANGUAGE:{items:[{id:'l',title:'L'}]}},gameQuest:{secret:'preserve'},retired_task_codes:['t002']}
const patch=(operations:unknown[])=>({version:1,operations})
describe('safe config patch',()=>{
 it('preserves identity, history-linked fields and unknown configuration',()=>{
  const result=applyConfigPatch(cfg,patch([{type:'task',id:'a',set:{title:'new',optional:true}},{type:'refItem',groupId:'g',id:'r',set:{note:'note'}},{type:'sequenceItem',track:'LANGUAGE',id:'l',set:{title:'new L'}}]))
  expect(result.configuration).toMatchObject({tasks:[{id:'a',code:'t001',plan_mode:'weekly',days:[1],steps:[{id:'step',code:'s01'}],title:'new'}],refs:[{items:[{id:'r',custom:9,note:'note'}]}],gameQuest:{secret:'preserve'},retired_task_codes:['t002']})
  expect(cfg.tasks[0].title).toBe('A')
  expect(result.changes.length).toBe(4)
 })
 it('rejects destructive and unsupported writes',()=>{
  for(const op of [{type:'task',id:'a',set:{code:'t999'}},{type:'task',id:'a',set:{plan_mode:'daily'}},{type:'task',id:'a',set:{url:'javascript:alert(1)'}},{type:'delete',id:'a'},{type:'refItem',groupId:'g',id:'missing',set:{title:'x'}},{type:'addRefGroup',id:'g',title:'duplicate'}])expect(()=>applyConfigPatch(cfg,patch([op]))).toThrow()
  expect(()=>applyConfigPatch(cfg,{...patch([{type:'task',id:'a',set:{title:'x'}}]),execution:{}})).toThrow()
 })
 it('supports adding a group and item without replacing existing references',()=>{
  const r=applyConfigPatch(cfg,patch([{type:'addRefGroup',id:'g2',title:'new'},{type:'addRefItem',groupId:'g2',id:'r2',title:'link',url:'https://example.com'}]))
  expect(r.configuration.refs).toHaveLength(2)
  expect(r.configuration.refs?.[1].items?.[0]).toMatchObject({id:'r2',title:'link'})
 })
 it('canonicalizes object order but not array order',()=>{
  expect(canonicalConfig({b:2,a:1})).toBe(canonicalConfig({a:1,b:2}))
  expect(canonicalConfig([1,2])).not.toBe(canonicalConfig([2,1]))
 })
})
