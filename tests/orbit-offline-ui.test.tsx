// @vitest-environment jsdom
import {QueryClient,QueryClientProvider} from '@tanstack/react-query'
import {render,fireEvent,screen,waitFor,cleanup} from '@testing-library/react'
import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest'
import {OrbitApp} from '../src/features/orbit/OrbitApp'
import {businessDate,loadOrbit,writeOrbit,type OrbitData,type Action} from '../src/features/orbit/orbitData'
import {readPending} from '../src/features/orbit/orbitOffline'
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
