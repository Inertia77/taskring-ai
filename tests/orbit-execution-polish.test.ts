import {describe,it,expect} from 'vitest'
import {projectOrbit,type Config,type Action} from '../src/features/orbit/orbitData'
import {gameProgress} from '../src/features/orbit/orbitStats'
const now=Date.parse('2026-12-02T12:00:00+09:00')
describe('Classic execution semantics',()=>{
 it('weekly parent does not change independent child keys, unlike daily',()=>{
 const config:Config={tasks:[{id:'weekly',code:'t001',title:'weekly',plan_mode:'weekly',steps:[{id:'a',code:'s01',title:'child'}]},{id:'daily',code:'t002',title:'daily',plan_mode:'daily',days:[3],steps:[{id:'b',code:'s02'}]}]}
 const state=projectOrbit(config,{revision:1,state_meta:{'taskring_github_v2_2026-11-30_t001_s01_w':{value:'1'}}},[],[],[],now)
 expect(state.actions[0].keys).toEqual(['taskring_github_v2_2026-11-30_t001_next_week_done'])
 expect(state.actions[0].steps?.[0]).toMatchObject({key:'taskring_github_v2_2026-11-30_t001_s01_w',done:true})
 expect(state.actions[1].keys).toEqual(['taskring_github_v2_2026-11-30_t002_d3','taskring_github_v2_2026-11-30_t002_s02_d3'])
 })
 it('separates daily, weekly and limited tasks; only confirmed actionable deadlines are urgent',()=>{
 const base:Action={id:'1',title:'task',domain:'游戏',period:'daily',required:true,optional:false,done:true}
 const rows:Action[]=[base,{...base,id:'2',period:'weekly',done:false},{...base,id:'3',optional:true,done:false},{...base,id:'4',period:'limited',optional:true,done:false,deadlineMs:now+3600000},{...base,id:'5',period:'limited',optional:true,done:false,disabled:true,deadlineMs:now+3600000},{...base,id:'6',period:'limited',optional:true,done:false}]
 const r=gameProgress(rows,now)
 expect(r.regular).toEqual({done:1,total:2})
 expect(r.daily).toEqual({done:1,total:1});expect(r.weekly).toEqual({done:0,total:1});expect(r).not.toHaveProperty('all')
 expect(r.limited).toBe(2);expect(r.blockedLimited).toBe(1);expect(r.urgent.map(a=>a.id)).toEqual(['4'])
 })
})

describe('ORBIT activity readiness',()=>{
 it('uses explicit start instead of a stale UPCOMING tag, and separates verification and expiry',()=>{
 const g={game_key:'zzz',game_name:'game',play_tier:1,sort_order:1}
 const base={id:'1',game:'ZZZ',task_name:'event',user_action:'NONE',archived_at:null,updated_at:'2026-12-02T00:00:00Z',open_at:'2026-12-02T01:00:00Z',open_date:null,deadline_at:'2026-12-03T01:00:00Z',deadline_date:null,claim_end_at:null,gameplay_end_at:null,lifecycle_status:'UPCOMING',verification:'CONFIRMED',source_url:null}
 const result=projectOrbit({}, {revision:1,state_meta:{}},[],[g],[base,{...base,id:'2',open_at:'2026-12-03T01:00:00Z'},{...base,id:'3',verification:'TO_VERIFY'},{...base,id:'4',deadline_at:'2026-12-02T02:00:00Z'},{...base,id:'5',deadline_at:'invalid'},{...base,id:'6',open_at:'2026-12-01T00:00:00Z',deadline_at:'2026-12-01T12:00:00Z'}],now)
 expect(result.actions.map(a=>[a.opsState,a.disabled])).toEqual([['ready',false],['upcoming',true],['verify',true],['ready',false],['verify',true],['expired',true]])
 expect(result.actions[3].note).toContain('仅补记完成')
 expect(gameProgress(result.actions,now).limited).toBe(1)
 expect(gameProgress(result.actions,now).dueSoon.map(a=>a.id)).toEqual(['1'])
 })
})
