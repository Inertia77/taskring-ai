// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, fireEvent, screen, cleanup } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { OrbitApp } from '../src/features/orbit/OrbitApp'
afterEach(()=>{cleanup();window.history.replaceState(null,'',window.location.pathname+window.location.search)})
describe('ORBIT preview',()=>{
 it('completes a task, hides it, and can undo across navigation',()=>{
  window.scrollTo=vi.fn()
  render(<QueryClientProvider client={new QueryClient()}><OrbitApp demo/></QueryClientProvider>)
  fireEvent.click(screen.getByRole('button',{name:/查看今日行动/}))
  fireEvent.click(screen.getByRole('checkbox',{name:/处理重要事务/}))
  expect(screen.queryByRole('checkbox',{name:/处理重要事务/})).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:'作战'}))
  fireEvent.click(screen.getByRole('button',{name:'撤销'}))
  fireEvent.click(screen.getByRole('button',{name:'星环'}))
  fireEvent.click(screen.getByRole('button',{name:/查看今日行动/}))
  expect((screen.getByRole('checkbox',{name:/处理重要事务/}) as HTMLInputElement).checked).toBe(false)
 })
 it('selects a game directly with stable five-item navigation',()=>{
  window.scrollTo=vi.fn()
  render(<QueryClientProvider client={new QueryClient()}><OrbitApp demo/></QueryClientProvider>)
  fireEvent.click(screen.getByRole('button',{name:'作战'}))
  fireEvent.click(screen.getByRole('button',{name:'选择 绝区零'}))
  expect(screen.getAllByRole('checkbox',{name:/每日常规挑战/})).toHaveLength(1)
  fireEvent.click(screen.getByRole('button',{name:'全部'}))
  expect(screen.getAllByRole('checkbox',{name:/每日常规挑战/})).toHaveLength(3)
  expect(screen.getByRole('navigation',{name:'主导航'}).querySelectorAll('button')).toHaveLength(5)
 })
})

describe('internal navigation and unified creation',()=>{
 it('routes to the task-type selector without opening a recurring form immediately',()=>{
  window.scrollTo=vi.fn()
  render(<QueryClientProvider client={new QueryClient()}><OrbitApp demo/></QueryClientProvider>)
  fireEvent.click(screen.getByRole('button',{name:/新增/}))
  expect(screen.getByRole('heading',{name:'选择新增类型'})).toBeTruthy()
  expect(window.location.hash).toBe('#orbit/create')
  fireEvent.click(screen.getByRole('button',{name:/单次任务/}))
  expect(screen.getByRole('heading',{name:'新增单次任务'})).toBeTruthy()
  expect(window.location.hash).toBe('#orbit/newTask')
  window.history.replaceState(null,'','#orbit/create')
  fireEvent(window,new PopStateEvent('popstate'))
  expect(screen.getByRole('heading',{name:'选择新增类型'})).toBeTruthy()
  fireEvent.click(screen.getByRole('button',{name:/循环任务/}))
  expect(screen.getByRole('dialog',{name:'新增任务'})).toBeTruthy()
 })
})
