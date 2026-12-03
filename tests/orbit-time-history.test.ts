import {describe,it,expect} from 'vitest'
import {correctTimeLog,planTimeChange,type TimeLog,type TimeChange} from '../src/features/orbit/orbitData'
const original:TimeLog={id:'original',title:'old',category:'game',kind:'gamequest',task_id:'original-task',source:'timer',started_at:'2026-12-01T01:00:00.000Z',ended_at:'2026-12-01T03:00:00.000Z',duration_minutes:120,duration_seconds:7200,cycle:'2026-11-30',day_id:2,status:'completed'}
const replacement=correctTimeLog(original,{id:'replacement',title:'corrected',start:Date.parse(original.started_at),end:Date.parse('2026-12-01T02:00:00Z')},Date.parse('2026-12-02T00:00:00Z'))
const change:TimeChange={original,replacement,deletedAt:'2026-12-02T00:00:00.000Z'}
describe('shared ledger historical changes',()=>{
 it('preserves associations while using a new ID and atomically tombstones the prior record',()=>{
  expect(replacement).toMatchObject({id:'replacement',category:'game',task_id:'original-task',source:'timer',duration_minutes:60,duration_seconds:3600})
  expect(planTimeChange({revision:5,time_logs:[original]},change)).toEqual({p_expected_revision:5,p_state_meta:{},p_time_logs:[replacement],p_time_logs_deleted:{original:change.deletedAt}})
 })
 it('acknowledges only an exact idempotent replacement with tombstone',()=>{
  expect(planTimeChange({revision:6,time_logs:[replacement],time_logs_deleted:{original:change.deletedAt}},change)).toBeNull()
  expect(()=>planTimeChange({revision:6,time_logs:[],time_logs_deleted:{original:change.deletedAt}},change)).toThrow()
  expect(()=>planTimeChange({revision:6,time_logs:[{...replacement,title:'changed'}],time_logs_deleted:{original:change.deletedAt}},change)).toThrow()
 })
 it('rejects stale original, reused ID, or independently changed record',()=>{
  expect(()=>planTimeChange({revision:5,time_logs:[{...original,title:'changed'}]},change)).toThrow()
  expect(()=>planTimeChange({revision:5,time_logs:[original,replacement]},change)).toThrow()
  expect(()=>correctTimeLog(original,{id:original.id,title:'wrong',start:1,end:2})).toThrow()
 })
 it('deletes only by tombstone without touching task states',()=>{
  const remove={original,deletedAt:change.deletedAt}
  expect(planTimeChange({revision:5,time_logs:[original]},remove)).toMatchObject({p_time_logs:null,p_state_meta:{},p_time_logs_deleted:{original:change.deletedAt}})
  expect(planTimeChange({revision:6,time_logs:[],time_logs_deleted:{original:change.deletedAt}},remove)).toBeNull()
 })
})
