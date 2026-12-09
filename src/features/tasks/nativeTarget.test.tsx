// @vitest-environment jsdom
import {afterEach,describe,expect,it,vi} from 'vitest'
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react'
import {QueryClient,QueryClientProvider} from '@tanstack/react-query'
import {TasksPage,type ManagementRepositories} from './TasksPage'
import type {Task,Project} from '../../data/models'

const task=(id:string,description:string)=>({id,title:'同名任务',description,status:'active',project_id:null,due_at:null,estimate_minutes:null,priority_hint:null,updated_at:'2026-12-01T00:00:00Z'} as Task)
const project=(id:string,notes:string)=>({id,title:'同名项目',notes,status:'active',target_date:null,priority_hint:null,updated_at:'2026-12-01T00:00:00Z'} as Project)
const tasks=[task('t1','第一条'),task('t2','第二条')]
const projects=[project('p1','第一项目'),project('p2','第二项目')]
function setup(surface:'tasks'|'projects',id:string){
 const repos:ManagementRepositories={tasks:{list:async()=>tasks,create:vi.fn(),update:vi.fn(),cancel:vi.fn()},projects:{list:async()=>projects,create:vi.fn(),update:vi.fn(),cancel:vi.fn()}}
 const client=new QueryClient({defaultOptions:{queries:{retry:false,gcTime:0}}})
 render(<QueryClientProvider client={client}><TasksPage userId="test-user" online localized fixedSurface initialSurface={surface} initialTargetId={id} repositories={repos}/></QueryClientProvider>)
 return repos
}
afterEach(cleanup)
describe('native identity navigation',()=>{
 it('selects only the requested task even when titles match, and clears without a write',async()=>{
  const repos=setup('tasks','t2')
  const list=await screen.findByRole('region',{name:'精确定位'})
  const cards=await screen.findAllByRole('article')
  expect(cards).toHaveLength(1)
  expect(within(cards[0]).getByText('第二条')).toBeTruthy()
  expect(screen.queryByText('第一条')).toBeNull()
  fireEvent.click(within(list).getByRole('button',{name:'查看全部未结束事项'}))
  expect(await screen.findAllByRole('article')).toHaveLength(2)
  expect(repos.tasks.update).not.toHaveBeenCalled()
 })
 it('selects the requested project by ID',async()=>{
  setup('projects','p1')
  const cards=await screen.findAllByRole('article')
  expect(cards).toHaveLength(1)
  expect(within(cards[0]).getByText('第一项目')).toBeTruthy()
  expect(screen.queryByText('第二项目')).toBeNull()
 })
 it('does not silently show a different task when the target is missing',async()=>{
  setup('tasks','missing')
  expect(await screen.findByText('目标任务已不存在或当前不可读取。')).toBeTruthy()
  expect(screen.queryAllByRole('article')).toHaveLength(0)
 })
})
