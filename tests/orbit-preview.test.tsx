// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, fireEvent, screen, cleanup } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { OrbitApp } from '../src/features/orbit/OrbitApp'
afterEach(()=>cleanup())
describe('ORBIT preview',()=>{
 it('completes a task, hides it, and can undo across navigation',()=>{
  window.scrollTo=vi.fn()
  render(<QueryClientProvider client={new QueryClient()}><OrbitApp demo/></QueryClientProvider>)
  fireEvent.click(screen.getByRole('checkbox',{name:/处理重要事务/}))
  expect(screen.queryByRole('checkbox',{name:/处理重要事务/})).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:'作战',exact:true}))
  fireEvent.click(screen.getByRole('button',{name:'撤销'}))
  fireEvent.click(screen.getByRole('button',{name:'星环',exact:true}))
  expect((screen.getByRole('checkbox',{name:/处理重要事务/}) as HTMLInputElement).checked).toBe(false)
 })
 it('selects a game directly with stable five-item navigation',()=>{
  window.scrollTo=vi.fn()
  render(<QueryClientProvider client={new QueryClient()}><OrbitApp demo/></QueryClientProvider>)
  fireEvent.click(screen.getByRole('button',{name:'作战',exact:true}))
  fireEvent.click(screen.getByRole('button',{name:'选择 绝区零'}))
  expect(screen.getAllByRole('checkbox',{name:/每日常规挑战/})).toHaveLength(1)
  fireEvent.click(screen.getByRole('button',{name:'全部',exact:true}))
  expect(screen.getAllByRole('checkbox',{name:/每日常规挑战/})).toHaveLength(3)
  expect(screen.getByRole('navigation',{name:'主导航'}).querySelectorAll('button')).toHaveLength(5)
 })
})
