import {domainLabel} from './domainLabel'
import {useState,type ReactNode} from 'react'
import type {Action,Domain,OrbitData} from './orbitData'
import {isSettled} from './limitedOutcome'
import {processedStats} from './orbitStats'
import {GroupWindow} from './GroupWindow'
import {personalActions,personalProgress,personalDomains,type PersonalPeriod} from './personalOpsModel'
const colors:Record<string,string>={'事务':'#82c9ff','成长':'#baa5fc','生活':'#72dbbc','事业':'#e8c98c'}
type Props={onPersonal?:()=>void;optionalOnly?:boolean;onOptionalOnly?:(v:boolean)=>void;data:OrbitData;confirmed:OrbitData;period:PersonalPeriod;domain:Domain|'全部';onPeriod:(p:PersonalPeriod)=>void;onDomain:(d:Domain|'全部')=>void;showDone:boolean;onShowDone:(v:boolean)=>void;search:string;onSearch:(v:string)=>void;matches:(a:Action)=>boolean;visible:(a:Action[])=>Action[];rows:(a:Action[])=>ReactNode}
export function PersonalOpsPanel(p:Props){
 const [searchOpen,setSearchOpen]=useState(false)
 const scope=personalActions(p.confirmed.actions,p.period,p.domain),stats=p.optionalOnly?processedStats(scope.filter(a=>a.optional)):personalProgress(scope)
 const current=personalActions(p.data.actions,p.period,p.domain).filter(a=>(!p.optionalOnly||a.optional)&&p.matches(a))
 const shown=p.visible(current)
 const activeDomains=personalDomains.filter(d=>!['事务','事业'].includes(d)||p.domain===d||p.confirmed.actions.some(a=>a.domain===d&&!a.aiCollab)).sort((a,b)=>['生活','成长','事业','事务'].indexOf(a)-['生活','成长','事业','事务'].indexOf(b))
 return <section className="or-queue or-today-v2 or-personal-ops">
  {p.onPersonal&&<button className="or-strategy-brief" onClick={p.onPersonal}><span aria-hidden="true">◎</span><span><strong>个人星域</strong><small>生命维护 · 经济战略 · 创作事业</small></span><span>›</span></button>}
  <div className="or-personal-controls">
   <div className="or-personal-filter-row"><div className="or-ops-period" role="group" aria-label="个人任务周期">{(['daily','weekly'] as const).map(k=><button key={k} aria-pressed={p.period===k} onClick={()=>p.onPeriod(k)}>{k==='daily'?'日常':'周常'}</button>)}</div><button className="or-personal-filter-toggle" aria-label="搜索个人任务" aria-expanded={searchOpen} data-filter-active={!!p.search||undefined} onClick={()=>setSearchOpen(v=>!v)}>⌕ 筛选{p.search?' ·':''}</button></div>
   <div className="or-filters or-personal-domains" role="group" aria-label="个人任务领域">{(['全部',...activeDomains] as const).map(d=><button key={d} aria-label={domainLabel(d)} data-domain={d} aria-pressed={p.domain===d} onClick={()=>p.onDomain(d)}><strong>{domainLabel(d)}</strong><small>{(()=>{const rows=personalActions(p.confirmed.actions,p.period,d);const r=p.optionalOnly?processedStats(rows.filter(a=>a.optional)):personalProgress(rows);return r.done+'/'+r.total})()}</small></button>)}</div>
   {searchOpen&&<div className="or-search"><input aria-label="搜索当前个人任务" placeholder="搜索当前范围…" value={p.search} onChange={e=>p.onSearch(e.target.value)}/>{p.search&&<button onClick={()=>p.onSearch('')}>清除</button>}</div>}
   {!searchOpen&&!!p.search&&<div className="or-personal-filter-summary"><span>正在筛选：{p.search}</span><button onClick={()=>p.onSearch('')}>清除筛选</button></div>}
   <div className="or-ops-metrics or-personal-metrics" aria-label="个人已确认完成度"><div><small>{p.optionalOnly?'自由已处理':'必做完成'}</small><b>{stats.done}/{stats.total}</b><i><em style={{width:(stats.total?stats.done/stats.total*100:0)+'%'}}/></i></div><div><small>{p.optionalOnly?'自由剩余':'必做剩余'}</small><b>{stats.total-stats.done}</b></div>{!p.optionalOnly&&<div><small>可选剩余</small><b>{scope.filter(a=>a.optional&&!isSettled(a)).length}</b></div>}</div>
  </div>
  {p.optionalOnly&&<div className="or-personal-filter-summary"><span>仅查看可选任务 · 无完成义务</span><button onClick={()=>p.onOptionalOnly?.(false)}>显示全部任务</button></div>}
  <div className="or-ops-toolbar"><label><input type="checkbox" checked={p.showDone} onChange={e=>p.onShowDone(e.target.checked)}/> {p.period==='weekly'?'显示已处理':'显示已完成'}{p.period==='weekly'?' · '+current.filter(a=>a.done).length+' 完成 · '+current.filter(a=>a.skipped).length+' 不做':''}</label><small>{p.period==='daily'?'每日 04:00 JST':'周一 04:00 JST'} 刷新</small></div>
  {activeDomains.filter(d=>p.domain==='全部'||p.domain===d).map(d=>{
   const all=scope.filter(a=>a.domain===d),rr=shown.filter(a=>a.domain===d),r=personalProgress(all)
   if(!rr.length)return null
   const primary=rr.filter(a=>!a.optional).sort((a,b)=>Number(a.done)-Number(b.done))
   const optional=rr.filter(a=>a.optional)
   return <section className="or-panel or-compact-group or-personal-card" data-domain={d} key={d+':'+p.period}>
    <GroupWindow title={domainLabel(d)} items={primary} secondaryCount={optional.length} previewLimit={null} forceExpanded={!!p.search.trim()} header={<h3 className="or-domain-head" style={{color:colors[d]}}>{domainLabel(d)}<small>{p.optionalOnly?processedStats(all.filter(a=>a.optional)).done+'/'+all.filter(a=>a.optional).length+' 已处理':r.done+'/'+r.total+' 必做'}</small></h3>} renderItems={p.rows} secondary={optional.length>0?<details className="or-optional-group" open={p.optionalOnly||p.search.trim()?true:undefined}><summary>可选任务 <span>{optional.filter(a=>!isSettled(a)).length} 待办 / {optional.length} 项</span></summary>{p.rows(optional)}</details>:undefined}/>
   </section>
  })}
  {!shown.length&&<p className="or-panel or-muted">{current.length?'当前范围待处理任务已清空。可显示已处理记录。':'当前范围暂无任务。'}</p>}
 </section>
}
