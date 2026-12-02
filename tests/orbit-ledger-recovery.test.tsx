// @vitest-environment jsdom
import {render,screen,fireEvent,cleanup,waitFor} from '@testing-library/react'
import {describe,it,expect,vi,beforeEach,afterEach} from 'vitest'
import {LedgerControls} from '../src/features/orbit/LedgerControls'
import {demoOrbit,type TimeDraft} from '../src/features/orbit/orbitData'
const uid='test-ledger',key='taskring-orbit-manual-v1:'+uid,timer='taskring-orbit-timer-v1:'+uid
beforeEach(()=>{sessionStorage.clear();localStorage.clear()})
afterEach(()=>{cleanup();vi.restoreAllMocks()})
const view=(onSave:(draft:TimeDraft)=>Promise<boolean>)=><LedgerControls uid={uid} demo={false} online busy={false} data={demoOrbit()} onSave={onSave}/>
describe('ledger recovery',()=>{
 it('keeps a manual draft stable across remount and clears only after verified success',async()=>{
  const save=vi.fn<(draft:TimeDraft)=>Promise<boolean>>().mockResolvedValueOnce(false).mockResolvedValueOnce(true)
  const first=render(view(save))
  fireEvent.click(screen.getByRole('button',{name:'手动补记'}))
  fireEvent.change(screen.getByLabelText('记录标题'),{target:{value:'manual entry'}})
  fireEvent.click(screen.getByRole('button',{name:'保存补记'}))
  await screen.findByText(/尚未确认，已保留/)
  const draft=JSON.parse(localStorage.getItem(key)!)
  expect(draft.title).toBe('manual entry');first.unmount()
  render(view(save))
  expect(screen.getByLabelText('记录标题')).toHaveProperty('value','manual entry')
  fireEvent.click(screen.getByRole('button',{name:'重试保存'}))
  await waitFor(()=>expect(localStorage.getItem(key)).toBeNull())
  expect(save).toHaveBeenCalledTimes(2);expect(save.mock.calls[0][0]).toEqual(save.mock.calls[1][0])
 })
 it('does not send a manual write if durable local storage fails',async()=>{
  const save=vi.fn<(draft:TimeDraft)=>Promise<boolean>>().mockResolvedValue(true)
  render(view(save))
  fireEvent.click(screen.getByRole('button',{name:'手动补记'}))
  fireEvent.change(screen.getByLabelText('记录标题'),{target:{value:'manual entry'}})
  vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('storage unavailable')})
  fireEvent.click(screen.getByRole('button',{name:'保存补记'}))
  await screen.findByRole('alert');expect(save).not.toHaveBeenCalled()
 })
 it('does not freeze an unsubmitted overlong timer into an unrecoverable ended state',async()=>{
  sessionStorage.setItem(timer,JSON.stringify({id:'t1',title:'long',category:'life',start:Date.now()-90000*1000}))
  const save=vi.fn<(draft:TimeDraft)=>Promise<boolean>>().mockResolvedValue(true)
  render(view(save))
  fireEvent.click(screen.getByRole('button',{name:'结束并保存'}))
  await screen.findByRole('alert')
  expect(save).not.toHaveBeenCalled();expect(JSON.parse(sessionStorage.getItem(timer)!).end).toBeUndefined()
  expect((screen.getByRole('button',{name:'取消计时'}) as HTMLButtonElement).disabled).toBe(false)
 })
})

it('keeps an active timer after unmount and migrates legacy session draft on confirmed save',async()=>{
 const draft={id:'old-timer',title:'old entry',category:'life',start:Date.now()-120000}
 sessionStorage.setItem(timer,JSON.stringify(draft))
 const save=vi.fn<(draft:TimeDraft)=>Promise<boolean>>().mockResolvedValueOnce(false).mockResolvedValueOnce(true)
 const first=render(view(save))
 fireEvent.click(screen.getByRole('button',{name:'结束并保存'}))
 await screen.findByText(/尚未确认，已保留/)
 expect(localStorage.getItem(timer)).toBeTruthy();expect(sessionStorage.getItem(timer)).toBeNull()
 first.unmount();render(view(save));fireEvent.click(screen.getByRole('button',{name:'重试保存'}))
 await waitFor(()=>expect(localStorage.getItem(timer)).toBeNull())
 expect(save.mock.calls[0][0]).toEqual(save.mock.calls[1][0])
})
