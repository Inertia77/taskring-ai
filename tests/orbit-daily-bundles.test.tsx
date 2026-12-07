// @vitest-environment jsdom
import {afterEach,describe,it,expect,vi} from 'vitest'
import {render,fireEvent,screen,cleanup} from '@testing-library/react'
import type {Action} from '../src/features/orbit/orbitData'
import {dailyBundles,bundleComplete,bundleChanges,matchingDailyRows} from '../src/features/orbit/dailyBundleModel'
import {DailyBundleCard} from '../src/features/orbit/DailyBundleCard'
const action=(id:string,patch:Partial<Action>={}):Action=>({id,title:id,domain:'游戏',period:'daily',game:'zzz',tier:1,required:true,optional:false,done:false,keys:[id],...patch})
afterEach(cleanup)
describe('daily game bundles',()=>{
 it('keeps games and obligation groups separate, excludes other task periods, and preserves identities',()=>{
  const rows=[action('签到',{done:true,note:'签到明细'}),action('体力'),action('自由挑战',{optional:true,required:false}),action('其他游戏',{game:'nte'}),action('周常',{period:'weekly'}),action('活动',{period:'limited'}),action('个人',{domain:'生活'})]
  const groups=dailyBundles(rows)
  expect(groups.map(g=>[g.key,g.items.length])).toEqual([['zzz:required',2],['zzz:free',1],['nte:required',1]])
  expect(bundleComplete(groups[0])).toBe(false)
  expect(bundleChanges(groups[0],true).map(a=>a.id)).toEqual(['体力'])
  expect(bundleChanges(groups[0],false).map(a=>a.id)).toEqual(['签到'])
  expect(matchingDailyRows(rows,a=>a.title==='体力').map(a=>a.id)).toEqual(['签到','体力'])
 })
 it('renders only one checkbox, discloses every original detail, and completes only unfinished members',()=>{
  const rows=[action('每日签到',{done:true,note:'保留备注'}),action('消耗体力',{url:'https://example.com/'})]
  const group=dailyBundles(rows)[0],apply=vi.fn()
  render(<DailyBundleCard group={group} name="绝区零" canAct={()=>true} apply={apply}/>)
  expect(screen.getAllByRole('checkbox')).toHaveLength(1)
  expect(screen.queryByText('每日签到')).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:/展开绝区零/}))
  expect(screen.getByText('每日签到')).toBeTruthy()
  expect(screen.getByText('保留备注')).toBeTruthy()
  expect(screen.getByRole('link').getAttribute('href')).toBe('https://example.com/')
  fireEvent.click(screen.getByRole('checkbox',{name:'绝区零 · 必要日常'}))
  expect(apply).toHaveBeenCalledWith([rows[1]],true)
 })
 it('can undo a fully completed group without altering unrelated tasks',()=>{
  const rows=[action('A',{done:true}),action('B',{done:true})],apply=vi.fn()
  render(<DailyBundleCard group={dailyBundles(rows)[0]} name="绝区零" canAct={()=>true} apply={apply}/>)
  fireEvent.click(screen.getByRole('checkbox',{name:'绝区零 · 必要日常'}))
  expect(apply).toHaveBeenCalledWith(rows,false)
 })
})
