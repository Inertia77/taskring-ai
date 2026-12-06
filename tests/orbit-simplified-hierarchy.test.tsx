// @vitest-environment jsdom
import {afterEach,describe,it,expect} from 'vitest'
import {render,fireEvent,screen,cleanup} from '@testing-library/react'
import {GroupWindow} from '../src/features/orbit/GroupWindow'
import {gameProgress,limitedGroup,limitedDisplayState,HOUR} from '../src/features/orbit/orbitStats'
import {priorityLabel} from '../src/features/orbit/taskDetailsModel'
import type {Action} from '../src/features/orbit/orbitData'
const now=Date.parse('2026-12-06T12:00:00+09:00')
const base:Action={id:'a',title:'task',domain:'游戏',period:'weekly',required:false,optional:false,done:false,tier:1}
afterEach(cleanup)
describe('simplified hierarchy',()=>{
 it('keeps historical rhythm and priority fields without exposing extra obligation levels',()=>{
  for(const lane of ['sprint','steady','wait']){
   const a={...base,lane,core:true,important:true}
   expect(priorityLabel(a)).toBe('必做')
   expect(priorityLabel({...a,optional:true})).toBe('可选')
  }
  expect(priorityLabel({...base,tier:2})).toBe('必做')
 })
 it('keeps actual activity eligibility distinct from user outcomes and counts',()=>{
  const event:Action={...base,period:'limited',optional:true,opsState:'ready',deadlineMs:now+2*HOUR}
  const cases:Action[]=[event,{...event,id:'later',openMs:now+HOUR},{...event,id:'expired',deadlineMs:now-1},{...event,id:'verify',opsState:'verify',disabled:true},{...event,id:'done',done:true},{...event,id:'skip',skipped:true}]
  expect(cases.map(a=>limitedGroup(a,now))).toEqual(['ready','blocked','blocked','blocked','processed','processed'])
  expect(cases.map(a=>limitedDisplayState(a,now))).toEqual(['ready','upcoming','expired','verify','done','skipped'])
  const stats=gameProgress([base,...cases],now)
  expect(stats.daily).toEqual({done:0,total:0})
  expect(stats.weekly).toEqual({done:0,total:1})
  expect(stats.limited).toBe(1)
  expect(stats.blockedLimited).toBe(3)
  expect(stats.dueSoon.map(a=>a.id)).toEqual(['a'])
  expect(stats).not.toHaveProperty('all')
 })
 it('shows all mandatory tasks by default but allows explicit collapse and compact event previews',()=>{
  const items=Array.from({length:8},(_,i)=>({...base,id:String(i),title:'任务 '+i}))
  const rows=(actions:Action[])=>actions.map(a=><p key={a.id}>{a.title}</p>)
  const view=(previewLimit:number|null)=><GroupWindow title="分组" header={<h3>分组</h3>} items={items} renderItems={rows} previewLimit={previewLimit}/>
  const result=render(view(null))
  expect(screen.getAllByText(/^任务 /)).toHaveLength(8)
  expect(screen.queryByRole('button',{name:/显示全部/})).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:'收起分组：分组'}))
  expect(screen.queryAllByText(/^任务 /)).toHaveLength(0)
  fireEvent.click(screen.getByRole('button',{name:'展开分组：分组'}))
  expect(screen.getAllByText(/^任务 /)).toHaveLength(8)
  result.rerender(view(3))
  expect(screen.getAllByText(/^任务 /)).toHaveLength(3)
  fireEvent.click(screen.getByRole('button',{name:'显示全部：分组'}))
  expect(screen.getAllByText(/^任务 /)).toHaveLength(8)
 })
})
