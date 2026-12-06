import {useState,type ReactNode} from 'react'
import type {Action,Domain,OrbitData} from './orbitData'
import {GroupWindow} from './GroupWindow'
import {WeeklyLaneFilter} from './WeeklyLaneFilter'
import {personalActions,personalProgress,personalDomains,weeklyLanes,weeklyLane,laneMatches,type PersonalPeriod,type LaneFilter} from './personalOpsModel'
const colors:Record<string,string>={'事务':'#82c9ff','成长':'#baa5fc','生活':'#72dbbc'}
type Props={data:OrbitData;confirmed:OrbitData;period:PersonalPeriod;domain:Domain|'全部';onPeriod:(p:PersonalPeriod)=>void;onDomain:(d:Domain|'全部')=>void;showDone:boolean;onShowDone:(v:boolean)=>void;search:string;onSearch:(v:string)=>void;matches:(a:Action)=>boolean;visible:(a:Action[])=>Action[];rows:(a:Action[])=>ReactNode}
export function PersonalOpsPanel(p:Props){
 const [lane,setLane]=useState<LaneFilter>('all')
 const [searchOpen,setSearchOpen]=useState(false)
 const scope=personalActions(p.confirmed.actions,p.period,p.domain),matching=scope.filter(p.matches),stats=personalProgress(scope)
 const activeLane=p.period==='weekly'?lane:'all'
 const current=personalActions(p.data.actions,p.period,p.domain).filter(a=>laneMatches(a,activeLane)&&p.matches(a))
 const shown=p.visible(current)
 const resetLane=()=>setLane('all')
 const groupRows=(items:Action[])=>p.period==='daily'?p.rows(items):weeklyLanes.filter(([k])=>k!=='optional').map(([k,label])=>{const rr=items.filter(a=>weeklyLane(a)===k);return rr.length?<div className="or-lane" data-state={k} key={k}><h4>{label} <small>{rr.length}</small></h4>{p.rows(rr)}</div>:null})
 return <section className="or-queue or-today-v2 or-personal-ops">
  <div className="or-personal-controls">
   <div className="or-ops-period" role="group" aria-label="个人任务周期">{(['daily','weekly'] as const).map(k=><button key={k} aria-pressed={p.period===k} onClick={()=>{resetLane();p.onPeriod(k)}}>{k==='daily'?'日常':'周常'}</button>)}<button aria-label="搜索个人任务" aria-expanded={searchOpen} onClick={()=>setSearchOpen(v=>!v)}>⌕ 筛选{p.search?' ·':''}</button></div>
   <div className="or-filters" role="group" aria-label="个人任务领域">{(['全部',...personalDomains] as const).map(d=><button key={d} data-domain={d} aria-pressed={p.domain===d} onClick={()=>{resetLane();p.onDomain(d)}}>{d}</button>)}</div>
   {(searchOpen||!!p.search)&&<div className="or-search"><input aria-label="搜索当前个人任务" placeholder="搜索当前范围…" value={p.search} onChange={e=>p.onSearch(e.target.value)}/>{p.search&&<button onClick={()=>p.onSearch('')}>清除</button>}</div>}
   {p.period==='weekly'&&<WeeklyLaneFilter actions={matching} value={lane} onChange={setLane}/>}
   <div className="or-ops-metrics or-personal-metrics" aria-label="个人已确认完成度"><div><small>常规完成</small><b>{stats.done}/{stats.total}</b><i><em style={{width:(stats.total?stats.done/stats.total*100:0)+'%'}}/></i></div><div><small>必做剩余</small><b>{stats.total-stats.done}</b></div><div><small>可选剩余</small><b>{scope.filter(a=>a.optional&&!a.done).length}</b></div></div>
  </div>
  <div className="or-ops-toolbar"><label><input type="checkbox" checked={p.showDone} onChange={e=>p.onShowDone(e.target.checked)}/> 显示已完成</label><small>{p.period==='daily'?'每日 04:00 JST':'周一 04:00 JST'} 刷新</small></div>
  {personalDomains.filter(d=>p.domain==='全部'||p.domain===d).map(d=>{
   const all=scope.filter(a=>a.domain===d),rr=shown.filter(a=>a.domain===d),r=personalProgress(all)
   if(!rr.length)return null
   const primary=rr.filter(a=>!a.optional).sort((a,b)=>p.period==='weekly'?['sprint','steady','wait'].indexOf(weeklyLane(a))-['sprint','steady','wait'].indexOf(weeklyLane(b))||Number(a.done)-Number(b.done):Number(a.done)-Number(b.done)||Number(!!b.core)-Number(!!a.core)||Number(!!b.important)-Number(!!a.important))
   const optional=rr.filter(a=>a.optional)
   return <section className="or-panel or-compact-group or-personal-card" data-domain={d} key={d+':'+p.period}>
    <GroupWindow title={d} items={primary} secondaryCount={optional.length} forceExpanded={!!p.search.trim()||activeLane!=='all'} header={<h3 className="or-domain-head" style={{color:colors[d]}}>{d}<small>{r.done}/{r.total} 常规</small></h3>} renderItems={groupRows} secondary={optional.length>0?(activeLane==='optional'?p.rows(optional):<details className="or-optional-group" open={p.search.trim()?true:undefined}><summary>可选任务 <span>{optional.filter(a=>!a.done).length} 待办 / {optional.length} 项</span></summary>{p.rows(optional)}</details>):undefined}/>
   </section>
  })}
  {!shown.length&&<p className="or-panel or-muted">{current.length?'当前范围未完成任务已清空。可显示已完成记录。':'当前范围暂无任务。'}</p>}
 </section>
}
