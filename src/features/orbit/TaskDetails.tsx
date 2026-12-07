import {useState} from 'react'
import {actionLinks} from './taskDetailsModel'
import type {Action} from './orbitData'
export function TaskDetails({action,managedChat=false}:{action:Action;managedChat?:boolean}){
 const [copyStatus,setCopyStatus]=useState<'idle'|'copied'|'failed'>('idle')
 const allLinks=actionLinks(action),links=managedChat?allLinks.filter(l=>!['对话入口','授课 Chat'].includes(l.label)):allLinks,note=action.period==='limited'?'':action.note
 const canCopy=!!note&&(action.aiCollab===true||!managedChat&&allLinks.some(l=>l.label==='对话入口'))
 const copyPrompt=async()=>{if(!note)return;try{await navigator.clipboard.writeText(note);setCopyStatus('copied')}catch{setCopyStatus('failed')}}
 if(!note&&!links.length)return null
 const link=(l:typeof links[number])=><a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" title={l.url}>{l.label} ↗</a>
 return <div className="or-task-resources" data-compact={links.length===1&&!note||undefined}>
 {canCopy&&<div className="or-task-links or-quick-links"><button type="button" onClick={()=>void copyPrompt()} aria-label="复制完整 Prompt">{copyStatus==='copied'?'已复制 Prompt':'复制 Prompt'}</button><span aria-live="polite">{copyStatus==='failed'?'复制失败，请展开备注手动复制':''}</span></div>}
 {!!links.length&&<div className="or-task-links or-quick-links" aria-label="常用链接">{links.slice(0,3).map(link)}</div>}
 {(links.length>3||note)&&<div className="or-resource-disclosures">{links.length>3&&<details className="or-task-details or-more-links"><summary>其余链接 <span>{links.length-3} 个</span></summary><div className="or-task-links">{links.slice(3).map(link)}</div></details>}
 {note&&<details className="or-task-details or-note-details" open={copyStatus==='failed'?true:undefined}><summary>{canCopy?'展开完整 Prompt':'展开详细备注'}</summary><div className="or-note-text">{note}</div></details>}</div>}
 </div>
}
