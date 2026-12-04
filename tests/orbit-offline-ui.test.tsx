// @vitest-environment jsdom
import {QueryClient,QueryClientProvider} from '@tanstack/react-query'
import {render,fireEvent,screen,waitFor,cleanup} from '@testing-library/react'
import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest'
import {OrbitApp} from '../src/features/orbit/OrbitApp'
import {businessDate,loadOrbit,writeOrbit,type OrbitData,type Action} from '../src/features/orbit/orbitData'
import {readPending,readRecovery,createPending,enqueueRecovery} from '../src/features/orbit/orbitOffline'
vi.mock('../src/features/orbit/orbitData',async importOriginal=>{
 const actual=await importOriginal<typeof import('../src/features/orbit/orbitData')>()
 return {...actual,loadOrbit:vi.fn(),writeOrbit:vi.fn()}
})
const uid='orbit-offline-test',id='taskring_github_v2_offline_test'
let server:OrbitData
const query=()=>new QueryClient({defaultOptions:{queries:{retry:false},mutations:{retry:false}}})
beforeEach(()=>{
 localStorage.clear();sessionStorage.clear();vi.clearAllMocks()
 const a:Action={id,title:'离线测试任务',domain:'生活',period:'daily',required:true,optional:false,done:false,keys:[id],stateStamp:'original',configRevision:1}
 server={date:businessDate(),revision:1,actions:[a],games:[]}
 vi.mocked(loadOrbit).mockImplementation(async()=>server)
 vi.mocked(writeOrbit).mockImplementation(async(_uid,_actions,value)=>{server={...server,revision:2,actions:[{...server.actions[0],done:value,stateStamp:'updated'}]};return server})
})
afterEach(()=>{cleanup();window.history.replaceState(null,'',window.location.pathname+window.location.search)})
describe('offline UI and recovery',()=>{
 it('projects independent online checks immediately, serializes writes, and keeps successful operations quiet',async()=>{
  const second={...server.actions[0],id:'taskring_github_v2_second',keys:['taskring_github_v2_second'],title:'第二项测试任务'}
  server={...server,actions:[...server.actions,second]}
  let release:()=>void=()=>{}
  const gate=new Promise<void>(resolve=>{release=resolve})
  vi.mocked(writeOrbit).mockImplementation(async(_uid,actions,value)=>{
   if(actions[0].id===id)await gate
   server={...server,revision:server.revision+1,actions:server.actions.map(a=>actions.some(x=>x.id===a.id)?{...a,done:value,stateStamp:'updated'}:a)}
   return server
  })
  const qc=query()
  render(<QueryClientProvider client={qc}><OrbitApp userId={uid} online/></QueryClientProvider>)
  fireEvent.click(await screen.findByRole('button',{name:/查看今日行动/}))
  fireEvent.click(await screen.findByRole('checkbox',{name:/离线测试任务/}))
  expect(screen.queryByRole('checkbox',{name:/离线测试任务/})).toBeNull()
  const cb=screen.getByRole('checkbox',{name:/第二项测试任务/}) as HTMLInputElement
  expect(cb.disabled).toBe(false)
  expect(document.querySelector('.or-stellar-fx')?.getAttribute('data-sync')).toBe('pending')
  fireEvent.click(cb)
  expect(document.querySelectorAll('.or-stellar-fx')).toHaveLength(1)
  expect(document.querySelector('.or-stellar-copy')?.textContent).toContain('第二项测试任务')
  expect(screen.queryByRole('checkbox',{name:/第二项测试任务/})).toBeNull()
  await waitFor(()=>expect(writeOrbit).toHaveBeenCalledTimes(1))
  expect(server.actions.every(a=>!a.done)).toBe(true)
  expect(readRecovery(uid)).toHaveLength(2)
  expect(readPending(uid)).toHaveLength(0)
  expect(screen.queryByRole('region',{name:'在线操作恢复'})).toBeNull()
  const leaving=new Event('beforeunload',{cancelable:true})
  window.dispatchEvent(leaving)
  expect(leaving.defaultPrevented).toBe(true)
  release()
  await waitFor(()=>expect(server.actions.every(a=>a.done)).toBe(true))
  await waitFor(()=>expect(screen.queryByText(/同步中 · 2 项|同步中 · 1 项/)).toBeNull())
  expect(writeOrbit).toHaveBeenCalledTimes(2)
  expect(readRecovery(uid)).toHaveLength(0)
  await waitFor(()=>{const leaving=new Event('beforeunload',{cancelable:true});window.dispatchEvent(leaving);expect(leaving.defaultPrevented).toBe(false)})
  expect(document.querySelector('.or-toast')).toBeNull()
  qc.clear()
 })
 it('restores an unconfirmed online check after a failed write',async()=>{
  vi.mocked(writeOrbit).mockRejectedValueOnce(new Error('network'))
  const qc=query()
  render(<QueryClientProvider client={qc}><OrbitApp userId={uid} online/></QueryClientProvider>)
  fireEvent.click(await screen.findByRole('button',{name:/查看今日行动/}))
  fireEvent.click(await screen.findByRole('checkbox',{name:/离线测试任务/}))
  expect(screen.queryByRole('checkbox',{name:/离线测试任务/})).toBeNull()
  await screen.findByText('同步未确认，请刷新核对')
  expect(document.querySelector('.or-stellar-fx')).toBeNull()
  const restored=await screen.findByRole('checkbox',{name:/离线测试任务/}) as HTMLInputElement
  expect(restored.checked).toBe(false)
  expect(server.actions[0].done).toBe(false)
  expect(readRecovery(uid)).toHaveLength(1)
  expect(screen.getByRole('region',{name:'在线操作恢复'})).toBeTruthy()
  qc.clear()
 })
 it('recovers a persisted online intent after restart only after explicit reconciliation',async()=>{
  enqueueRecovery(uid,createPending(server.actions[0],true,server.date))
  const qc=query()
  render(<QueryClientProvider client={qc}><OrbitApp userId={uid} online/></QueryClientProvider>)
  await screen.findByRole('button',{name:/查看今日行动/})
  expect(readRecovery(uid)).toHaveLength(1)
  expect(writeOrbit).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button',{name:'核对并恢复'}))
  await waitFor(()=>expect(readRecovery(uid)).toHaveLength(0))
  expect(writeOrbit).toHaveBeenCalledTimes(1)
  expect(server.actions[0].done).toBe(true)
  expect(screen.queryByRole('region',{name:'在线操作恢复'})).toBeNull()
  qc.clear()
 })
 it('acknowledges a committed online intent without writing it again',async()=>{
  enqueueRecovery(uid,createPending(server.actions[0],true,server.date))
  server={...server,revision:2,actions:[{...server.actions[0],done:true,stateStamp:'committed before restart'}]}
  const qc=query()
  render(<QueryClientProvider client={qc}><OrbitApp userId={uid} online/></QueryClientProvider>)
  await screen.findByRole('button',{name:/查看今日行动/})
  fireEvent.click(screen.getByRole('button',{name:'核对并恢复'}))
  await waitFor(()=>expect(readRecovery(uid)).toHaveLength(0))
  expect(writeOrbit).not.toHaveBeenCalled()
  qc.clear()
 })
 it('retains a conflicting online intent without overwriting another terminal',async()=>{
  enqueueRecovery(uid,createPending(server.actions[0],true,server.date))
  server={...server,revision:2,actions:[{...server.actions[0],stateStamp:'changed elsewhere'}]}
  const qc=query()
  render(<QueryClientProvider client={qc}><OrbitApp userId={uid} online/></QueryClientProvider>)
  await screen.findByRole('button',{name:/查看今日行动/})
  fireEvent.click(screen.getByRole('button',{name:'核对并恢复'}))
  await screen.findByText(/云端状态或配置已变化/)
  expect(readRecovery(uid)).toHaveLength(1)
  expect(writeOrbit).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button',{name:'移除记录'}))
  expect(readRecovery(uid)).toHaveLength(0)
  qc.clear()
 })
 it('shows pending completion offline and automatically verifies after reconnection',async()=>{
  const qc=query(),view=(online:boolean)=><QueryClientProvider client={qc}><OrbitApp userId={uid} online={online}/></QueryClientProvider>
  const app=render(view(true))
  fireEvent.click(await screen.findByRole('button',{name:/查看今日行动/}))
  const cb=await screen.findByRole('checkbox',{name:/离线测试任务/}) as HTMLInputElement
  app.rerender(view(false))
  fireEvent.click(cb)
  expect(cb.checked).toBe(true);expect(readPending(uid)).toHaveLength(1);expect(writeOrbit).not.toHaveBeenCalled()
  expect(screen.getByRole('region',{name:'待同步操作'})).toBeTruthy()
  fireEvent.click(screen.getByRole('button',{name:'星环'}))
  expect(screen.getByRole('img',{name:'核心完成 0/1'})).toBeTruthy()
  expect(screen.getByText(/未计入云端完成度/)).toBeTruthy()
  app.rerender(view(true))
  await waitFor(()=>expect(readPending(uid)).toHaveLength(0))
  expect(writeOrbit).toHaveBeenCalledTimes(1);expect(screen.getByRole('img',{name:'核心完成 1/1'})).toBeTruthy()
  fireEvent.click(screen.getByRole('button',{name:/查看今日行动/}));fireEvent.click(screen.getByRole('checkbox',{name:'显示已完成'}));expect((screen.getByRole('checkbox',{name:/离线测试任务/}) as HTMLInputElement).checked).toBe(true)
  qc.clear()
 })
 it('preserves a conflict for manual review and does not write',async()=>{
  const qc=query(),view=(online:boolean)=><QueryClientProvider client={qc}><OrbitApp userId={uid} online={online}/></QueryClientProvider>
  const app=render(view(true))
  fireEvent.click(await screen.findByRole('button',{name:/查看今日行动/}))
  const cb=await screen.findByRole('checkbox',{name:/离线测试任务/})
  app.rerender(view(false));fireEvent.click(cb)
  server={...server,revision:2,actions:[{...server.actions[0],stateStamp:'changed elsewhere'}]}
  app.rerender(view(true))
  await screen.findByText(/云端状态或配置已变化/)
  expect(readPending(uid)).toHaveLength(1);expect(writeOrbit).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button',{name:'撤回本地'}))
  expect(readPending(uid)).toHaveLength(0)
  qc.clear()
 })
})
