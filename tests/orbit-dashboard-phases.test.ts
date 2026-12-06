import {describe,it,expect} from 'vitest'
import {phaseProgress,dashboardDecision} from '../src/features/orbit/dashboardPhaseModel'
import type {Action,OrbitData} from '../src/features/orbit/orbitData'
const now=Date.parse('2026-12-06T15:00:00+09:00')
const a=(id:string,patch:Partial<Action>={}):Action=>({id,title:id,domain:'游戏',period:'daily',required:true,optional:false,done:false,tier:1,...patch})
describe('dashboard phases',()=>{
 it('keeps daily, weekly and selected limited obligations separate; excludes settled and unready events',()=>{
  const actions=[a('daily',{done:true}),a('week',{period:'weekly',required:false}),a('guild',{tier:3}),a('free',{tier:3,optional:true,required:false}),a('optional week',{optional:true,period:'weekly',done:true}),a('event',{period:'limited',required:false,deadlineMs:now+3600000}),a('future',{period:'limited',required:false,disabled:true,opsState:'upcoming'}),a('free event',{period:'limited',required:false,optional:true}),a('done event',{period:'limited',required:false,done:true}),a('skipped',{period:'limited',required:false,optional:true,skipped:true}),a('sleep',{tier:5})]
  expect(phaseProgress(actions,false,now)).toMatchObject({daily:{done:1,total:2},weekly:{done:0,total:1},limited:{ready:1,waiting:1}})
  expect(phaseProgress(actions,true,now)).toMatchObject({daily:{done:0,total:1},weekly:{done:1,total:1},limited:{ready:1,waiting:0}})
  const data:OrbitData={actions,games:[],date:'2026-12-06',revision:1}
  expect(dashboardDecision(data,now).kind).toBe('urgent')
  data.actions=actions.filter(x=>x.id!=='event').map(x=>x.required&&!x.optional?{...x,done:true}:x)
  expect(dashboardDecision(data,now).kind).toBe('weekly-games')
  expect(dashboardDecision({...data,date:'2026-12-07'},now).kind).toBe('clear')
  expect(dashboardDecision(data,now).necessary.weekly.total).toBe(1)
 })
})
