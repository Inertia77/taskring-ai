// @vitest-environment jsdom
import {useState} from 'react'
import {QueryClient,QueryClientProvider} from '@tanstack/react-query'
import {render,fireEvent,screen,cleanup} from '@testing-library/react'
import {afterEach,describe,it,expect,vi} from 'vitest'
import {OrbitApp} from '../src/features/orbit/OrbitApp'
import {GameOpsPanel} from '../src/features/orbit/GameOpsPanel'
import {demoOrbit} from '../src/features/orbit/orbitData'
import {readDeckPrefs,saveDeckPrefs,defaults} from '../src/features/orbit/deckPrefs'
afterEach(()=>{cleanup();vi.restoreAllMocks();localStorage.clear();window.history.replaceState(null,'',window.location.pathname+window.location.search)})
function setup(){window.scrollTo=vi.fn();return render(<QueryClientProvider client={new QueryClient()}><OrbitApp demo/></QueryClientProvider>)}
describe('ORBIT 2 command deck',()=>{
 it('opens A daily sweep in one tap',()=>{
  setup();fireEvent.click(screen.getByRole('button',{name:/详细态势/}));fireEvent.click(screen.getByRole('button',{name:/次要日常/}))
  expect(screen.getByRole('heading',{name:'游戏星域'})).toBeTruthy()
  expect(screen.getAllByRole('checkbox',{name:/必要日常/})).toHaveLength(4)
  expect(screen.getByRole('navigation',{name:'主导航'}).querySelectorAll('button')).toHaveLength(5)
 })
 it('completes a single game directly without affecting other games',()=>{
  setup();fireEvent.click(screen.getByRole('button',{name:'游戏'}))
  fireEvent.click(screen.getByRole('button',{name:'选择 绝区零'}))
  const confirm=vi.spyOn(window,'confirm').mockReturnValue(false)
  fireEvent.click(screen.getByRole('button',{name:'完成剩余 1 项必做'}))
  expect(confirm).not.toHaveBeenCalled()
  expect(screen.queryByRole('checkbox',{name:/必要日常/})).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:'选择 鸣潮'}))
  expect(screen.getByRole('checkbox',{name:/必要日常/})).toBeTruthy()
 })
 it('keeps confirmation for a cross-game batch and respects cancellation',()=>{
  setup();fireEvent.click(screen.getByRole('button',{name:'游戏'}))
  const confirm=vi.spyOn(window,'confirm').mockReturnValue(false)
  fireEvent.click(screen.getByRole('button',{name:'完成剩余 3 项必做'}))
  expect(confirm).toHaveBeenCalledWith(expect.stringContaining('绝区零'))
  expect(screen.getAllByRole('checkbox',{name:/必要日常/})).toHaveLength(3)
  confirm.mockReturnValue(true)
  fireEvent.click(screen.getByRole('button',{name:'完成剩余 3 项必做'}))
  expect(screen.queryByRole('checkbox',{name:/必要日常/})).toBeNull()
 })
 it('filters search across game groups and restricts batch to matching tasks',()=>{
  setup();fireEvent.click(screen.getByRole('button',{name:'游戏'}))
  fireEvent.click(screen.getByRole('button',{name:'搜索与筛选'}))
  fireEvent.change(screen.getByRole('textbox',{name:'搜索当前任务'}),{target:{value:'绝区零'}})
  expect(screen.getByRole('heading',{name:'绝区零'})).toBeTruthy()
  expect(screen.queryByRole('heading',{name:'鸣潮'})).toBeNull()
  expect(screen.getByRole('button',{name:'完成剩余 1 项必做'})).toBeTruthy()
 })
 it('shows all four tiers directly and keeps each tier’s game selection',()=>{
  setup();fireEvent.click(screen.getByRole('button',{name:'游戏'}))
  fireEvent.click(screen.getByRole('button',{name:'选择 鸣潮'}))
  fireEvent.click(screen.getByRole('button',{name:'δ 观测'}))
  expect(screen.getByRole('button',{name:'δ 观测'}).getAttribute('aria-pressed')).toBe('true')
  expect(screen.getByText('此等级暂无游戏。')).toBeTruthy()
  fireEvent.click(screen.getByRole('button',{name:'β 伴随'}))
  fireEvent.click(screen.getByRole('button',{name:'选择 阴阳师'}))
  fireEvent.click(screen.getByRole('button',{name:'α 核心'}))
  expect(screen.getByRole('button',{name:'选择 鸣潮'}).getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(screen.getByRole('button',{name:'β 伴随'}))
  expect(screen.getByRole('button',{name:'选择 阴阳师'}).getAttribute('aria-pressed')).toBe('true')
 })
 it('returns to a compact picker without hiding the selected overflow game',()=>{
  const data=demoOrbit()
  data.games.push({game_key:'sample_extra',game_name:'额外游戏',play_tier:2,sort_order:8})
  function Picker(){
   const [game,setGame]=useState('')
   return <GameOpsPanel data={data} confirmed={data} tier={2} game={game} period="daily" search="" showDone={false}
    onTier={()=>{}} onGame={setGame} onPeriod={()=>{}} onSearch={()=>{}} onShowDone={()=>{}} onConfig={()=>{}}
    matches={()=>true} visible={a=>a} canAct={()=>true} apply={()=>{}} rows={()=>null}/>
  }
  render(<Picker/>)
  expect(screen.queryByRole('button',{name:'选择 额外游戏'})).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:/更多游戏/}))
  fireEvent.click(screen.getByRole('button',{name:'选择 额外游戏'}))
  expect(screen.getByRole('button',{name:'选择 额外游戏'}).getAttribute('aria-pressed')).toBe('true')
  expect(screen.getByRole('button',{name:/更多游戏/}).getAttribute('aria-expanded')).toBe('false')
  expect(screen.getByRole('group',{name:'选择游戏'}).querySelectorAll('button')).toHaveLength(5)
 })
 it('exposes an active search after closing filters and clears it explicitly',()=>{
  setup();fireEvent.click(screen.getByRole('button',{name:'游戏'}))
  const filters=screen.getByRole('button',{name:'搜索与筛选'})
  fireEvent.click(filters)
  fireEvent.change(screen.getByRole('textbox',{name:'搜索当前任务'}),{target:{value:'绝区零'}})
  fireEvent.click(filters)
  expect(filters.getAttribute('aria-expanded')).toBe('false')
  expect(screen.getByText('正在筛选：绝区零')).toBeTruthy()
  expect(screen.queryByRole('heading',{name:'鸣潮'})).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:'清除筛选'}))
  expect(screen.getByRole('heading',{name:'鸣潮'})).toBeTruthy()
 })
 it('keeps completed visibility independent in today and games',()=>{
  setup();fireEvent.click(screen.getByRole('button',{name:/查看今日行动/}))
  expect(screen.queryByRole('checkbox',{name:/确认今日安排/})).toBeNull()
  fireEvent.click(screen.getByRole('checkbox',{name:'显示已完成'}))
  expect(screen.getByRole('checkbox',{name:/确认今日安排/})).toBeTruthy()
  fireEvent.click(screen.getByRole('button',{name:'星环'}));fireEvent.click(screen.getByRole('button',{name:/详细态势/}));fireEvent.click(screen.getByRole('button',{name:/核心日常/}))
  expect((screen.getByRole('checkbox',{name:/已完成/}) as HTMLInputElement).checked).toBe(false)
 })
 it('stores preferences per account and isolates the demo',()=>{
  saveDeckPrefs('one',{...defaults,tier:2,gameByTier:{2:'hsr'},compact:false})
  expect(readDeckPrefs('one',false)).toMatchObject({tier:2,gameByTier:{2:'hsr'},compact:false})
  expect(readDeckPrefs('two',false)).toEqual(defaults)
  expect(readDeckPrefs('one',true)).toEqual(defaults)
 })
})
