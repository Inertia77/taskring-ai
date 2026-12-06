import {useEffect,useId,useState} from 'react'
import type {Domain,OrbitData} from './orbitData'
import {dialProgress,dialArc,dialPoint,fraction,sectorFraction} from './starDialModel'
import {tierLabels} from './gameConfigModel'
import {ledgerEvent,manualKey,readLedger,readRunning,timerKey} from './ledgerStorage'
type Props={data:OrbitData;compact:boolean;uid:string;demo:boolean;pending:number;urgent:number;onToday:(domain:Domain|'全部')=>void;onGame:(tier:number,period:'daily'|'limited')=>void;onTime:()=>void;onDeadline?:()=>void}
export function StarDial({data,compact,uid,demo,pending,urgent,onToday,onGame,onTime,onDeadline}:Props){
 const id=useId().replace(/:/g,'')
 const {core,domains,tiers,complete}=dialProgress(data)
 const pct=complete?100:Math.floor(fraction(core.done,core.total)*100)
 const [timer,setTimer]=useState<'running'|'draft'|'idle'>('idle')
 useEffect(()=>{const refresh=()=>{const r=readRunning(timerKey(uid,demo),demo);setTimer(r&&r.end===undefined?'running':r||readLedger(manualKey(uid,demo),demo)?'draft':'idle')};refresh();window.addEventListener(ledgerEvent,refresh);window.addEventListener('storage',refresh);window.addEventListener('focus',refresh);return()=>{window.removeEventListener(ledgerEvent,refresh);window.removeEventListener('storage',refresh);window.removeEventListener('focus',refresh)}},[uid,demo])
 // Light is a narrow luminous filament with optically soft scattering, not a filled band.
 const light=(radius:number,start:number,span:number,color:string,standby=false)=>{
  const d=dialArc(radius,start,span),quiet=standby&&!complete
  return <g className="or-hud-light" data-light={quiet?'standby':complete?'complete':'active'} fill="none" strokeLinecap="round" pointerEvents="none">
   <path className="or-hud-light-halo" d={d} stroke={color} strokeWidth="3.6" filter={'url(#'+id+'farGlow)'} opacity={complete ? .68 : quiet ? .28 : .48}/>
   <path className="or-hud-light-aura" d={d} stroke={color} strokeWidth="2.6" filter={'url(#'+id+'nearGlow)'} opacity={complete ? .95 : quiet ? .42 : .72}/>
   <path className="or-hud-progress" d={d} stroke={color} strokeWidth={quiet?1.65:2.3} opacity={quiet ? .82 : 1}/>
   <path className="or-hud-light-core" d={d} stroke="#f0faff" strokeWidth={quiet ? .45 : .72} opacity={complete ? .95 : quiet ? .4 : .76}/>
  </g>
 }
 const sector=(radius:number,start:number,span:number,color:string,ratio:number,standby=false)=><g className="or-hud-track" fill="none">
  <path d={dialArc(radius,start,span)} stroke={color} strokeWidth="3.5" opacity=".09"/>
  <path d={dialArc(radius,start,span)} stroke={color} strokeWidth=".65" opacity=".34"/>
  {[-3.1,3.1].map(offset=><path key={offset} d={dialArc(radius+offset,start,span)} stroke={color} strokeWidth=".45" opacity=".24"/>)}
  {ratio>0&&light(radius,start,span*ratio,color,standby)}
 </g>
 const statuses=[{label:'7日临期',value:urgent,color:urgent?'#f1a68b':'#536d85',action:onDeadline??(()=>onGame(tiers.find(t=>t.urgent)?.key||1,'limited'))},{label:'待同步',value:pending,color:pending?'#efd18f':'#536d85',action:undefined},{label:'计时',value:timer==='running'?'运行':timer==='draft'?'待确认':'空闲',color:timer==='running'?'#7ce0d6':timer==='draft'?'#efd18f':'#536d85',action:onTime}]
 return <div className={'or-hud-dial'+(compact?' is-compact':' is-expanded')} data-full-ring={complete}>
  <svg className="or-hud-svg" viewBox="0 0 240 240" role="img" aria-label={'核心完成 '+core.done+'/'+core.total}>
   <defs><filter id={id+'farGlow'} x="-40%" y="-40%" width="180%" height="180%" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation="3.1"/></filter><filter id={id+'nearGlow'} x="-35%" y="-35%" width="170%" height="170%" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation="1.15"/></filter><radialGradient id={id+'bg'}><stop stopColor="#243c58"/><stop offset=".55" stopColor="#101e34"/><stop offset="1" stopColor="#0a1324"/></radialGradient><radialGradient id={id+'core'} cx=".38" cy=".3"><stop stopColor="#314a63"/><stop offset="1" stopColor="#0c1a2c"/></radialGradient><linearGradient id={id+'gold'}><stop stopColor="#b58d50"/><stop offset=".5" stopColor="#ffe6af"/><stop offset="1" stopColor="#e9b96c"/></linearGradient></defs>
   <circle cx="120" cy="120" r="115" fill={'url(#'+id+'bg)'}/>
   {Array.from({length:45},(_,i)=><circle key={i} cx={(i*37.71+7)%226+7} cy={(i*i*19.17+13)%226+7} r={i%13===0?.95:.45} fill="#d3e8ff" opacity={.08+i%5*.06}/>)}
   <g className="or-five-engraving" aria-hidden="true" pointerEvents="none" fill="none" stroke="#d4b77e" strokeWidth=".55" opacity=".34"><circle cx="120" cy="120" r="117"/><circle cx="120" cy="120" r="110" strokeDasharray="1 5"/><path d="M120 3 V9 M120 231 V237 M3 120 H9 M231 120 H237"/>{[0,90,180,270].map(a=>{const p=dialPoint(113,a);return <path key={a} d={`M${p.x} ${p.y-2.5} l2.5 2.5 -2.5 2.5 -2.5 -2.5Z`}/>})}<path d="M120 11 a5 5 0 1 0 5 7 a4 4 0 0 1 -5 -7Z" fill="#d4b77e" stroke="none"/></g>
   <g fill="none" stroke="#5d7e9e"><circle cx="120" cy="120" r="113" strokeOpacity=".42"/><circle cx="120" cy="120" r="105" strokeOpacity=".22" strokeDasharray="1 4"/><circle cx="120" cy="120" r="78" strokeOpacity=".25"/><circle cx="120" cy="120" r="51" strokeOpacity=".3"/></g>
   {Array.from({length:72},(_,i)=>{const a=dialPoint(i%6===0?109:111,i*5),b=dialPoint(115,i*5);return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={i%6===0?'#a6c5dd':'#49657e'} strokeWidth={i%6===0?1.2:.65}/>})}
   {tiers.map((t,i)=>{const start=i*90+5,angle=start+40,p=dialPoint(101,angle),labelAngle=angle>90&&angle<270?angle-180:angle>270?angle-360:angle,progressTier=t.key<=2||t.total>0,ratio=sectorFraction(t.done,t.total,!progressTier);return <g key={t.key} className="or-hud-sector" data-orbit-tier={t.key} onClick={()=>onGame(t.key,progressTier?'daily':'limited')}><title>{t.fullLabel} · {progressTier?(t.total?t.done+'/'+t.total:'无常规配置'):'常亮 · '+t.ready+' 项可执行限时'}</title>{sector(90,start,80,t.color,ratio,!progressTier)}
    <path d={dialArc(90,start,80)} stroke="transparent" strokeWidth="23" fill="none"/>
    <text className="or-hud-tier-label" x={p.x} y={p.y+2.8} transform={'rotate('+labelAngle+' '+p.x+' '+p.y+')'} textAnchor="middle" fill={t.color} fontSize="8.4" fontWeight="750">{tierLabels[t.key]}</text>
   </g>})}
   {domains.map((d,i)=>{const start=i*120-55,p=dialPoint(65,start+54);return <g key={d.key} className="or-hud-sector" onClick={()=>onToday(d.key)}><title>{d.key} · {d.done}/{d.total}</title>{sector(64,start,108,d.color,sectorFraction(d.done,d.total))}<path d={dialArc(64,start,108)} stroke="transparent" fill="none" strokeWidth="22"/><rect x={p.x-16} y={p.y-8} width="32" height="16" rx="5" fill="#0d1a2b" stroke={d.color} strokeOpacity=".6"/><text x={p.x} y={p.y+3.7} fill={d.color} fontSize="10" fontWeight="700" textAnchor="middle">{d.key}</text></g>})}
   <g className="or-hud-sector" onClick={()=>onToday('全部')}><title>查看今日行动</title>
    <circle cx="120" cy="120" r="46" fill={'url(#'+id+'core)'} stroke="#668098" strokeWidth=".7"/>
    <circle cx="120" cy="120" r="42" fill="none" stroke="#526073" strokeWidth="1"/>
    {pct>0&&light(42,0,360*fraction(core.done,core.total),'#efcb8a')}
    <text x="120" y="103" fill="#bbcee1" fontSize="10" textAnchor="middle">今日必做</text><text x="120" y="128" fill="#ffe4ac" fontWeight="750" fontSize="27" textAnchor="middle">{core.total?pct+'%':'—'}</text><text x="120" y="143" fill="#c3d4e5" fontSize="10" textAnchor="middle">{core.done}/{core.total} 已确认</text>
   </g>
   {statuses.map((s,i)=>{const angle=90+i*120,p=dialPoint(113,angle);return <g key={s.label} onClick={s.action} className={s.action?'or-hud-sector':undefined}><title>{s.label+' '+s.value}</title><circle cx={p.x} cy={p.y} r="5" fill="#0a1424" stroke={s.color}/><circle cx={p.x} cy={p.y} r="2.5" fill={s.color}/></g>})}
  </svg>
  {!compact&&<div className="or-hud-legend"><div className="or-hud-legend-group"><small>内环 · 今日必做</small>{domains.map(d=><button key={d.key} onClick={()=>onToday(d.key)}><i style={{background:d.color}}/>{d.key}<b>{d.total?d.done+'/'+d.total:'—'}</b></button>)}</div><div className="or-hud-legend-group"><small>外环 · 游戏态势</small>{tiers.map(t=><button key={t.key} onClick={()=>onGame(t.key,t.key<=2||t.total>0?'daily':'limited')}><i style={{background:t.color}}/>{tierLabels[t.key]}<b>{t.key<=2||t.total>0?(t.total?t.done+'/'+t.total:'—'):t.ready+' 限时'}</b></button>)}</div><div className="or-hud-state-legend">{statuses.map(s=><span key={s.label}><i style={{background:s.color}}/>{s.label} {s.value}</span>)}</div></div>}
 </div>
}
