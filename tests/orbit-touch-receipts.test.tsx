// @vitest-environment jsdom
import {afterEach,describe,it,expect,vi} from 'vitest'
import {render,fireEvent,screen,cleanup} from '@testing-library/react'
import {GuardedCheck} from '../src/features/orbit/GuardedCheck'
import {addReceipt,makeReceipt,readReceipts,saveReceipts,restoreReceipt} from '../src/features/orbit/actionReceipts'
import {demoOrbit} from '../src/features/orbit/orbitData'
import {withLimitedOutcome} from '../src/features/orbit/limitedOutcome'
afterEach(()=>{cleanup();localStorage.clear()})
describe('ORBIT task touch safety',()=>{
 it('only the explicit control toggles; task text is not a checkbox label',()=>{
  const change=vi.fn()
  render(<div><GuardedCheck label="任务名称" checked={false} onChange={change}/><strong>任务名称</strong></div>)
  fireEvent.click(screen.getByText('任务名称'))
  expect(change).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('checkbox',{name:'任务名称'}))
  expect(change).toHaveBeenCalledTimes(1)
 })
 it('suppresses click after pointer cancellation while preserving keyboard/synthetic activation',()=>{
  const change=vi.fn()
  render(<GuardedCheck label="活动" checked={false} onChange={change}/>)
  const input=screen.getByRole('checkbox',{name:'活动'})
  fireEvent.pointerCancel(input)
  fireEvent.click(input,{detail:1})
  expect(change).not.toHaveBeenCalled()
  fireEvent.click(input,{detail:0})
  expect(change).toHaveBeenCalledTimes(1)
 })
})
describe('Recent action receipts',()=>{
 it('restores a skipped activity only when its observed post-write state still matches',()=>{
  const data=demoOrbit(),a=data.actions.find(x=>x.period==='limited')!
  const next=withLimitedOutcome(a,'SKIP')
  const after={...data,actions:data.actions.map(x=>x.id===a.id?next:x)}
  const receipt=makeReceipt('1',data.date,[a],after,false,'SKIP')
  expect(receipt.title).toBe(a.title)
  expect(receipt.verb).toBe('已标记不做')
  expect(restoreReceipt(receipt,[receipt],after)?.before).toBe('NONE')
  expect(restoreReceipt(receipt,[receipt],data)).toBeNull()
  expect(restoreReceipt(receipt,[receipt],{...after,date:'1900-01-01'})).toBeNull()
  const newer=makeReceipt('2',data.date,[next],data,false,'NONE')
  expect(restoreReceipt(receipt,addReceipt([receipt],newer),after)).toBeNull()
  saveReceipts('one',[receipt])
  expect(readReceipts('one')).toEqual([receipt])
  expect(readReceipts('two')).toEqual([])
 })
 it('does not silently restore sequences or compound parent states',()=>{
  const data=demoOrbit(),a=data.actions.find(x=>x.period==='sequence')!
  const after={...data,actions:data.actions.map(x=>x.id===a.id?{...x,done:true}:x)}
  const receipt=makeReceipt('seq',data.date,[{...a,sequence:{itemId:'l',date:data.date}}],after,true)
  expect(restoreReceipt(receipt,[receipt],after)).toBeNull()
 })
})
