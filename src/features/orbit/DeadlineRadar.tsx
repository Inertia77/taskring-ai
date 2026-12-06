import {useState} from 'react'
import type {Action,OrbitData} from './orbitData'
import {deadlineBand,remainingLabel} from './orbitStats'
import {tierLabels,tierColors} from './gameConfigModel'

export function DeadlineRadar({data,items,now,onOpen}:{data:OrbitData;items:Action[];now:number;onOpen:(a:Action)=>void}){
 const [expanded,setExpanded]=useState(false)
 const [showWatch,setShowWatch]=useState(false)
 const priority=items.filter(a=>!a.optional||a.tier===1||a.tier===2)
 const watch=items.filter(a=>a.optional&&(a.tier===3||a.tier===4))
 const bands=[{key:'critical',label:'24小时内'},{key:'soon',label:'1–3天'},{key:'week',label:'3–7天'}] as const
 const counts=Object.fromEntries(bands.map(b=>[b.key,priority.filter(a=>deadlineBand(a.deadlineMs!-now)===b.key).length]))
 const list=expanded?priority:priority.slice(0,3)
 const renderRow=(a:Action)=>{
   const band=deadlineBand(a.deadlineMs!-now)
   const jst=new Date(a.deadlineMs!+9*3600000).toISOString()
   const deadline=a.deadlineDateOnly?jst.slice(5,10)+' 全天':jst.slice(5,16).replace('T',' ')
   const tier=a.tier??0
   return <button key={a.id} className="or-deadline-row" data-band={band} onClick={()=>onOpen(a)}>
    <span className="or-deadline-name"><strong>{a.title}</strong><small><span style={{color:tierColors[tier]}}>{tierLabels[tier]??'游戏'}</span> · {data.games.find(g=>g.game_key===a.game)?.game_name??a.game}{a.optional?' · 自由':' · 必要'}</small></span>
    <span className="or-deadline-time"><b>{remainingLabel(a.deadlineMs!-now)}</b><small>{deadline} JST</small></span><span aria-hidden="true">›</span>
   </button>
 }
 return <section id="or-deadline-radar" className="or-panel or-deadline-radar" aria-label="七日星轨" tabIndex={-1}>
  <div className="or-command-heading"><div><small>DEADLINE RADAR</small><h2>七日星轨 · 限时预警</h2></div><strong className="or-deadline-total">{priority.length}<small> 项重点临期</small></strong></div>
  <div className="or-deadline-bands">{bands.map(b=><div key={b.key} data-band={b.key}><small>{b.label}</small><b>{counts[b.key]}</b></div>)}</div>
  {priority.length===0?<p className="or-muted or-deadline-empty">暂无核心、伴随或指定必要的七日临期活动。</p>:<div className="or-deadline-list">{list.map(renderRow)}</div>}
  {priority.length>3&&<button className="or-deadline-more" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?'收起列表':'展开其余 '+(priority.length-3)+' 项'}</button>}
  {watch.length>0&&<><button className="or-deadline-watch" aria-expanded={showWatch} onClick={()=>setShowWatch(v=>!v)}><span>γ / δ 自选关注</span><b>{watch.length} 项 · {showWatch?'收起':'展开'}</b></button>{showWatch&&<div className="or-deadline-list">{watch.map(renderRow)}</div>}</>}
  <p className="or-command-footnote">必要与自由明确区分 · 限时不计入今日星环 · 未确认期限不参与倒计时</p>
 </section>
}
