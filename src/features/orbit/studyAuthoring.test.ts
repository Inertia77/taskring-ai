import {describe,it,expect} from 'vitest'
import {applyConfigPatch} from './configPatch'
const a='orbit-study-12345678-1234-1234-1234-123456789abc',b='orbit-study-22345678-1234-1234-1234-123456789abc'
const base={sequences:{LANGUAGE:{end:'loop',items:[{id:'old',title:'法语',subjectCode:'FR',enabled:true}]},KNOWLEDGE:{end:'loop',items:[{id:'math',title:'数学',subjectCode:'MAT',enabled:true}]}},refs:[{id:'ref-group-academy-1',title:'语言',items:[]}]}
const op={type:'addStudySubject',track:'LANGUAGE',groupId:'ref-group-academy-1',subjectCode:'IT',title:'意大利语',notionUrl:'https://example.com/it',driveUrl:'',chatUrl:'',ids:[a]}
const apply=(operation:unknown)=>applyConfigPatch(base,{version:1,operations:[operation]})
describe('study authoring',()=>{
 it('registers all three external entries and preserves old nodes',()=>{
  const result=apply(op).configuration
  expect(result.sequences?.LANGUAGE.items).toEqual([...base.sequences.LANGUAGE.items,{id:a,title:'意大利语',subjectCode:'IT',url:'https://example.com/it',enabled:true}])
  expect(result.refs?.[0].items?.map(i=>i.id)).toEqual(['academy-IT-chat','academy-IT-notion','academy-IT-drive'])
  expect(result.sequences?.KNOWLEDGE).toEqual(base.sequences.KNOWLEDGE)
  expect(base.refs[0].items).toEqual([])
 })
 it('rejects cross-track duplicate codes and invalid links',()=>{
  expect(()=>apply({...op,subjectCode:'MAT'})).toThrow()
  expect(()=>apply({...op,ids:[a,a]})).toThrow()
  expect(()=>apply({...op,chatUrl:'https://example.com/not-chat'})).toThrow()
 })
 it('appends new slots or disables existing slot without removing its identity',()=>{
  const result=apply({type:'appendStudySlots',track:'LANGUAGE',sourceId:'old',ids:[a,b]}).configuration
  expect(result.sequences?.LANGUAGE.items.map(i=>i.id)).toEqual(['old',a,b])
  expect(result.sequences?.LANGUAGE.items.map(i=>i.subjectCode)).toEqual(['FR','FR','FR'])
  expect(apply({type:'sequenceItem',track:'LANGUAGE',id:'old',set:{enabled:false}}).configuration.sequences?.LANGUAGE.items[0]).toMatchObject({id:'old',enabled:false})
 })
})
