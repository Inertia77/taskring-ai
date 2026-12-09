import {describe,it,expect} from 'vitest'
import {configComparison,configCounts} from './governanceModel'
describe('governance summary',()=>{
 it('compares content independently of object property order',()=>{
  const base={refs:[{id:'a',title:'A'}],updatedAt:'old'}
  const next={refs:[{title:'A',id:'a'}],updatedAt:'new'}
  expect(configComparison(base,next)).toEqual([{key:'updatedAt',label:'更新时间',metadata:true}])
  expect(configComparison(base,{...next,refs:[{id:'a',title:'B'}]}).map(x=>x.key)).toEqual(['refs','updatedAt'])
 })
 it('counts AI separately and retains disabled definitions in inventory',()=>{
  expect(configCounts({tasks:[{id:'x',code:'t001',title:'X',enabled:false},{id:'a',code:'t002',title:'AI',ai_enabled:true}],refs:[{id:'g',title:'G',items:[{id:'r',title:'R',enabled:false}]}],sequences:{LANGUAGE:{items:[{id:'1',title:'FR'}]}}})).toEqual({tasks:1,ai:1,groups:1,resources:1,learning:1})
 })
})
