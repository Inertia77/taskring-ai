import {actionLinks} from './taskDetailsModel'
import type {Action} from './orbitData'
export function TaskDetails({action}:{action:Action}){
 const links=actionLinks(action),note=action.period==='limited'?'':action.note
 if(!note&&!links.length)return null
 const link=(l:typeof links[number])=><a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" title={l.url}>{l.label} ↗</a>
 return <div className="or-task-resources" data-compact={links.length===1&&!note||undefined}>
 {!!links.length&&<div className="or-task-links or-quick-links" aria-label="常用链接">{links.slice(0,3).map(link)}</div>}
 {(links.length>3||note)&&<div className="or-resource-disclosures">{links.length>3&&<details className="or-task-details or-more-links"><summary>其余链接 <span>{links.length-3} 个</span></summary><div className="or-task-links">{links.slice(3).map(link)}</div></details>}
 {note&&<details className="or-task-details or-note-details"><summary>展开详细备注</summary><div className="or-note-text">{note}</div></details>}</div>}
 </div>
}
