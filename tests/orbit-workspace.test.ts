import { describe, expect, it } from 'vitest'
import { projectOrbit, patchTaskConfig, type Config, type TaskDraft } from '../src/features/orbit/orbitData'
const draft:TaskDraft={title:'新任务',mode:'daily',days:[],optional:false,domain:'生活',url:''}
describe('ORBIT workspace compatibility',()=>{
 it('keeps existing codes and unknown fields and never reuses retired codes',()=>{
  const config={tasks:[{id:'a',code:'t001',title:'旧任务',plan_mode:'weekly',days:[1]}],retired_task_codes:['t008'],extension:{v:1}}
  const added=patchTaskConfig(config,draft,null,['taskring_github_v2_2026-11-30_t012_d1'])
  expect(added.tasks?.at(-1)?.code).toBe('t013')
  expect(added).toMatchObject({extension:{v:1}})
  const edited=patchTaskConfig(added,draft,'a')
  expect(edited.tasks?.[0]).toMatchObject({id:'a',code:'t001',plan_mode:'weekly',days:[1],title:'新任务'})
  expect(config.tasks[0].title).toBe('旧任务')
 })
 it('projects fitness with the exact Classic key, ignoring reference rows',()=>{
  const config:Config={fitness:{sections:[{id:'training',name:'训练'}],days:{'3':{training:[{id:'a',title:'训练'},{id:'b',title:'参考',kindOfContent:'reference'}]}}}}
  const data=projectOrbit(config,{revision:1,state_meta:{taskring_github_v2_2026_ignored:{value:'1'},'taskring_github_v2_2026-11-30_fitness_d3_training_a':{value:'1'}}},[],[],[],Date.parse('2026-12-02T12:00:00+09:00'))
  expect(data.actions).toHaveLength(1)
  expect(data.actions[0]).toMatchObject({id:'taskring_github_v2_2026-11-30_fitness_d3_training_a',done:true,domain:'生活'})
 })
})
