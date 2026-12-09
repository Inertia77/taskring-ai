import {describe,it,expect} from 'vitest'
import {applyConfigPatch} from './configPatch'
const a={id:'a',title:'A',items:[{id:'x',title:'X',url:'https://example.com/x',enabled:false},{id:'y',title:'Y',note:'保留备注'}]},b={id:'b',title:'B',enabled:false,items:[]},protectedGroup={id:'ref-group-academy-1',title:'学科',items:[{id:'z',title:'专用入口'}]}
const base={refs:[a,protectedGroup,b]}
const patch=(operation:unknown)=>applyConfigPatch(base,{version:1,operations:[operation]})
describe('resource order',()=>{
 it('reorders ordinary groups while keeping hidden groups in their original positions',()=>{
  const r=patch({type:'reorderRefGroups',ids:['b','a']})
  expect(r.configuration.refs).toEqual([b,protectedGroup,a])
  expect(base.refs).toEqual([a,protectedGroup,b])
 })
 it('reorders all items, including disabled records, without modifying fields',()=>{
  expect(patch({type:'reorderRefItems',groupId:'a',ids:['y','x']}).configuration.refs?.[0].items).toEqual([a.items[1],a.items[0]])
 })
 it('rejects missing, duplicate, unknown and protected identifiers',()=>{
  for(const ids of [['a'],['a','a'],['a','ref-group-academy-1']])expect(()=>patch({type:'reorderRefGroups',ids})).toThrow()
  for(const ids of [['x'],['x','x'],['x','z']])expect(()=>patch({type:'reorderRefItems',groupId:'a',ids})).toThrow()
  expect(()=>patch({type:'reorderRefItems',groupId:protectedGroup.id,ids:['z']})).toThrow()
 })
})
