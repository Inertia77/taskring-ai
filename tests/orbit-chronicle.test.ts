import {describe,it,expect} from 'vitest'
import {captureSnapshot,monthDays,shiftMonth,chronicleSummary} from '../src/features/orbit/chronicleModel'
import type {Action,OrbitData} from '../src/features/orbit/orbitData'
const a=(id:string,p:Partial<Action>={}):Action=>({id,title:id,domain:'生活',period:'daily',required:true,optional:false,done:true,...p})
describe('orbit chronicle',()=>{
 it('freezes actual daily scope and excludes AI and weekly obligations',()=>{
 const data:OrbitData={actions:[a('p'),a('f',{optional:true,required:false}),a('ai',{aiCollab:true}),a('w',{period:'weekly'})],date:'2026-12-11',revision:1,games:[]}
 const s=captureSnapshot(data);expect(s.rank).toBe('S');expect(s.scope.map(a=>a.id)).toEqual(['f','p']);expect(s.primary).toEqual({done:1,total:1})
 data.actions[0].done=false;expect(s.rank).toBe('S');expect(s.scope[1].done).toBe(true)
 })
 it('handles calendar offsets without fabricating missing records',()=>{expect(monthDays('2026-12').offset).toBe(1);expect(monthDays('2028-02').days.length).toBe(29);expect(shiftMonth('2026-12',1)).toBe('2027-01');expect(chronicleSummary([]).observed).toBe(0)})
})
