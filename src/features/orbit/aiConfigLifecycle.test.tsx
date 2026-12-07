// @vitest-environment jsdom
import {afterEach,describe,expect,it,vi} from 'vitest'
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react'
import {patchTaskConfig,validAiChatUrl,type Config,type TaskDraft,type OrbitData} from './orbitData'
import {OrbitTools} from './OrbitTools'

const originalChat='https://chatgpt.com/c/old-conversation'
const nextChat='https://chatgpt.com/c/new-conversation'
const archive='https://www.notion.so/archive'
const prompt='完整执行规范\n\n读取现值、增量更新、独立回读。'
const config:Config={tasks:[{id:'ai',code:'t046',title:'Mail',enabled:true,ai_enabled:true,note:prompt,ai_chat_url:originalChat,ai_archive_url:archive,days:[1,5],plan_mode:'scheduled',optional:false,steps:[]},{id:'other',code:'t002',title:'Ordinary',days:[2],plan_mode:'scheduled'}]}
const draft:TaskDraft={title:'Mail',mode:'daily',days:[0],optional:false,domain:'生活',url:'',ai:{prompt,chatUrl:nextChat,archiveUrl:archive}}
afterEach(cleanup)

describe('AI configuration lifecycle',()=>{
 it('rotates only the selected task, keeping the prompt and scheduling keys unchanged',()=>{
  const saved=patchTaskConfig(config,draft,'ai',['taskring_github_v2_2026-12-07_t046_d1'])
  const t=saved.tasks![0]
  expect(t).toMatchObject({id:'ai',code:'t046',note:prompt,ai_chat_url:nextChat,ai_archive_url:archive,days:[1,5],plan_mode:'scheduled',ai_chat_history:[{url:originalChat,replaced_at:expect.any(String)}]})
  expect(saved.tasks![1]).toEqual(config.tasks![1])
  expect(config.tasks![0].ai_chat_url).toBe(originalChat)
  expect(config.tasks![0].ai_chat_history).toBeUndefined()
  const again=patchTaskConfig(saved,draft,'ai')
  expect(again.tasks![0].ai_chat_history).toEqual(t.ai_chat_history)
  const restored=patchTaskConfig(saved,{...draft,ai:{...draft.ai!,chatUrl:originalChat}},'ai')
  expect(restored.tasks![0].ai_chat_history?.map(h=>h.url)).toEqual([nextChat])
 })
 it('rejects invalid links, blank prompts and non-AI edits',()=>{
  expect(validAiChatUrl('https://chatgpt.com/g/g-p-test/c/abc')).toBe(true)
  expect(validAiChatUrl('https://chatgpt.com.evil.example/c/abc')).toBe(false)
  expect(validAiChatUrl('https://chatgpt.com/share/abc')).toBe(false)
  expect(()=>patchTaskConfig(config,{...draft,ai:{...draft.ai!,chatUrl:'javascript:alert(1)'}},'ai')).toThrow()
  expect(()=>patchTaskConfig(config,{...draft,ai:{...draft.ai!,prompt:'   '}},'ai')).toThrow()
  expect(()=>patchTaskConfig(config,draft,'other')).toThrow()
 })
 it('shows editable prompt and Chat fields, and sends a draft without modifying the original',()=>{
  const onSave=vi.fn()
  const data:OrbitData={actions:[],games:[],date:'2026-12-07',revision:165,workspace:{configuration:config,config_revision:17}}
  render(<OrbitTools mode="editor" data={data} busy={false} taskId="ai" onSave={onSave}/>)
  const dialog=within(screen.getByRole('dialog'))
  expect((dialog.getByLabelText('完整执行 Prompt') as HTMLTextAreaElement).value).toBe(prompt)
  fireEvent.change(dialog.getByLabelText('当前 Chat 链接'),{target:{value:nextChat}})
  fireEvent.click(dialog.getByRole('button',{name:'保存任务'}))
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ai:{prompt,chatUrl:nextChat,archiveUrl:archive}}))
  expect(config.tasks![0].ai_chat_url).toBe(originalChat)
 })
 it('lists all AI definitions including disabled ones via existing management filter',()=>{
  const data:OrbitData={actions:[],games:[],date:'2026-12-07',revision:165,workspace:{configuration:{tasks:[...config.tasks!,{id:'paused',code:'t099',title:'Paused AI',ai_enabled:true,enabled:false}]},config_revision:17}}
  render(<OrbitTools mode="manage" data={data} busy={false}/>)
  fireEvent.click(screen.getByRole('button',{name:'AI 协作 · 2'}))
  expect(screen.queryByText('Ordinary')).toBeNull()
  expect(screen.getByText('Paused AI')).toBeTruthy()
 })
})
