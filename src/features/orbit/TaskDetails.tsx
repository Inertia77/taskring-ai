import {actionLinks} from './taskDetailsModel'
import type {Action} from './orbitData'
export function TaskDetails({action}:{action:Action}){
 const links=actionLinks(action),note=action.period==='limited'?'':action.note
 if(!note&&!links.length)return null
 return <details className="or-task-details"><summary>{note?'备注与资料':'相关资料'}{links.length>0&&<span>{links.length} 个链接</span>}</summary>
 {note&&<div className="or-note-text">{note}</div>}
 {!!links.length&&<div className="or-task-links">{links.map(l=><a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" title={l.url}>{l.label} ↗</a>)}</div>}
 </details>
}
