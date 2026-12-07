import {describe,it,expect} from 'vitest'
import {intelligence} from '../src/features/orbit/intelligenceModel'
import type {Action,OrbitData} from '../src/features/orbit/orbitData'
const now=Date.parse('2026-12-06T15:00:00+09:00')
const a=(id:string,patch:Partial<Action>={}):Action=>({id,title:id,domain:'游戏',tier:1,period:'daily',required:true,optional:false,done:false,...patch})
const data=(actions:Action[]):OrbitData=>({actions,games:[],date:'2026-12-06',revision:1})
describe('orbit intelligence',()=>{
 it('counts required daily and sequence only and excludes optional and sleeping tasks',()=>{
  const x=intelligence(data([a('done',{done:true}),a('language',{domain:'成长',period:'sequence'}),a('knowledge',{domain:'成长'}),a('life',{domain:'生活'}),a('free',{optional:true,required:false}),a('sleep',{tier:5}),a('week',{period:'weekly',required:false})]),now)
  expect(x.remaining).toBe(3)
  expect(x.focus.map(f=>[f.key,f.count])).toEqual([['成长',2],['生活',1]])
  expect(x.games.status).toBe('周常待收尾')
  expect(x.personal.status).toBe('待收尾')
  expect(x.steps.map(s=>s.kind)).toEqual(['daily','daily','weekly','free'])
 })
 it('keeps concentration by count but navigates personal domains then core, companion and designated games',()=>{
  const rows=[a('business',{domain:'事务'}),a('life',{domain:'生活'}),a('growth',{domain:'成长'}),a('core'),...Array.from({length:7},(_,i)=>a('companion'+i,{tier:2})),a('designated',{tier:3}),a('week',{period:'weekly',required:false})]
  const x=intelligence(data(rows),now)
  expect(x.focus[0].key).toBe('2')
  const order=(items:Action[])=>intelligence(data(items),now).steps.flatMap(s=>s.kind==='daily'?[s.focus.key]:[s.kind])
  expect(order(rows)).toEqual(['事务','生活','成长','1','2','3','weekly','free'])
  expect(order(rows.map(a=>a.id==='core'||a.id==='business'?{...a,done:true}:a))).toEqual(['生活','成长','2','3','weekly','free'])
 })
 it('never treats limited activities as obligations even with legacy flags',()=>{
  const x=intelligence(data([a('daily'),a('event',{period:'limited',required:false,deadlineMs:now+1000}),a('free event',{period:'limited',required:false,optional:true,deadlineMs:now+500}),a('future',{period:'limited',required:false,disabled:true,opsState:'upcoming',deadlineMs:now+100})]),now)
  expect(x.steps.map(s=>s.kind)).toEqual(['daily','free'])
  expect(x.games.status).toBe('待收尾')
  expect(intelligence(data([a('event',{period:'limited',required:false,deadlineMs:now+1000})]),now).allClear).toBe(true)
  expect(x.allClear).toBe(false)
 })
 it('distinguishes daily full light from remaining weekly obligations and an empty day',()=>{
  const x=intelligence(data([a('done',{done:true}),a('week',{period:'weekly',required:false})]),now)
  expect(x.complete).toBe(true)
  expect(x.allClear).toBe(false)
  expect(intelligence(data([]),now)).toMatchObject({complete:false,allClear:true,dailyTotal:0})
  expect(intelligence(data([a('done',{done:true})]),now)).toMatchObject({complete:true,allClear:true})
 })
})
