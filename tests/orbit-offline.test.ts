// @vitest-environment jsdom
import {describe,it,expect,beforeEach} from 'vitest'
import {createPending,canQueue,readPending,enqueuePending,removePending,classifyPending,projectPending,snapshotOrbit,readSnapshot,syncPending} from '../src/features/orbit/orbitOffline'
import {businessDate,type Action,type OrbitData} from '../src/features/orbit/orbitData'
const now=Date.now(),date=businessDate(now),id='taskring_github_v2_test'
const a:Action={id,title:'test',domain:'生活',period:'daily',required:true,optional:false,done:false,keys:[id],stateStamp:'original',configRevision:2}
const data:OrbitData={date,revision:1,actions:[a],games:[]}
beforeEach(()=>{localStorage.clear();sessionStorage.clear()})
describe('ORBIT offline safety',()=>{
 it('stores account-scoped commands and projects only matching baseline',()=>{
  const row=createPending(a,true,date,now)
  enqueuePending('user1',[row]);expect(readPending('user2')).toEqual([])
  expect(readPending('user1')).toEqual([row])
  expect(projectPending(data,[row],now).actions[0].done).toBe(true)
  expect(projectPending(data,[row],now+86400000).actions[0].done).toBe(false)
  expect(projectPending({...data,actions:[{...a,stateStamp:'changed'}]},[row]).actions[0].done).toBe(false)
  expect(removePending('user1',row)).toEqual([])
 })
 it('rejects stale dates, learning sequences, limited events and multi-key parent actions',()=>{
  expect(canQueue(a,'2000-01-01',now)).toBeFalsy()
  expect(canQueue({...a,period:'sequence'},date,now)).toBeFalsy()
  expect(canQueue({...a,keys:[id,id+'child']},date,now)).toBeFalsy()
  expect(canQueue({...a,disabled:true},date,now)).toBeFalsy()
 })
 it('does not overwrite a changed record even if its boolean value is unchanged',()=>{
  const row=createPending(a,true,date,now)
  expect(classifyPending(row,data,now)).toBe('ready')
  expect(classifyPending(row,{...data,actions:[{...a,stateStamp:'ABA'}]},now)).toBe('conflict')
  expect(classifyPending(row,{...data,actions:[{...a,configRevision:3}]},now)).toBe('conflict')
  expect(classifyPending(row,{...data,actions:[{...a,done:true}]},now)).toBe('already')
  expect(classifyPending({...row,date:'2000-01-01'},data,now)).toBe('expired')
 })
 it('does not copy configuration or links into the session snapshot',()=>{
  snapshotOrbit('user1',{...data,actions:[{...a,url:'https://example.com'}],workspace:{configuration:{},config_revision:2}})
  const snap=readSnapshot('user1')!
  expect(snap.workspace).toBeUndefined();expect(snap.actions[0].url).toBeUndefined()
  expect(readSnapshot('user2')).toBeUndefined()
 })
 it('acknowledges only verified writes, leaves conflicts untouched',async()=>{
  const row=createPending(a,true,date,now)
  let calls=0
  const result=await syncPending('user1',[row],{load:async()=>data,write:async()=>{calls++;return {...data,actions:[{...a,done:true,stateStamp:'new'}]}}})
  expect(calls).toBe(1);expect(result.acknowledged).toEqual([row])
  const conflict=await syncPending('user1',[row],{load:async()=>({...data,actions:[{...a,stateStamp:'changed'}]}),write:async()=>{throw Error('must not write')}})
  expect(conflict.acknowledged).toEqual([]);expect(conflict.blocked).toHaveLength(1)
 })
})
