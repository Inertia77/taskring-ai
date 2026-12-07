// @vitest-environment jsdom
import {afterEach,describe,it,expect,vi} from 'vitest'
import {render,screen,fireEvent,cleanup,waitFor} from '@testing-library/react'
import {applyConfigPatch} from '../src/features/orbit/configPatch'
import {patchTaskConfig,type Action,type Config,type Workspace} from '../src/features/orbit/orbitData'
import {ChatLinkControl,resolveChatTarget} from '../src/features/orbit/ChatLinkControl'
const first='https://chatgpt.com/c/first',second='https://chatgpt.com/g/g-p/c/second'
const task={id:'a',code:'t001',title:'研究',plan_mode:'weekly',days:[1],optional:true,url:'https://example.com',note:'保留 Prompt',ai_chat_url:first,ai_enabled:true}
const cfg:Config={tasks:[task,{id:'b',code:'t002',title:'普通'}],sequences:{LANGUAGE:{items:[{id:'fr',title:'法语',subjectCode:'FR'},{id:'fr2',title:'法语',subjectCode:'FR'}]}},refs:[{id:'ref-group-academy-language',title:'学科',items:[{id:'academy-FR-chat',title:'法语 Chat',url:first},{id:'academy-FR-notion',title:'法语档案',url:'https://example.com'}]}],fitness:{sections:[{id:'s',name:'健身'}],days:{'1':{s:[{id:'f',title:'运动'}]}}}}
const workspace:Workspace={configuration:cfg,config_revision:1}
const action:Action={id:'execution',title:'研究',domain:'事务',period:'weekly',required:false,optional:true,done:true,definitionId:'a'}
const op=(target:unknown,url:string)=>({version:1,operations:[{type:'chatLink',target,url}]})
afterEach(cleanup)
describe('personal chat links',()=>{
 it('updates only the current chat and preserves prompt, schedule, task identity and other links',()=>{
  const result=applyConfigPatch(cfg,op({kind:'task',id:'a'},second)).configuration
  expect(result.tasks?.[0]).toMatchObject({...task,ai_chat_url:second,ai_chat_history:[{url:first}]})
  expect(cfg.tasks?.[0].ai_chat_url).toBe(first)
  const removed=applyConfigPatch(result,op({kind:'task',id:'a'},'')).configuration
  expect(removed.tasks?.[0].ai_chat_url).toBe('')
  expect(removed.tasks?.[0].ai_chat_history?.map(h=>h.url)).toEqual([second,first])
  const restored=applyConfigPatch(removed,op({kind:'task',id:'a'},first)).configuration
  expect(restored.tasks?.[0].ai_chat_history?.map(h=>h.url)).toEqual([second])
  expect(()=>applyConfigPatch(cfg,op({kind:'task',id:'a'},'https://chatgpt.com/share/abc'))).toThrow()
 })
 it('supports optional ordinary task creation/editing without enabling AI collaboration',()=>{
  const draft={title:'普通',mode:'daily' as const,days:[],optional:false,domain:'事务' as const,url:'',chatUrl:second}
  const edited=patchTaskConfig(cfg,draft,'b').tasks?.[1]
  expect(edited?.ai_chat_url).toBe(second)
  expect(edited?.ai_enabled).toBeUndefined()
  expect(patchTaskConfig(cfg,draft,null).tasks?.at(-1)?.ai_chat_url).toBe(second)
 })
 it('retains academy subject identity across repeated rotation slots and supports fitness definitions',()=>{
  const a={...action,period:'sequence' as const,sequence:{itemId:'fr',date:'2026-12-07'}}
  const target=resolveChatTarget(a,workspace)?.target
  expect(resolveChatTarget({...a,sequence:{itemId:'fr2',date:'2026-12-08'}},workspace)?.target).toEqual(target)
  const result=applyConfigPatch(cfg,op(target,second)).configuration
  expect(result.refs?.[0].items?.[0]).toMatchObject({url:second,ai_chat_history:[{url:first}]})
  expect(result.sequences).toEqual(cfg.sequences)
  expect(applyConfigPatch(cfg,op({kind:'fitness',id:'f',day:1,section:'s'},second)).configuration.fitness?.days?.['1'].s[0].ai_chat_url).toBe(second)
  expect(resolveChatTarget({...action,domain:'游戏'},workspace)).toBeNull()
 })
 it('renders the compact management control and saves a replacement only on submit',async()=>{
  const save=vi.fn(async()=>{})
  render(<ChatLinkControl action={action} workspace={workspace} disabled={false} onSave={save}/>)
  expect(screen.getByRole('link',{name:'研究 打开 Chat'}).getAttribute('href')).toBe(first)
  fireEvent.click(screen.getByRole('button',{name:'研究 管理 Chat'}))
  fireEvent.change(screen.getByRole('textbox',{name:'Chat 对话链接'}),{target:{value:second}})
  expect(save).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button',{name:'保存 Chat'}))
  await waitFor(()=>expect(save).toHaveBeenCalledWith(workspace,op({kind:'task',id:'a'},second)))
  await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull())
 })
 it('shows no control for game actions',()=>{
  render(<ChatLinkControl action={{...action,domain:'游戏'}} workspace={workspace} disabled={false} onSave={async()=>{}}/>)
  expect(screen.queryByRole('button')).toBeNull()
 })
})
