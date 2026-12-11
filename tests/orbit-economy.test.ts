import {describe,it,expect} from 'vitest'
import {economyProjects} from '../src/features/orbit/economyModel'
import type {Project,Task} from '../src/data/models'
describe('economic venture projection',()=>{
 it('uses only explicitly staged native projects and their existing linked tasks',()=>{
  const p=(id:string,stage:string|null,status='active')=>({id,venture_stage:stage,status,title:id} as Project)
  const t=(id:string,project_id:string,status='active')=>({id,project_id,status,title:id} as Task)
  const rows=economyProjects([p('e','validation'),p('other',null),p('closed','operation','done')],[t('done','e','done'),t('next','e'),t('ignored','e','cancelled'),t('unrelated','other')])
  expect(rows.map(r=>r.project.id)).toEqual(['e','closed'])
  expect(rows[0]).toMatchObject({stage:'validation',done:1,total:2,next:{id:'next'},closed:false})
  expect(rows[1].closed).toBe(true)
 })
})
