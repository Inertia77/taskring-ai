// @vitest-environment jsdom
import {QueryClient,QueryClientProvider} from '@tanstack/react-query'
import {render,fireEvent,screen,cleanup} from '@testing-library/react'
import {afterEach,describe,it,expect,vi} from 'vitest'
import {OrbitApp} from '../src/features/orbit/OrbitApp'
import {readDeckPrefs,saveDeckPrefs,defaults} from '../src/features/orbit/deckPrefs'
afterEach(()=>{cleanup();vi.restoreAllMocks();localStorage.clear();window.history.replaceState(null,'',window.location.pathname+window.location.search)})
function setup(){window.scrollTo=vi.fn();return render(<QueryClientProvider client={new QueryClient()}><OrbitApp demo/></QueryClientProvider>)}
describe('ORBIT 2 command deck',()=>{
 it('opens A daily sweep in one tap',()=>{
  setup();fireEvent.click(screen.getByRole('button',{name:/余力日常/}))
  expect(screen.getByRole('heading',{name:'游戏作战'})).toBeTruthy()
  expect(screen.getAllByRole('checkbox',{name:/每日常规挑战/})).toHaveLength(3)
  expect(screen.getByRole('navigation',{name:'主导航'}).querySelectorAll('button')).toHaveLength(5)
 })
 it('uses filtered visible scope for confirmed batch completion, not other games',()=>{
  setup();fireEvent.click(screen.getByRole('button',{name:'作战'}))
  fireEvent.click(screen.getByRole('button',{name:'选择 绝区零'}))
  const confirm=vi.spyOn(window,'confirm').mockReturnValue(false)
  fireEvent.click(screen.getByRole('button',{name:'完成剩余 1 项常规'}))
  expect(confirm).toHaveBeenCalledWith(expect.stringContaining('绝区零'))
  expect(screen.getByRole('checkbox',{name:/每日常规挑战/})).toBeTruthy()
  confirm.mockReturnValue(true)
  fireEvent.click(screen.getByRole('button',{name:'完成剩余 1 项常规'}))
  expect(screen.queryByRole('checkbox',{name:/每日常规挑战/})).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:'选择 鸣潮'}))
  expect(screen.getByRole('checkbox',{name:/每日常规挑战/})).toBeTruthy()
 })
 it('filters search across game groups and restricts batch to matching tasks',()=>{
  setup();fireEvent.click(screen.getByRole('button',{name:'作战'}))
  fireEvent.click(screen.getByRole('button',{name:'搜索与筛选'}))
  fireEvent.change(screen.getByRole('textbox',{name:'搜索当前任务'}),{target:{value:'绝区零'}})
  expect(screen.getByRole('heading',{name:'绝区零'})).toBeTruthy()
  expect(screen.queryByRole('heading',{name:'鸣潮'})).toBeNull()
  expect(screen.getByRole('button',{name:'完成剩余 1 项常规'})).toBeTruthy()
 })
 it('keeps completed visibility independent in today and games',()=>{
  setup()
  expect(screen.queryByRole('checkbox',{name:/确认今日安排/})).toBeNull()
  fireEvent.click(screen.getByRole('checkbox',{name:'显示已完成'}))
  expect(screen.getByRole('checkbox',{name:/确认今日安排/})).toBeTruthy()
  fireEvent.click(screen.getByRole('button',{name:/核心日常/}))
  expect((screen.getByRole('checkbox',{name:/已完成/}) as HTMLInputElement).checked).toBe(false)
 })
 it('stores preferences per account and isolates the demo',()=>{
  saveDeckPrefs('one',{...defaults,tier:2,gameByTier:{2:'hsr'},compact:false})
  expect(readDeckPrefs('one',false)).toMatchObject({tier:2,gameByTier:{2:'hsr'},compact:false})
  expect(readDeckPrefs('two',false)).toEqual(defaults)
  expect(readDeckPrefs('one',true)).toEqual(defaults)
 })
})
