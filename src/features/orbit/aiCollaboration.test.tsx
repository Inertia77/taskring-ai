// @vitest-environment jsdom
import {afterEach,describe,expect,it,vi} from 'vitest'
import {cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react'
import {projectOrbit,type Config} from './orbitData'
import {phaseProgress,dashboardDecision} from './dashboardPhaseModel'
import {dialProgress} from './starDialModel'
import {intelligence} from './intelligenceModel'
import {personalActions} from './personalOpsModel'
import {Dashboard} from './Dashboard'

const monday=Date.parse('2026-12-07T13:00:00+09:00')
const friday=Date.parse('2026-12-11T13:00:00+09:00')
const config:Config={tasks:[
 {id:'mail',code:'mail',title:'Mail check',ai_enabled:true,plan_mode:'scheduled',days:[1,5],optional:false,note:'Complete mail review',ai_chat_url:'https://chatgpt.com/',ai_archive_url:'https://www.notion.so/'},
 {id:'outing',code:'outing',title:'Outing',ai_enabled:true,plan_mode:'scheduled',days:[4],optional:true},
 {id:'ordinary',code:'ordinary',title:'Ordinary',plan_mode:'scheduled',days:[1,5],optional:false},
 {id:'ai-week',code:'aiweek',title:'AI weekly',ai_enabled:true,plan_mode:'weekly',days:[0],optional:true}
]}
const mondayKey='taskring_github_v2_2026-12-07_mail_d1'
function view(now:number,checked=false){
 const state_meta:Record<string,{value:string}>=checked?{[mondayKey]:{value:'1'}}:{}
 const data=projectOrbit(config,{revision:1,state_meta},[],[],[],now)
 return {...data,workspace:{configuration:config,config_revision:1}}
}
afterEach(()=>{cleanup();vi.unstubAllGlobals()})
describe('independent AI collaboration',()=>{
 it('uses independent weekday keys and does not mark Friday done when Monday is done',()=>{
  const mon=view(monday,true),fri=view(friday,true)
  expect(mon.actions.find(a=>a.definitionId==='mail')).toMatchObject({id:mondayKey,done:true,aiCollab:true,required:false,optional:false})
  expect(fri.actions.find(a=>a.definitionId==='mail')).toMatchObject({id:'taskring_github_v2_2026-12-07_mail_d5',done:false})
  expect(mon.actions.some(a=>a.definitionId==='outing')).toBe(false)
  expect(view(Date.parse('2026-12-10T13:00:00+09:00')).actions.some(a=>a.definitionId==='outing')).toBe(true)
 })
 it('excludes AI from personal, phase, intelligence and star-ring totals',()=>{
  const data=view(monday)
  expect(personalActions(data.actions,'daily').map(a=>a.definitionId)).toEqual(['ordinary'])
  expect(personalActions(data.actions,'weekly')).toEqual([])
  expect(phaseProgress(data.actions,false,monday).daily.total).toBe(1)
  expect(phaseProgress(data.actions,true,monday).weekly.total).toBe(0)
  expect(dialProgress(data).core.total).toBe(1)
  expect(intelligence(data,monday).remaining).toBe(1)
  expect(dashboardDecision(data,monday).personal).toBe(1)
 })
 it('allows direct completion and keeps compact completed review links and full prompt copy',async()=>{
  const toggle=vi.fn()
  const props={now:monday,onToday:vi.fn(),onPhaseGame:vi.fn(),onGame:vi.fn(),canAiAct:()=>true,onAiToggle:toggle}
  const {rerender}=render(<Dashboard data={view(monday)} {...props}/>)
  const panel=()=>within(screen.getByRole('region',{name:'今日 AI 协作'}))
  const checkbox=panel().getByRole('checkbox',{name:'Mail check · AI 协作完成'})
  fireEvent.click(checkbox)
  expect(toggle).toHaveBeenCalledTimes(1)
  expect(toggle.mock.calls[0]?.[1]).toBe(true)
  rerender(<Dashboard data={view(monday,true)} {...props}/>)
  expect(panel().getByText('全部完成 · 1/1')).toBeTruthy()
  expect(panel().getByRole('link',{name:/打开 Chat/})).toBeTruthy()
  expect(panel().getByRole('link',{name:/查看归档/})).toBeTruthy()
  const writeText=vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator',{clipboard:{writeText}})
  fireEvent.click(panel().getByRole('button',{name:'复制完整 Prompt'}))
  await waitFor(()=>expect(writeText).toHaveBeenCalledWith('Complete mail review'))
  await waitFor(()=>expect(panel().getByText('✓ 已复制')).toBeTruthy())
  expect(toggle).toHaveBeenCalledTimes(1)
  expect((panel().getByRole('checkbox') as HTMLInputElement).checked).toBe(true)
 })
})
