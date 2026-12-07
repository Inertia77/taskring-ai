import {describe,it,expect} from 'vitest'
import {demoOrbit} from '../src/features/orbit/orbitData'
import {dialArc,dialProgress,fraction} from '../src/features/orbit/starDialModel'
describe('star dial model',()=>{
 it('derives mandatory counts from confirmed daily bundles and keeps S/A daily separate from optional and weekly',()=>{
  const data=demoOrbit(),stats=dialProgress(data)
  expect(stats.core).toEqual({done:2,total:12})
  expect(stats.tiers.map(t=>[t.done,t.total])).toEqual([[0,3],[0,4],[0,0],[0,0]])
  expect(stats.domains.map(d=>d.key)).toEqual(['事务','成长','生活'])
  const before=stats.core
  data.actions.push({id:'optional-invariant',title:'optional',domain:'游戏',tier:2,period:'daily',required:true,optional:true,done:false})
  expect(dialProgress(data).core).toEqual(before)
  expect(dialProgress(data).tiers[1].total).toBe(4)
  data.actions=data.actions.map(a=>a.game==='zzz'&&a.period==='daily'&&!a.optional?{...a,done:true}:a)
  expect(dialProgress(data).core).toEqual({done:3,total:12})
  expect(dialProgress(data).tiers[0]).toMatchObject({done:1,total:3})
 })
 it('clamps completion fractions and avoids invalid arcs when no tasks exist',()=>{
  expect(fraction(0,0)).toBe(0);expect(fraction(2,1)).toBe(1);expect(fraction(-1,5)).toBe(0)
  expect(dialArc(90,0,0)).toBe('');expect(dialArc(90,0,80)).toMatch(/^M .* A 90 90 0 0 1 /)
  expect(dialArc(90,0,240)).toMatch(/ A 90 90 0 1 1 /)
 })
})
