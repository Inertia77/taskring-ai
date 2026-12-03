import { describe, expect, it } from 'vitest'
import { businessDate, weekDate, routineKey, demoOrbit } from '../src/features/orbit/orbitData'
describe('Orbit compatibility',()=>{
  it('uses the Classic JST 04:00 boundary and Monday cycle',()=>{
    expect(businessDate(Date.parse('2026-12-02T03:59:59+09:00'))).toBe('2026-12-01')
    expect(businessDate(Date.parse('2026-12-02T04:00:00+09:00'))).toBe('2026-12-02')
    expect(weekDate('2026-12-02')).toBe('2026-11-30')
    expect(routineKey('weekly','zzz','weekly-bounty','2026-12-02')).toBe('taskring_github_v2_gqv4_weekly_2026-11-30_zzz_weekly-bounty')
  })
  it('includes A regular daily tasks in the mandatory total, not weekly or optional tasks',()=>{const actions=demoOrbit().actions.filter(a=>a.tier===2);expect(actions.filter(a=>a.period==='daily'&&!a.optional).every(a=>a.required)).toBe(true);expect(actions.filter(a=>a.period!=='daily'||a.optional).every(a=>!a.required)).toBe(true)})
})
