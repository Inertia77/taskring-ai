import {describe,it,expect} from 'vitest'
import {applyConfigPatch} from '../src/features/orbit/configPatch'
import type {Config} from '../src/features/orbit/orbitData'
const resource={id:'r1',title:'资料',url:'https://example.com/a',note:'完整备注',enabled:true,ai_chat_history:[{url:'https://chatgpt.com/c/example',replaced_at:'2026-12-01T00:00:00Z'}],extra:{preserve:true}}
const config={refs:[{id:'a',title:'来源',items:[resource,{id:'r2',title:'保留'}]},{id:'b',title:'目标',items:[{id:'r3',title:'原有'}]},{id:'empty',title:'空组'},{id:'off',title:'停用',enabled:false,items:[]},{id:'ref-group-academy-1',title:'学科',items:[]}],settings:{keep:true},tasks:[]} as Config
const move=(targetGroupId:string,groupId='a',id='r1')=>({version:1,operations:[{type:'moveRefItem',groupId,id,targetGroupId}]})
describe('resource move',()=>{
 it('moves the complete object, preserving IDs, metadata, order and unrelated configuration',()=>{
  const before=JSON.stringify(config)
  const {configuration,changes}=applyConfigPatch(config,move('b'))
  expect(configuration.refs?.[0].items?.map(i=>i.id)).toEqual(['r2'])
  expect(configuration.refs?.[1].items).toEqual([{id:'r3',title:'原有'},resource])
  expect(configuration.settings).toEqual(config.settings)
  expect(changes).toEqual([{path:'refs/a/r1/groupId',before:'来源',after:'目标'}])
  expect(JSON.stringify(config)).toBe(before)
 })
 it('supports existing empty groups without generating a new item ID',()=>{
  const {configuration}=applyConfigPatch(config,move('empty'))
  expect(configuration.refs?.[2].items).toEqual([resource])
 })
 it('rejects invalid, protected, disabled, duplicate and no-op destinations',()=>{
  for(const target of ['a','missing','off','ref-group-academy-1'])expect(()=>applyConfigPatch(config,move(target))).toThrow()
  expect(()=>applyConfigPatch(config,move('b','a','missing'))).toThrow()
  const duplicate={...config,refs:config.refs?.map(g=>g.id==='b'?{...g,items:[resource]}:g)}
  expect(()=>applyConfigPatch(duplicate,move('b'))).toThrow()
  const protectedSource={...config,refs:config.refs?.map(g=>g.id==='ref-group-academy-1'?{...g,items:[resource]}:g)}
  expect(()=>applyConfigPatch(protectedSource,move('b','ref-group-academy-1'))).toThrow()
 })
})
