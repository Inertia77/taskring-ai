import { describe,it,expect } from 'vitest'
import {buildTimeLog} from '../src/features/orbit/orbitData'
describe('shared time ledger',()=>{
 const end=Date.parse('2026-12-02T03:50:00+09:00')
 const draft={id:'orbit-time-test',title:'学习',category:'language',start:end-120000,end,source:'manual' as const}
 it('uses the Classic business date, Monday cycle, and existing log shape',()=>{
  expect(buildTimeLog(draft,end)).toMatchObject({id:draft.id,cycle:'2026-11-30',day_id:2,duration_minutes:2,duration_seconds:120,status:'completed',source:'manual'})
 })
 it('rejects future and invalid durations',()=>{
  expect(()=>buildTimeLog({...draft,end:end+3600000},end)).toThrow()
  expect(()=>buildTimeLog({...draft,start:end},end)).toThrow()
  expect(()=>buildTimeLog({...draft,category:'unknown'},end)).toThrow()
 })
 it('maps game and fitness logs to Classic aggregate IDs',()=>{
  expect(buildTimeLog({...draft,category:'game'},end)).toMatchObject({kind:'gamequest',task_id:'gamequest-board'})
  expect(buildTimeLog({...draft,category:'body'},end)).toMatchObject({kind:'fitness',task_id:'fitness-training'})
 })
})
