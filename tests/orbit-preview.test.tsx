// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, fireEvent, screen, cleanup } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { OrbitApp } from '../src/features/orbit/OrbitApp'

afterEach(()=>cleanup())
describe('ORBIT preview',()=>{
  it('completes and undoes a demo task without disappearing from the queue',()=>{
    render(<QueryClientProvider client={new QueryClient()}><OrbitApp demo/></QueryClientProvider>)
    const checkbox=screen.getByRole('checkbox',{name:/处理重要事务/}) as HTMLInputElement
    expect(checkbox.checked).toBe(false)
    fireEvent.click(checkbox)
    expect(checkbox.checked).toBe(true)
    fireEvent.click(screen.getByRole('button',{name:'撤销'}))
    expect(checkbox.checked).toBe(false)
  })
  it('navigates to fleet and can sweep without changing the main navigation',()=>{
    window.scrollTo=vi.fn()
    render(<QueryClientProvider client={new QueryClient()}><OrbitApp demo/></QueryClientProvider>)
    fireEvent.click(screen.getByRole('button',{name:/进入完整游戏作战/}))
    fireEvent.click(screen.getByRole('button',{name:/绝区零/}))
    expect(screen.getByRole('checkbox',{name:/每日常规挑战/})).toBeTruthy()
    fireEvent.click(screen.getByRole('button',{name:'切换扫荡'}))
    expect(screen.getByRole('navigation',{name:'主导航'}).querySelectorAll('button')).toHaveLength(3)
  })
})
