import {useState} from 'react'
import type {Action,OrbitData} from './orbitData'
import {deadlineBand,remainingLabel} from './orbitStats'
import {tierLabels,tierColors} from './gameConfigModel'

export function DeadlineRadar({data,items,now,onOpen}:{data:OrbitData;items:Action[];now:number;onOpen:(a:Action)=>void}){
 const [expanded,setExpanded]=useState(false)
 const bands=[{key:'critical',label:'24小时内'},{key:'soon',label:'1–3天'},{key:'week',label:'3–7天'}] as const
 const counts=Object.fromEntries(bands.map(b=>[b.key,items.filter(a=>deadlineBand(a.deadlineMs!-now)===b.key).length]))
 const list=expanded?items:items.slice(0,3)
 return <section id="or-deadline-radar" className="or-panel or-deadline-radar" aria-label="七日星轨" tabIndex={-1}>
  <div className="or-command-heading"><div><small>DEADLINE RADAR</small><h2>七日星轨 · 限时预警</h2></div><strong className="or-deadline-total">{items.length}<small> 项临期</small></strong></div>
  <div className="or-deadline-bands">{bands.map(b=><div key={b.key} data-band={b.key}><small>{b.label}</small><b>{counts[b.key]}</b></div>)}</div>
  {items.length===0?<p className="or-muted or-deadline-empty">未来7天内没有已开放、截止已确认的未完成活动。</p>:<div className="or-deadline-list">{list.map(a=>{
   const band=deadlineBand(a.deadlineMs!-now)
   const deadline=new Date(a.deadlineMs!+9*3600000).toISOString().slice(5,16).replace('T',' ')
   const tier=a.tier??0
   return <button key={a.id} className="or-deadline-row" data-band={band} onClick={()=>onOpen(a)}>
    <span className="or-deadline-name"><strong>{a.title}</strong><small><span style={{color:tierColors[tier]}}>{tierLabels[tier]??'游戏'}</span> · {data.games.find(g=>g.game_key===a.game)?.game_name??a.game}{tier>=3?' · 自选关注':''}</small></span>
    <span className="or-deadline-time"><b>{remainingLabel(a.deadlineMs!-now)}</b><small>{deadline} JST</small></span><span aria-hidden="true">›</span>
   </button>
  })}</div>}
  {items.length>3&&<button className="or-deadline-more" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?'收起列表':'展开其余 '+(items.length-3)+' 项'}</button>}
  <p className="or-command-footnote">按截止时间排序 · 不计入今日必做 · 未确认期限不参与倒计时</p>
 </section>
}
