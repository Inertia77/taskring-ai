// @vitest-environment jsdom
import {QueryClient,QueryClientProvider} from '@tanstack/react-query'
import {render,fireEvent,screen,cleanup} from '@testing-library/react'
import {afterEach,describe,it,expect,vi} from 'vitest'
import {OrbitApp} from '../src/features/orbit/OrbitApp'
afterEach(()=>cleanup())
function setup(){window.scrollTo=vi.fn();return render(<QueryClientProvider client={new QueryClient()}><OrbitApp demo/></QueryClientProvider>)}
describe('ORBIT command deck usability',()=>{
 it('opens A daily sweep in one tap, without changing primary navigation',()=>{
  setup();fireEvent.click(screen.getByRole('button',{name:/余力日常/}))
  expect(screen.getByRole('heading',{name:'游戏作战'})).toBeTruthy()
  expect(screen.getByRole('button',{name:'切换舰队'})).toBeTruthy()
  expect(screen.getAllByRole('checkbox',{name:/每日常规挑战/})).toHaveLength(3)
  expect(screen.getByRole('navigation',{name:'主导航'}).querySelectorAll('button')).toHaveLength(3)
 })
 it('search opens matching collapsed fleet and does not show nonmatching games',()=>{
  setup();fireEvent.click(screen.getByRole('button',{name:/进入完整游戏作战/}))
  fireEvent.change(screen.getByRole('textbox',{name:'搜索当前任务'}),{target:{value:'绝区零'}})
  expect(screen.getByRole('button',{name:/绝区零/}).getAttribute('aria-expanded')).toBe('true')
  expect(screen.queryByRole('button',{name:/鸣潮/})).toBeNull()
  expect(screen.getByRole('checkbox',{name:/每日常规挑战/})).toBeTruthy()
 })
 it('keeps completed visibility independent in today and game',()=>{
  setup();fireEvent.click(screen.getByRole('checkbox',{name:'显示已完成'}))
  expect(screen.queryByRole('checkbox',{name:/确认今日安排/})).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:/核心日常/}))
  expect((screen.getByRole('checkbox',{name:'已完成'}) as HTMLInputElement).checked).toBe(true)
 })
})
