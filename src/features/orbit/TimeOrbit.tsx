import {useMemo,useState} from 'react'
import type {OrbitData,TimeChange,TimeLog} from './orbitData'
import {TimeHistoryEditor} from './TimeHistoryEditor'
import {businessDate} from './orbitData'
import {projectTimeDay,projectTimeRange,dateShift,durationLabel,jstClock,timeLabels,categoryColor} from './timeOrbitModel'
const DAY=86400000
export function TimeOrbit({data,busy=false,canEdit=false,onChangeLog}:{data?:OrbitData;busy?:boolean;canEdit?:boolean;onChangeLog?:(change:TimeChange)=>Promise<void>}){
 const [editing,setEditing]=useState<{log:TimeLog;mode:'edit'|'delete'}|null>(null)
 const today=data?.date||businessDate(),[date,setDate]=useState(''),[range,setRange]=useState<1|7|30>(1)
 const chosen=date||today
 const logs=data?.logs
 const model=useMemo(()=>projectTimeDay(logs||[],chosen),[logs,chosen])
 const days=useMemo(()=>range===1?[]:projectTimeRange(logs||[],chosen,range),[logs,chosen,range])
 const covered=days.length?days.reduce((n,x)=>n+x.covered,0):model.covered
 const total=days.length?days.reduce((n,x)=>n+x.total,0):model.total
 const overlap=days.length?days.reduce((n,x)=>n+x.overlap,0):model.overlap
 const categories=days.length?days.reduce<Record<string,number>>((acc,d)=>{for(const [k,v] of Object.entries(d.categories))acc[k]=(acc[k]||0)+v;return acc},{}):model.categories
 return <>
 <section className="or-panel or-time-orbit"><div className="or-section-head"><h2>时间轨道 · JST</h2><small>04:00 重置</small></div>
 <div className="or-filters" aria-label="时间范围">{([1,7,30] as const).map(n=><button key={n} aria-pressed={range===n} onClick={()=>setRange(n)}>{n===1?'单日':n===7?'近7日':'近30日'}</button>)}</div>
 <div className="or-date-nav"><button aria-label="前一天" onClick={()=>setDate(dateShift(chosen,-1))}>‹</button><label><span>{range===1?'业务日':'统计截止日'}</span><input type="date" value={chosen} max={today} onChange={e=>{if(/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)&&e.target.value<=today)setDate(e.target.value)}}/></label><button aria-label="后一天" disabled={chosen>=today} onClick={()=>setDate(dateShift(chosen,1))}>›</button><button onClick={()=>setDate(today)}>今日</button></div>
 {range===1?<svg viewBox="0 0 280 250" className="or-time-ring-v2" role="img" aria-label={'已覆盖 '+durationLabel(model.covered)+'，重叠 '+durationLabel(model.overlap)}>
  <circle cx="140" cy="125" r="91" stroke="#2d4159" strokeWidth="17" fill="none"/>
  {model.segments.map((s,i)=>{const length=2*Math.PI*91,span=(s.to-s.from)/DAY*length,offset=-(s.from-model.start)/DAY*length;return <circle key={i} cx="140" cy="125" r="91" fill="none" stroke={s.overlap?'#f1ae76':categoryColor(s.category)} strokeWidth="17" strokeDasharray={span+' '+length} strokeDashoffset={offset} transform="rotate(-90 140 125)"/>})}
  {Array.from({length:24},(_,i)=>{const rad=i*Math.PI/12;return <line key={i} x1={140+Math.sin(rad)*103} y1={125-Math.cos(rad)*103} x2={140+Math.sin(rad)*(i%3===0?108:105)} y2={125-Math.cos(rad)*(i%3===0?108:105)} stroke="#607993" strokeWidth={i%3===0?1.5:.6}/>})}
  {Array.from({length:8},(_,i)=>{const h=i*3,rad=h*Math.PI/12;return <text key={i} x={140+Math.sin(rad)*119} y={129-Math.cos(rad)*116} fill="#b4c9de" fontSize="10" textAnchor="middle">{String((h+4)%24).padStart(2,'0')}</text>})}
  <text x="140" y="104" fontSize="11" fill="#a8bfd7" textAnchor="middle">实际覆盖</text><text x="140" y="132" fontSize="23" fontWeight="700" fill="#f4d69b" textAnchor="middle">{durationLabel(model.covered)}</text><text x="140" y="151" fontSize="10" fill="#9cb6cf" textAnchor="middle">未记录 {durationLabel(DAY-model.covered)}</text>
 </svg>:<div className="or-time-trend" aria-label={range+'日覆盖时长'}>{days.map(d=><button key={d.date} title={d.date+' · '+durationLabel(d.covered)} aria-label={d.date+' '+durationLabel(d.covered)} onClick={()=>{setDate(d.date);setRange(1)}}><span className="or-trend-track"><i style={{height:d.covered/DAY*100+'%'}}/></span>{(range===7||Number(d.date.slice(-2))%5===0||d.date===chosen)&&<small>{d.date.slice(5)}</small>}</button>)}</div>}
 <div className="or-time-summary"><div><small>覆盖时长</small><strong>{durationLabel(covered)}</strong></div><div><small>记录合计</small><strong>{durationLabel(total)}</strong></div><div><small>重叠时段</small><strong>{durationLabel(overlap)}</strong></div></div>
 {Object.entries(categories).sort((a,b)=>b[1]-a[1]).map(([k,v])=><div className="or-time-label" key={k}><i style={{background:categoryColor(k)}}/>{timeLabels[k]||k}<b>{durationLabel(v)}</b></div>)}
 {overlap>0&&<p className="or-muted">橙色为同时存在多条记录的时段；覆盖时长按并集计算，分类记录合计可能重复。</p>}
 <p className="or-muted">业务日为 04:00 至次日 04:00；跨日记录按实际交集拆分，不修改原账本。未记录时间不推断为任何活动。</p>
 </section>
 {range===1&&<section className="or-panel"><h3>当日记录 · {model.records.length} 项</h3>{model.records.length?model.records.slice().reverse().map(r=><div className="or-task or-time-record" key={r.log.id}><i style={{background:categoryColor(r.log.category)}}/><span><strong>{r.log.title}</strong><small>{jstClock(r.from)}–{jstClock(r.to)} · {durationLabel(r.to-r.from)}{r.clipped?' · 跨业务日':''}</small></span>{onChangeLog&&<div className="or-history-actions"><button disabled={!canEdit||busy} onClick={()=>setEditing({log:r.log,mode:'edit'})}>更正</button><button disabled={!canEdit||busy} onClick={()=>setEditing({log:r.log,mode:'delete'})}>删除</button></div>}</div>):<p className="or-muted">暂无记录</p>}</section>}
 <p className="or-muted">新旧终端共用原时间记录。{canEdit?'更正或删除会同步至共享账本。':'联网并读取最新账本后可更正或删除。'}</p>
 {editing&&onChangeLog&&<TimeHistoryEditor key={editing.log.id+editing.mode} log={editing.log} mode={editing.mode} busy={busy||!canEdit} onClose={()=>setEditing(null)} onCommit={onChangeLog}/>}
 </>
}
