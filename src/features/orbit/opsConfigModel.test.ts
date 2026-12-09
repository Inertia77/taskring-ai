import {describe,it,expect} from 'vitest'
import {opsChange,opsDraft,opsReadback,type OpsRow} from './opsConfigModel'
const before:OpsRow={id:'row',task_key:'event',game:'ZZZ',server:'GLOBAL',task_name:'活动',period:'3.4',task_type:'LIMITED_TIME',user_action:'DONE',archived_at:null,lifecycle_status:'ACTIVE',verification:'CONFIRMED',open_at:null,open_date:'2026-12-01',deadline_date:'2026-12-12',deadline_at:null,gameplay_end_at:null,claim_end_at:null,source_url:'https://example.com',notes:null,last_verified_at:null,last_verified_date:null}
const now=Date.parse('2026-12-10T00:00:00+09:00')
describe('limited date management',()=>{
 it('accepts date-only verified edits and keeps identity, server and completed state',()=>{
  const c=opsChange(before,{...opsDraft(before),deadline_date:'2026-12-13'},now,true)
  expect(c.expected).toEqual(before)
  expect(c.next).toMatchObject({id:'row',task_key:'event',server:'GLOBAL',user_action:'DONE',deadline_date:'2026-12-13',deadline_at:null,last_verified_date:'2026-12-10'})
  expect(opsReadback(c.next,c.next)).toBe(true)
  expect(opsReadback({...c.next,user_action:'NONE'},c.next)).toBe(false)
 })
 it('requires explicit attestation for changed confirmed dates and rejects malformed dates',()=>{
  expect(()=>opsChange(before,{...opsDraft(before),deadline_date:'2026-12-13'},now,false)).toThrow()
  expect(()=>opsChange(before,{...opsDraft(before),deadline_date:'2026-02-30'},now,true)).toThrow()
  expect(()=>opsChange(before,{...opsDraft(before),deadline_date:'2026-11-30'},now,true)).toThrow()
 })
 it('preserves unchanged exact time including seconds and refuses conflicting dates',()=>{
  const row={...before,deadline_at:'2026-12-12T03:04:32+00:00'}
  expect(opsChange(row,{...opsDraft(row),notes:'补充'},now,false).next.deadline_at).toBe(row.deadline_at)
  expect(()=>opsChange(row,{...opsDraft(row),deadline_date:'2026-12-13'},now,true)).toThrow()
  expect(opsChange(row,{...opsDraft(row),deadline_date:'2026-12-13',deadline_at:''},now,true).next.deadline_at).toBeNull()
 })
})
