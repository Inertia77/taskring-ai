import {useState} from 'react'
import {createPortal} from 'react-dom'
import {actionLinks} from './taskDetailsModel'
import type {Action} from './orbitData'
export function TaskDetails({action,managedChat=false,compact=false}:{action:Action;managedChat?:boolean;compact?:boolean}){
 const [open,setOpen]=useState(false)
 const [copyStatus,setCopyStatus]=useState<'idle'|'copied'|'failed'>('idle')
 const allLinks=actionLinks(action),links=managedChat?allLinks.filter(l=>!['对话入口','授课 Chat'].includes(l.label)):allLinks,note=action.period==='limited'&&!compact?'':action.note
 const canCopy=!!note&&(action.aiCollab===true||!managedChat&&allLinks.some(l=>l.label==='对话入口'))
 const copyPrompt=async()=>{if(!note)return;try{await navigator.clipboard.writeText(note);setCopyStatus('copied')}catch{setCopyStatus('failed')}}
 if(!note&&!links.length)return null
 const link=(l:typeof links[number])=><a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" title={l.url}>{l.label} ↗</a>
 if(compact){
  if(!note&&links.length===1)return <div className="or-task-inline-tools"><a className="or-inline-link" href={links[0].url} target="_blank" rel="noopener noreferrer" aria-label={links[0].label+' ↗'} title={links[0].label}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"/></svg></a></div>
  return <><div className="or-task-inline-tools"><button type="button" className="or-inline-detail" aria-label={'查看任务详情：'+action.title} title="备注与相关链接" aria-expanded={open} onClick={()=>setOpen(true)}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg></button></div>{open&&createPortal(<div className="or-modal or-task-detail-modal" role="presentation" onKeyDown={e=>{if(e.key==='Escape')setOpen(false)}}><section className="or-panel or-editor or-task-detail-dialog" role="dialog" aria-modal="true" aria-label={'任务详情：'+action.title}><div className="or-section-head"><h2>{action.title}</h2><button type="button" autoFocus onClick={()=>setOpen(false)}>关闭</button></div>{canCopy&&<div className="or-detail-copy"><button type="button" onClick={()=>void copyPrompt()} aria-label="复制完整 Prompt">{copyStatus==='copied'?'已复制 Prompt':'复制 Prompt'}</button><span aria-live="polite">{copyStatus==='failed'?'复制失败，请手动复制下方内容':''}</span></div>}{links.length>0&&<div className="or-task-links" aria-label="相关链接">{links.map(link)}</div>}{note&&<><small>{canCopy?'完整 Prompt':'详细备注'}</small><div className="or-note-text">{note}</div></>}</section></div>,document.querySelector('.or-app')||document.body)}</>
 }
 return <div className="or-task-resources" data-compact={links.length===1&&!note||undefined}>
 {canCopy&&<div className="or-task-links or-quick-links"><button type="button" onClick={()=>void copyPrompt()} aria-label="复制完整 Prompt">{copyStatus==='copied'?'已复制 Prompt':'复制 Prompt'}</button><span aria-live="polite">{copyStatus==='failed'?'复制失败，请展开备注手动复制':''}</span></div>}
 {!!links.length&&<div className="or-task-links or-quick-links" aria-label="常用链接">{links.slice(0,3).map(link)}</div>}
 {(links.length>3||note)&&<div className="or-resource-disclosures">{links.length>3&&<details className="or-task-details or-more-links"><summary>其余链接 <span>{links.length-3} 个</span></summary><div className="or-task-links">{links.slice(3).map(link)}</div></details>}
 {note&&<details className="or-task-details or-note-details" open={copyStatus==='failed'?true:undefined}><summary>{canCopy?'展开完整 Prompt':'展开详细备注'}</summary><div className="or-note-text">{note}</div></details>}</div>}
 </div>
}
