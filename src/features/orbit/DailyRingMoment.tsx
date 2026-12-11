import {useEffect,useRef,useState} from 'react'
import {claimHonor} from './honorRepository'
import {quietMoment} from './rankMomentModel'

export function DailyRingMoment({uid,date,eligible}:{uid:string;date:string;eligible:boolean}){
 const key='taskring-orbit-daily-ring:'+encodeURIComponent(uid)+':'+date
 const played=useRef('')
 const [active,setActive]=useState('')
 useEffect(()=>{
  if(!eligible||!uid||!date||played.current===key||quietMoment(Date.now()))return
  let alive=true
  const timer=window.setTimeout(()=>{void (async()=>{
   let local=false;try{local=localStorage.getItem(key)==='1'}catch{/* cloud guard */}
   try{const won=await claimHonor(uid,'A',date);if(!alive)return;played.current=key;if(!won||local||quietMoment(Date.now()))return;try{localStorage.setItem(key,'1')}catch{/* cloud guard */}setActive(key)}catch{/* retry only after a new confirmed observation */}
  })()},0)
  return()=>{alive=false;window.clearTimeout(timer)}
 },[eligible,uid,date,key])
 useEffect(()=>{
  if(!active)return
  const timer=window.setTimeout(()=>setActive(''),4000)
  return()=>window.clearTimeout(timer)
 },[active])
 if(!eligible||active!==key)return null
 return <div className="or-daily-moment" aria-live="polite">
  <DailyRingArt/>
  <div className="or-daily-moment-copy"><small>ORBIT // Ω</small><strong>星海为你加冕</strong><span>今日的星光，皆已归位。</span></div>
 </div>
}

export function DailyRingArt(){return <div className="or-daily-moment-art" aria-hidden="true">
   <svg viewBox="0 0 320 320">
    {Array.from({length:36},(_,i)=><circle key={i} className="or-daily-spark" cx={160+Math.sin(i*2.39996)*(32+i*3.2)} cy={160+Math.cos(i*2.39996)*(32+i*3.2)} r={i%5===0?2:1} fill={['#efcb8a','#b4a0f6','#84bce9','#70dbc9'][i%4]}/>)}
    <g className="or-daily-orbits" fill="none" strokeWidth="3">{['#efcb8a','#b4a0f6','#84bce9','#70dbc9'].map((c,i)=><ellipse key={c} cx="160" cy="160" rx={124-i*12} ry={39+i*12} transform={'rotate('+(i*45-20)+' 160 160)'} stroke={c}/>)}</g>
    <circle cx="160" cy="160" r="106" fill="none" stroke="#eac98a" strokeDasharray="1 7"/>
    <path className="or-daily-nucleus" d="M160 105 173 147 215 160 173 173 160 215 147 173 105 160 147 147Z" fill="#fff1c7"/>
   </svg>
  </div>}
