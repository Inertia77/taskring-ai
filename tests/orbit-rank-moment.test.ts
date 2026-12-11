import {describe,it,expect} from 'vitest'
import {bonusRank,rankMomentKey,rankMomentSpec,quietMoment} from '../src/features/orbit/rankMomentModel'
describe('rank moments',()=>{
 it('preserves A as the existing original moment and layers only bonus ranks',()=>{expect(bonusRank('A')).toBeNull();expect(bonusRank('voyaging')).toBeNull();expect(bonusRank('A+')).toBe('A+');expect(bonusRank('S+')).toBe('S+');expect(rankMomentSpec['S+'].particles).toBeGreaterThan(rankMomentSpec.S.particles)})
 it('deduplicates by account, business day and rank',()=>{expect(rankMomentKey('a','2026-12-11','S')).not.toBe(rankMomentKey('a','2026-12-11','S+'));expect(rankMomentKey('a','2026-12-11','S')).not.toBe(rankMomentKey('b','2026-12-11','S'))})
 it('does not auto-play bonus moments in JST quiet hours',()=>{expect(quietMoment(Date.parse('2026-12-11T23:00:00+09:00'))).toBe(true);expect(quietMoment(Date.parse('2026-12-12T06:59:00+09:00'))).toBe(true);expect(quietMoment(Date.parse('2026-12-12T12:00:00+09:00'))).toBe(false)})
})
