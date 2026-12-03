import type {CSSProperties} from 'react'

export type StarPoint={x:number;y:number}
export type StellarPulse={id:string;title:string;count:number;status:'pending'|'confirmed'|'offline'|'demo';point?:StarPoint}

export function starPoint(el:HTMLElement):StarPoint{
 const r=el.getBoundingClientRect()
 return {x:r.left+r.width/2,y:r.top+r.height/2}
}

export function StellarFeedback({pulse}:{pulse:StellarPulse}){
 return <div className="or-stellar-fx" data-sync={pulse.status}>
  {pulse.point&&<div className="or-stellar-origin" aria-hidden="true" style={{left:pulse.point.x,top:pulse.point.y}}>
   <i className="or-stellar-wave"/><i className="or-stellar-flash"/>
   {Array.from({length:8},(_,i)=><i key={i} className="or-stellar-particle" style={{'--angle':i*45+'deg','--reach':(i%2?36:51)+'px','--delay':(i%3)*18+'ms'} as CSSProperties}/>)}
  </div>}
  <div className="or-stellar-card" aria-live="polite" aria-atomic="true">
   <svg className="or-stellar-emblem" viewBox="0 0 80 80" aria-hidden="true">
    <circle cx="40" cy="40" r="32" fill="none" stroke="#526e9b" strokeDasharray="2 6"/>
    <circle className="or-stellar-orbit" cx="40" cy="40" r="25" fill="none" stroke="#eac98a" strokeWidth="2" strokeDasharray="116 42" strokeLinecap="round"/>
    <ellipse cx="40" cy="40" rx="34" ry="13" transform="rotate(-35 40 40)" fill="none" stroke="#9bdfff" strokeWidth="1.2"/>
    <path className="or-stellar-core" d="M40 19 45 35 61 40 45 45 40 61 35 45 19 40 35 35Z" fill="#a5e7ff"/>
    <path d="M40 31 49 40 40 49 31 40Z" fill="#fff4d7"/>
    <circle cx="17" cy="18" r="1.5" fill="#c1d7ff"/><circle cx="66" cy="25" r="2" fill="#f7d89d"/><circle cx="63" cy="62" r="1.4" fill="#b9e5ff"/>
   </svg>
   <div className="or-stellar-copy"><small>STELLAR RESONANCE</small><strong>星辰共鸣 <b>+{pulse.count}</b></strong><span>{pulse.title}</span><em>{pulse.status==='confirmed'?'星轨已同步':pulse.status==='pending'?'已勾选 · 同步中':pulse.status==='offline'?'本地已记录 · 待同步':'演示任务已完成'}</em></div>
  </div>
 </div>
}
