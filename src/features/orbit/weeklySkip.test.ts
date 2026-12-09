import {describe,it,expect} from 'vitest'
import {routineKey,businessDate,type Action,type OrbitData} from './orbitData'
import {canSkipWeekly,weeklySkipKey,withActionOutcome,isSettled,limitedOutcome} from './limitedOutcome'
import {executionStats} from './orbitStats'
import {makeReceipt,restoreReceipt} from './actionReceipts'
const task:Action={id:'week',title:'自由周常',domain:'游戏',period:'weekly',optional:true,required:false,done:false,game:'zzz',tier:1}
describe('free weekly skip',()=>{
 it('is isolated by the existing Monday 04:00 JST business-week boundary',()=>{
  const key=(d:string)=>weeklySkipKey(routineKey('weekly','zzz','challenge',businessDate(Date.parse(d))))
  expect(key('2026-12-07T04:00:00+09:00')).toBe(key('2026-12-14T03:59:59+09:00'))
  expect(key('2026-12-14T04:00:00+09:00')).not.toBe(key('2026-12-14T03:59:59+09:00'))
  expect(key('2026-12-07T04:00:00+09:00')).not.toBe(routineKey('weekly','zzz','challenge','2026-12-07'))
 })
 it('skips only optional weekly game routines without creating completion credit',()=>{
  expect(canSkipWeekly(task)).toBe(true)
  for(const a of [{...task,optional:false},{...task,period:'daily' as const},{...task,domain:'生活' as const},{...task,period:'limited' as const}])expect(canSkipWeekly(a)).toBe(false)
  const skipped=withActionOutcome(task,'SKIP')
  expect(isSettled(skipped)).toBe(true)
  expect(limitedOutcome(skipped)).toBe('SKIP')
  expect(executionStats([skipped])).toEqual({done:0,total:1})
  expect(skipped.opsState).toBeUndefined()
  expect(isSettled(withActionOutcome(skipped,'NONE'))).toBe(false)
  expect(withActionOutcome(skipped,'DONE')).toMatchObject({done:true,skipped:false})
 })
 it('restores explicit skip through receipt without changing the completion definition',()=>{
  const data:OrbitData={actions:[withActionOutcome(task,'SKIP')],games:[],date:'2026-12-09',revision:1,refs:[]}
  const receipt=makeReceipt('r',data.date,[task],data,false,'SKIP')
  expect(receipt.verb).toBe('已标记不做')
  expect(restoreReceipt(receipt,[receipt],data)?.before).toBe('NONE')
 })
})
