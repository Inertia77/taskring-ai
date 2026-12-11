import {describe,expect,it} from 'vitest'
import {initialDevelopmentPolicy,validateDevelopmentPolicy,policyForDate,nextDevelopmentWeek} from '../src/features/orbit/developmentPolicy'
import {applyConfigPatch} from '../src/features/orbit/configPatch'
import {developmentProgress,developmentActions} from '../src/features/orbit/developmentModel'
describe('configurable development policy',()=>{
 const next={...initialDevelopmentPolicy,effectiveFrom:'2026-12-21',exerciseDays:[1,4],exerciseMinutes:25,ventureDays:[1,5],creatorDays:1,economyDays:1,ventureMinutes:35,allowResult:false}
 it('uses the next week and preserves previous weeks',()=>{const base={tasks:[]};const patch={version:1,operations:[{type:'developmentPolicy',policy:next}]};const {configuration}=applyConfigPatch(base,patch,'2026-12-15');expect(configuration.tasks).toEqual([]);expect(policyForDate('2026-12-14',configuration.developmentPolicies)?.exerciseMinutes).toBe(15);expect(policyForDate('2026-12-21',configuration.developmentPolicies)?.exerciseMinutes).toBe(25);expect(nextDevelopmentWeek('2026-12-20')).toBe('2026-12-21');expect(()=>applyConfigPatch(base,patch,'2026-12-21')).toThrow()})
 it('rejects impossible quota and malformed days',()=>{expect(()=>validateDevelopmentPolicy({...next,creatorDays:2,economyDays:2})).toThrow();expect(()=>validateDevelopmentPolicy({...next,exerciseDays:[1,1]})).toThrow()})
 it('adjusts actual derived tasks and disables tracks',()=>{const p=developmentProgress([],'2026-12-21',[],[next]);expect(developmentActions(p,'2026-12-21').map(a=>a.title)).toContain('身体激活｜25分钟');const off=developmentProgress([],'2026-12-21',[],[{...next,exerciseEnabled:false,ventureEnabled:false}]);expect(developmentActions(off,'2026-12-21')).toEqual([])})
})
