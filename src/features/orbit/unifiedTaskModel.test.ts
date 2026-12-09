import {describe,it,expect} from 'vitest'
import {unifiedTasks} from './unifiedTaskModel'
import type {Action,OrbitData} from './orbitData'
import {strategySummary} from './strategyModel'
import type {Task} from '../../data/models'
import type {ActiveTodayPlan} from '../../data/dailyPlans/models'
const now=Date.parse('2026-12-10T12:00:00+09:00')
const action=(id:string,partial:Partial<Action>={}):Action=>({id,title:id,domain:'事务',period:'daily',required:true,optional:false,done:false,...partial})
const data=(actions:Action[]):OrbitData=>({actions,games:[],date:'2026-12-10',revision:0})
describe('unified task view',()=>{
 it('keeps source, necessity and processed state separate',()=>{
  const rows=unifiedTasks(data([action('personal'),action('study',{period:'sequence'}),action('game',{domain:'游戏',tier:1,period:'weekly',optional:true,skipped:true}),action('ai',{aiCollab:true}),action('sleep',{domain:'游戏',tier:5})]),undefined,now)
  expect(rows).toHaveLength(4)
  expect(rows.find(r=>r.title==='study')).toMatchObject({source:'study',obligation:'required'})
  expect(rows.find(r=>r.title==='game')).toMatchObject({source:'game',state:'skipped',obligation:'optional'})
  expect(rows.find(r=>r.title==='ai')).toMatchObject({source:'ai',obligation:'independent'})
 })
 it('does not double count native tasks on the published daily plan',()=>{
  const task={id:'t',title:'native task',status:'active',due_at:null,project_id:null,not_before:null} as Task
  const summary=strategySummary([task],[],{items:[{id:'p',current_state:'planned',task}]} as ActiveTodayPlan,now)
  const rows=unifiedTasks(undefined,summary,now)
  expect(rows).toHaveLength(1)
  expect(rows[0]).toMatchObject({key:'native:t',source:'native',state:'pending',obligation:'independent'})
  expect(rows[0].context).toContain('今日已安排')
 })
})
