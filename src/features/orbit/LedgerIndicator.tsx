import {useEffect,useState} from 'react'
import {ledgerEvent,manualKey,readLedger,readRunning,timerKey} from './ledgerStorage'
export function LedgerIndicator({uid,demo,onOpen}:{uid:string;demo:boolean;onOpen:()=>void}){
 const key=timerKey(uid,demo),manual=manualKey(uid,demo)
 const [running,setRunning]=useState(()=>readRunning(key,demo))
 const [pending,setPending]=useState(()=>!!readLedger(manual,demo))
 const [now,setNow]=useState(Date.now)
 useEffect(()=>{const refresh=()=>{setRunning(readRunning(key,demo));setPending(!!readLedger(manual,demo));setNow(Date.now())};refresh();window.addEventListener('storage',refresh);window.addEventListener(ledgerEvent,refresh);window.addEventListener('focus',refresh);return()=>{window.removeEventListener('storage',refresh);window.removeEventListener(ledgerEvent,refresh);window.removeEventListener('focus',refresh)}},[key,manual,demo])
 useEffect(()=>{if(!running||running.end!==undefined)return;const id=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(id)},[running])
 if(!running&&!pending)return null
 const sec=running?Math.max(0,Math.floor(((running.end??now)-running.start)/1000)):0
 const clock=[Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(n=>String(n).padStart(2,'0')).join(':')
 return <button className="or-global-timer" onClick={onOpen}><span>{running?running.end===undefined?'◷ 计时中':'◷ 待确认计时':'◷ 待确认补记'}</span><strong>{running?running.title:'时间记录'}</strong>{running&&<b>{clock}</b>}<span>›</span></button>
}
