import {describe,it,expect} from 'vitest'
import {projectTimeDay,projectTimeRange,categoryColor,dateShift} from '../src/features/orbit/timeOrbitModel'
import type {TimeLog} from '../src/features/orbit/orbitData'
const log=(id:string,started_at:string,ended_at:string,category='life'):TimeLog=>({id,title:id,started_at,ended_at,category,duration_minutes:1})
const logs=[log('cross','2026-12-02T03:00:00+09:00','2026-12-02T05:00:00+09:00'),log('overlap','2026-12-02T04:30:00+09:00','2026-12-02T06:00:00+09:00','game'),log('next','2026-12-03T03:00:00+09:00','2026-12-03T05:00:00+09:00'),log('invalid','bad','bad')]
describe('actual time orbit',()=>{
 it('clips 04:00 boundaries, counts coverage once and separately counts overlap',()=>{
 const d=projectTimeDay(logs,'2026-12-02')
 expect(d.records).toHaveLength(3)
 expect(d.covered/3600000).toBe(3);expect(d.total/3600000).toBe(3.5);expect(d.overlap/3600000).toBe(.5)
 expect(d.categories.life/3600000).toBe(2);expect(d.categories.game/3600000).toBe(1.5)
 expect(d.records.filter(r=>r.clipped)).toHaveLength(2)
 expect(d.segments.filter(s=>s.overlap)).toHaveLength(1)
 })
 it('keeps previous and next business day allocations and range totals',()=>{
 const d=projectTimeRange(logs,'2026-12-03',3)
 expect(d.map(x=>x.covered/3600000)).toEqual([1,3,1])
 expect(dateShift('2026-12-01',-1)).toBe('2026-11-30')
 expect(categoryColor('game')).not.toBe(categoryColor('life'))
 })
})
