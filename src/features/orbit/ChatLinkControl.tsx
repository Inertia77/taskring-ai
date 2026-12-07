import {useState} from 'react'
import {createPortal} from 'react-dom'
import type {Action,Workspace} from './orbitData'
import {validAiChatUrl,type ChatTarget,type ChatHistory} from './chatLinkModel'
type ChatRow={url?:string;ai_chat_url?:string;ai_chat_history?:ChatHistory}
export function resolveChatTarget(action:Action,workspace:Workspace):{target:ChatTarget;row:ChatRow;label:string}|null{
 if(action.domain==='游戏')return null
 const config=workspace.configuration
 if(action.period==='sequence'){
  const item=Object.values(config.sequences||{}).flatMap(t=>t.items||[]).find(i=>i.id===action.sequence?.itemId)
  const groups=(config.refs||[]).filter(g=>g.id.startsWith('ref-group-academy-'))
  const code=item?.subjectCode||groups.flatMap(g=>g.items||[]).find(r=>r.id.endsWith('-notion')&&r.url===item?.url)?.id.match(/^academy-([A-Z]+)-notion$/)?.[1]
  const id=code?'academy-'+code+'-chat':'',group=groups.find(g=>g.items?.some(i=>i.id===id)),row=group?.items?.find(i=>i.id===id)
  return item&&group&&row?{target:{kind:'academy',id,groupId:group.id},row,label:item.title}:null
 }
 const target=action.chatTarget||(action.definitionId?{kind:'task' as const,id:action.definitionId}:null)
 if(!target)return null
 const row=target.kind==='task'?config.tasks?.find(t=>t.id===target.id):target.kind==='fitness'?config.fitness?.days?.[String(target.day)]?.[target.section]?.find(t=>t.id===target.id):undefined
 return row?{target,row,label:action.title}:null
}
export function ChatLinkControl({action,workspace,disabled,onSave}:{action:Action;workspace:Workspace;disabled:boolean;onSave:(baseline:Workspace,patch:unknown)=>Promise<void>}){
 const [baseline,setBaseline]=useState<Workspace|null>(null),[draft,setDraft]=useState(''),[error,setError]=useState(''),[saving,setSaving]=useState(false)
 const resolved=resolveChatTarget(action,workspace)
 if(!resolved)return null
 const {row,target,label}=resolved,current=(target.kind==='academy'?row.url:row.ai_chat_url)||'',history=Array.isArray(row.ai_chat_history)?row.ai_chat_history.filter(h=>validAiChatUrl(h.url)):[]
 const stale=!!baseline&&baseline.config_revision!==workspace.config_revision
 const close=()=>{if(!saving){setBaseline(null);setError('')}}
 const open=()=>{setDraft(current);setBaseline(workspace);setError('')}
 const valid=!draft.trim()||draft.trim()===current||validAiChatUrl(draft)
 const save=async()=>{if(!baseline||stale||disabled||saving||!valid)return;if(draft.trim()===current){close();return}setSaving(true);setError('');try{await onSave(baseline,{version:1,operations:[{type:'chatLink',target,url:draft.trim()}]});setBaseline(null)}catch(e){setError(e instanceof Error?e.message:'保存未确认，请刷新核对')}finally{setSaving(false)}}
 return <><div className="or-chat-mini">{validAiChatUrl(current)&&<a aria-label={label+' 打开 Chat'} href={current} target="_blank" rel="noopener noreferrer" title="打开关联 Chat">Chat ↗</a>}<button type="button" className="or-chat-manage" title={current?'管理 Chat':'添加 Chat'} aria-label={label+(current?' 管理 Chat':' 添加 Chat')} disabled={disabled||saving} onClick={open}>{current?'⋯':<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.5H4l2.1-4.2A8.4 8.4 0 0 1 3 9a9 9 0 0 1 18 2.5Z"/><path d="M12 8v6M9 11h6"/></svg>}</button></div>
 {baseline&&createPortal(<div className="or-modal or-chat-modal" role="presentation" onKeyDown={e=>{if(e.key==='Escape')close()}}><form className="or-panel or-editor or-chat-editor" role="dialog" aria-modal="true" aria-label={label+' Chat 管理'} onSubmit={e=>{e.preventDefault();void save()}}><div className="or-section-head"><h2>Chat 关联</h2><button type="button" onClick={close} disabled={saving}>关闭</button></div><small>{label} · {target.kind==='academy'?'学科共用入口':'永久任务配置'}</small><label>当前 Chat<input autoFocus type="url" aria-label="Chat 对话链接" value={draft} onChange={e=>setDraft(e.target.value)} placeholder="https://chatgpt.com/c/…" disabled={saving}/></label><div className="or-chat-edit-actions"><a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">新建 Chat ↗</a>{current&&<button type="button" disabled={saving} onClick={()=>setDraft('')}>解除关联</button>}<button type="submit" disabled={disabled||saving||stale||!valid}>{saving?'保存中…':'保存 Chat'}</button></div>{!valid&&<small role="alert">请填写真实 ChatGPT 对话链接。</small>}{stale&&<p role="alert">配置已更新，请关闭后重新编辑。</p>}{error&&<p role="alert">{error}</p>}<details className="or-ai-history"><summary>历史 Chat · {history.length}</summary>{history.map((h,i)=><div className="or-ai-history-row" key={h.url+'-'+i}><a href={h.url} target="_blank" rel="noopener noreferrer">历史对话 ↗</a><small>{Number.isFinite(Date.parse(h.replaced_at))?new Date(h.replaced_at).toLocaleString('zh-CN',{timeZone:'Asia/Tokyo',hour12:false})+' JST':''}</small><button type="button" disabled={saving} onClick={()=>setDraft(h.url)}>恢复</button></div>)}</details><small>更换或解除关联不会改变任务、必要性、完成状态或 Prompt。</small></form></div>,document.querySelector('.or-app')||document.body)}</>
}
