import {useEffect,useRef,useState} from 'react'
import type {OrbitRank} from './ascensionModel'
import {claimHonor} from './honorRepository'
import {bonusRank,rankMomentKey,rankMomentSpec,quietMoment,type BonusRank} from './rankMomentModel'
export function RankMomentArt({rank}:{rank:BonusRank}){
 const m=rankMomentSpec[rank]
 return <div className="or-rank-art" aria-hidden="true"><svg viewBox="0 0 320 320">
 <circle cx="160" cy="160" r="144" fill={m.color} opacity=".045"/>
 {Array.from({length:m.particles},(_,i)=><circle key={i} className="or-rank-particle" cx={160+Math.sin(i*2.39996)*(25+i/m.particles*120)} cy={160+Math.cos(i*2.39996)*(25+i/m.particles*120)} r={i%7===0?2:1} fill={m.color} style={{animationDelay:(i%9)*.035+'s'}}/>)}
 <g className="or-rank-orbits" stroke={m.color} fill="none">{Array.from({length:m.orbits},(_,i)=><ellipse key={i} cx="160" cy="160" rx={142-i*7} ry={27+i*10} transform={'rotate('+(i*180/m.orbits-28)+' 160 160)'} strokeWidth={rank==='S+'?1.8:1.4} strokeOpacity={.9-i*.055}/>)}</g>
 {rank!=='A+'&&<circle cx="160" cy="160" r="111" fill="none" stroke={m.color} strokeDasharray="1 5"/>}
 {rank==='S+'&&<g className="or-rank-crown" fill="none" stroke={m.color}><circle cx="160" cy="160" r="126" strokeDasharray="3 6"/><circle cx="160" cy="160" r="92"/>{Array.from({length:8},(_,i)=><path key={i} transform={'rotate('+i*45+' 160 160)'} d="M160 22 165 34 160 46 155 34Z" fill={m.color}/>)}</g>}
 <path className="or-daily-nucleus" d="M160 91 175 145 229 160 175 175 160 229 145 175 91 160 145 145Z" fill={m.color}/><path d="M160 141 179 160 160 179 141 160Z" fill="#fff5df"/>
 </svg></div>
}
export function RankMoment({uid,date,rank,eligible}:{uid:string;date:string;rank:OrbitRank;eligible:boolean}){
 const stage=bonusRank(rank)
 const key=stage?rankMomentKey(uid,date,stage):''
 const played=useRef(new Set<string>())
 const [active,setActive]=useState<{key:string;rank:BonusRank}|null>(null)
 useEffect(()=>{
  if(!eligible||!stage||!uid||!date||!key||played.current.has(key)||quietMoment(Date.now()))return
  let alive=true
  const timer=window.setTimeout(()=>{void (async()=>{
   if(quietMoment(Date.now()))return
   let local=false;try{local=localStorage.getItem(key)==='1'}catch{/* cloud guard */}
   try{const won=await claimHonor(uid,stage,date);if(!alive)return;played.current.add(key);if(!won||local||quietMoment(Date.now()))return;try{localStorage.setItem(key,'1')}catch{/* cloud guard */}setActive({key,rank:stage})}catch{/* retry after confirmed observation */}
  })()},4200)
  return()=>{alive=false;window.clearTimeout(timer)}
 },[eligible,stage,uid,date,key])
 useEffect(()=>{if(!active)return;const timer=window.setTimeout(()=>setActive(null),rankMomentSpec[active.rank].duration);return()=>window.clearTimeout(timer)},[active])
 if(!eligible||!active||active.key!==key)return null
 const m=rankMomentSpec[active.rank]
 return <div className="or-rank-moment" data-rank={active.rank} style={{animationDuration:m.duration+'ms',color:m.color}} aria-live="polite"><RankMomentArt rank={active.rank}/><div className="or-daily-moment-copy"><small>ORBIT // {active.rank} · {m.en}</small><strong style={{color:m.color}}>{m.title}</strong><span>{m.caption}</span></div></div>
}
