import {useState} from 'react'
import type {Action} from './orbitData'
import {GuardedCheck} from './GuardedCheck'
import {actionLinks} from './taskDetailsModel'
import {bundleChanges,bundleComplete,type DailyBundle} from './dailyBundleModel'
export function DailyBundleCard({group,name,canAct,apply,forceExpanded=false}:{group:DailyBundle;name:string;canAct:(a:Action)=>boolean;apply:(rows:Action[],value:boolean)=>void;forceExpanded?:boolean}){
 const [expanded,setExpanded]=useState<boolean|null>(null)
 const done=bundleComplete(group),count=group.items.filter(a=>a.done).length,changes=bundleChanges(group,!done)
 const title=name+(group.optional?' · 自由日常':' · 必要日常')
 const open=expanded??forceExpanded
 return <div className="or-task-wrap or-daily-bundle" data-priority={done?'done':group.optional?'optional':group.items[0].tier===1?'must':'regular'} data-done={done||undefined}>
 <div className="or-daily-bundle-main"><GuardedCheck label={title} checked={done} disabled={!changes.length||!group.items.every(canAct)} onChange={value=>apply(bundleChanges(group,value),value)}/><span className="or-task-copy"><strong>{group.optional?'自由日常':'必要日常'}</strong><small className="or-task-meta">{count}/{group.items.length} 项明细已完成</small></span><button className="or-bundle-disclosure" aria-label={(open?'收起':'展开')+title+'明细'} aria-expanded={open} onClick={()=>setExpanded(!open)}>{open?'收起':'明细'} {open?'⌃':'⌄'}</button></div>
 {open&&<div className="or-bundle-items">{group.items.map(a=><article key={a.id} className="or-bundle-item"><div><span aria-label={a.done?'已完成':'未完成'}>{a.done?'✓':'○'}</span><strong>{a.title}</strong></div>{a.note&&<p>{a.note}</p>}{actionLinks(a).length>0&&<div className="or-bundle-links">{actionLinks(a).map(l=><a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer">{l.label} ↗</a>)}</div>}</article>)}<small className="or-bundle-explain">勾选主任务即完成全部剩余明细；原有记录与刷新周期保留。</small></div>}
 </div>
}
