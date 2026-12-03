// @vitest-environment jsdom
import {render,fireEvent,screen,cleanup} from '@testing-library/react'
import {afterEach,describe,it,expect} from 'vitest'
import {GroupWindow} from '../src/features/orbit/GroupWindow'
import type {Action} from '../src/features/orbit/orbitData'
afterEach(cleanup)
const items:Action[]=Array.from({length:8},(_,i)=>({id:String(i),title:'任务 '+i,domain:'事务',period:'daily',required:true,optional:false,done:false}))
const setup=(forceExpanded=false)=><GroupWindow title="事务" header={<h3>事务</h3>} items={items} secondaryCount={2} secondary={<details><summary>可选任务 2 项</summary><p>可选内容</p></details>} renderItems={rows=>rows.map(a=><label key={a.id}><input type="checkbox"/>{a.title}</label>)} forceExpanded={forceExpanded}/>
describe('compact group window',()=>{
 it('bounds initial rows, expands all, collapses without losing optional tasks or header',()=>{
  render(setup())
  expect(screen.getAllByRole('checkbox')).toHaveLength(3)
  expect(screen.getByText('可选任务 2 项')).toBeTruthy()
  fireEvent.click(screen.getByRole('button',{name:'显示全部：事务'}))
  expect(screen.getAllByRole('checkbox')).toHaveLength(8)
  fireEvent.click(screen.getByRole('button',{name:'精简分组：事务'}))
  expect(screen.getAllByRole('checkbox')).toHaveLength(3)
  fireEvent.click(screen.getByRole('button',{name:'收起分组：事务'}))
  expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
  expect(screen.getByRole('heading',{name:'事务'})).toBeTruthy()
  fireEvent.click(screen.getByRole('button',{name:'展开分组：事务'}))
  expect(screen.getAllByRole('checkbox')).toHaveLength(3)
 })
 it('search results override a collapsed group and expose all matches',()=>{
  const view=render(setup())
  fireEvent.click(screen.getByRole('button',{name:'收起分组：事务'}))
  view.rerender(setup(true))
  expect(screen.getAllByRole('checkbox')).toHaveLength(8)
  view.rerender(setup())
  expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
 })
})
