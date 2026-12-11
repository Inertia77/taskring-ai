import { useEffect,useRef,useState } from 'react'
import { TIME_CATEGORIES,buildTimeLog,type TimeDraft,type OrbitData } from './orbitData'
import {ledgerEvent,manualKey,putLedger,readLedger,readRunning,timerKey,type Running} from './ledgerStorage'
const labels:Record<string,string>={game:'游戏',language:'语言与音乐',it_ai:'IT / AI',science:'自然科学',creator:'创作',body:'身体',economy:'经济',life:'生活'}
function readPending(key:string,demo:boolean):TimeDraft|null{
 const r=readLedger(key,demo) as TimeDraft|null
 if(!r||r.source!=='manual')return null
 try{buildTimeLog(r,Math.max(Date.now(),r.end));return r}catch{return null}
}
function dateInput(n:number){return new Date(n+9*3600000).toISOString().slice(0,16)}
export function LedgerControls({uid,data,demo,online,busy,onSave,initialTitle='',initialCategory='life',initialManual=false}:{initialTitle?:string;initialCategory?:string;initialManual?:boolean;uid:string;data?:OrbitData;demo:boolean;online:boolean;busy:boolean;onSave:(draft:TimeDraft)=>Promise<boolean>}){
 const key=timerKey(uid,demo),pendingKey=manualKey(uid,demo)
 const [running,setRunning]=useState<Running|null>(()=>readRunning(key,demo))
 const [pending,setPending]=useState<TimeDraft|null>(()=>readPending(pendingKey,demo))
 const [now,setNow]=useState(Date.now)
 const [title,setTitle]=useState(initialTitle)
 const [category,setCategory]=useState(initialCategory)
 const [manual,setManual]=useState(()=>initialManual||!!readPending(pendingKey,demo))
 const [start,setStart]=useState(()=>dateInput(Date.now()-30*60000))
 const [end,setEnd]=useState(()=>dateInput(Date.now()))
 const [saving,setSaving]=useState(false)
 const [error,setError]=useState('')
 const inFlight=useRef(false)
 useEffect(()=>{if(!running||running.end!==undefined)return;const tick=setInterval(()=>setNow(Date.now()),1000);return ()=>clearInterval(tick)},[running])
 const persistRunning=(r:Running|null,expected:Running|null=running)=>{putLedger(key,demo,r,expected);setRunning(r)}
 useEffect(()=>{const refresh=()=>{if(inFlight.current)return;setRunning(readRunning(key,demo));const p=readPending(pendingKey,demo);setPending(p);if(p)setManual(true)};window.addEventListener('storage',refresh);window.addEventListener(ledgerEvent,refresh);return()=>{window.removeEventListener('storage',refresh);window.removeEventListener(ledgerEvent,refresh)}},[key,pendingKey,demo])
 const submit=async(d:TimeDraft,fromTimer:boolean)=>{
  if(inFlight.current||saving||busy||!online)return
  setError('')
  try{
   buildTimeLog(d)
   if(fromTimer)persistRunning({id:d.id,title:d.title,category:d.category,start:d.start,end:d.end})
   else{putLedger(pendingKey,demo,d,pending);setPending(d)}
  }catch(e){setError(e instanceof Error?e.message:String(e));return}
  inFlight.current=true;setSaving(true)
  try{
   if(await onSave(d)){
    if(fromTimer)persistRunning(null,{id:d.id,title:d.title,category:d.category,start:d.start,end:d.end})
    else{putLedger(pendingKey,demo,null,d);setPending(null);setManual(false)}
    setTitle('')
   }else setError('尚未确认，已保留原记录 ID。返回本页或刷新后可继续重试。')
  }catch(e){setError(e instanceof Error?e.message:String(e))}
  finally{inFlight.current=false;setSaving(false)}
 }
 const disabled=saving||busy||!online||!data
 const elapsed=running?Math.max(0,Math.floor(((running.end??now)-running.start)/1000)):0
 const invalidEnded=!!running&&running.end!==undefined&&(Math.round((running.end-running.start)/1000)>86400||Math.round((running.end-running.start)/1000)<1)
 const cancelTimer=()=>{if(window.confirm('放弃本次无效或尚未提交的计时？'))try{persistRunning(null);setError('')}catch(e){setError(e instanceof Error?e.message:String(e))}}
 return <section className="or-panel or-ledger-controls"><div className="or-section-head"><h2>时间记录</h2><button disabled={!!running||!!pending||saving} onClick={()=>setManual(v=>!v)}>{manual?'返回计时':'手动补记'}</button></div>
 {running?<><div className="or-timer"><small>{running.title} · {labels[running.category]}</small><strong>{String(Math.floor(elapsed/3600)).padStart(2,'0')}:{String(Math.floor(elapsed/60)%60).padStart(2,'0')}:{String(elapsed%60).padStart(2,'0')}</strong></div>
 {running.end!==undefined&&!invalidEnded&&<p className="or-muted">待确认 · 保留原记录 ID，重试不会新增同一笔记录。</p>}
 <button disabled={disabled||elapsed<1||invalidEnded} onClick={()=>void submit({...running,end:running.end??Date.now(),source:'timer'},true)}>{running.end!==undefined?'重试保存':'结束并保存'}</button>
 <button disabled={saving||busy||running.end!==undefined&&!invalidEnded} onClick={cancelTimer}>{invalidEnded?'清除无效计时':'取消计时'}</button>
 {elapsed>86400&&<p className="or-error">计时已超过24小时。尚未提交的计时可取消，再手动分段补记。</p>}</>:<>
 <label>记录标题<input value={pending?.title??title} disabled={!!pending} onChange={e=>setTitle(e.target.value)} maxLength={180} placeholder="例如：学习、游戏、创作"/></label>
 <label>分类<select value={pending?.category??category} disabled={!!pending} onChange={e=>setCategory(e.target.value)}>{TIME_CATEGORIES.map(k=><option key={k} value={k}>{labels[k]}</option>)}</select></label>
 {manual||pending?<><label>开始时间（JST）<input type="datetime-local" value={pending?dateInput(pending.start):start} disabled={!!pending} onChange={e=>setStart(e.target.value)}/></label><label>结束时间（JST）<input type="datetime-local" value={pending?dateInput(pending.end):end} disabled={!!pending} onChange={e=>setEnd(e.target.value)}/></label>
 {pending&&<p className="or-muted">待确认补记 · 原记录及时间已保留，请联网重试核对。</p>}
 <button disabled={disabled||!(pending||title.trim())} onClick={()=>void submit(pending||{id:'orbit-time-'+crypto.randomUUID(),title,category,start:Date.parse(start+'+09:00'),end:Date.parse(end+'+09:00'),source:'manual'},false)}>{pending?'重试保存':'保存补记'}</button></>:<button disabled={disabled||!title.trim()} onClick={()=>{try{const n=Date.now();persistRunning({id:'orbit-time-'+crypto.randomUUID(),title:title.trim(),category,start:n});setNow(n);setError('')}catch(e){setError(e instanceof Error?e.message:String(e))}}}>开始计时</button>}</>}
 {error&&<p role="alert" className="or-error">{error}</p>}<p className="or-muted">{demo?'模拟记录，不写入云端。':'计时及未确认补记保存在本机浏览器的账号独立草稿中，关闭后可恢复。云端回读确认后才清理。清除站点数据会丢失本地草稿；不跨设备同步。'}</p>
 </section>
}
