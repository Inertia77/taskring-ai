import {describe,it,expect} from 'vitest'
import {strategySummary} from './strategyModel'
import {parseOrbitPage,orbitHash} from './orbitNavigation'
import type {Task,Project} from '../../data/models'
import type {ActiveTodayPlan} from '../../data/dailyPlans/models'
const task=(id:string,status:string,due_at:string|null,project_id:string|null=null)=>({id,title:id,status,due_at,project_id} as Task)
const project=(id:string,status:string,target_date:string|null)=>({id,title:id,status,target_date} as Project)
describe('strategy read model',()=>{
 it('preserves legacy domains link and personal weekly route',()=>{
  expect(parseOrbitPage('#orbit/domains')).toBe('strategy')
  expect(parseOrbitPage('#orbit/plan')).toBe('plan')
  expect(parseOrbitPage(orbitHash('strategy'))).toBe('strategy')
 })
 it('excludes terminal items, keeps date-only project deadlines in JST and separates completion',()=>{
  const tasks=[task('late','active','2026-12-09T01:00:00Z','p'),task('done','done',null,'p'),task('cancel','cancelled',null,'p'),task('undated','waiting',null)]
  const projects=[project('p','active','2026-12-09'),project('closed','done','2026-12-09')]
  const summary=strategySummary(tasks,projects,null,Date.parse('2026-12-09T12:00:00+09:00'))
  expect(summary.openTasks.map(t=>t.id)).toEqual(['late','undated'])
  expect(summary.openProjects.map(p=>p.id)).toEqual(['p'])
  expect(summary.projectRows[0]).toMatchObject({done:1,total:2})
  expect(summary.overdue.map(e=>e.id)).toEqual(['late'])
  expect(summary.soon.map(e=>e.id)).toEqual(['p'])
  expect(summary.timeline.at(-1)?.id).toBe('undated')
 })
 it('counts only outstanding published plan items, not hypothetical daily assignments',()=>{
  const plan={items:[{id:'x',current_state:'planned',task:task('a','active',null)},{id:'y',current_state:'done',task:task('b','done',null)},{id:'z',current_state:'planned',task:task('c','cancelled',null)}]} as ActiveTodayPlan
  expect(strategySummary([],[],plan,0).pendingPlan.map(i=>i.id)).toEqual(['x'])
 })
})
