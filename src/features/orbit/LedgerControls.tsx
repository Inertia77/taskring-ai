import { useEffect,useRef,useState } from 'react'
import { TIME_CATEGORIES,buildTimeLog,type TimeDraft,type OrbitData } from './orbitData'
const labels:Record<string,string>={game:'游戏',language:'语言与音乐',it_ai:'IT / AI',science:'自然科学',creator:'创作',body:'身体',economy:'经济',life:'生活'}
type Running={id:string;title:string;category:string;start:number;end?:number}
function readStored(key:string):unknown{try{return JSON.parse(sessionStorage.getItem(key)||'null')}catch{return null}}
function readRunning(key:string):Running|null{
 const r=readStored(key) as Running|null
 return r&&typeof r.id==='string'&&typeof r.title==='string'&&typeof r.category==='string'&&Number.isFinite(r.start)&&(r.end===undefined||Number.isFinite(r.end))?r:null
}
function readPending(key:string):TimeDraft|null{
 const r=readStored(key) as TimeDraft|null
 if(!r||r.source!=='manual')return null
 try{buildTimeLog(r,Math.max(Date.now(),r.end));return r}catch{return null}
}
function put(key:string,value:unknown){
 if(value===null)sessionStorage.removeItem(key)
 else sessionStorage.setItem(key,JSON.stringify(value))
 if(sessionStorage.getItem(key)!==(value===null?null:JSON.stringify(value)))throw new Error('本地记录保存未确认')
}
function dateInput(n:number){return new Date(n+9*3600000).toISOString().slice(0,16)}
export function LedgerControls({uid,data,demo,online,busy,onSave}:{uid:string;data?:OrbitData;demo:boolean;online:boolean;busy:boolean;onSave:(draft:TimeDraft)=>Promise<boolean>}){
 const key='taskring-orbit-timer-v1:'+(demo?'demo':uid),pendingKey='taskring-orbit-manual-v1:'+(demo?'demo':uid)
 const [running,setRunning]=useState<Running|null>(()=>readRunning(key))
 const [pending,setPending]=useState<TimeDraft|null>(()=>readPending(pendingKey))
 const [now,setNow]=useState(Date.now)
 const [title,setTitle]=useState('')
 const [category,setCategory]=useState('life')
 const [manual,setManual]=useState(()=>!!readPending(pendingKey))
 const [start,setStart]=useState(()=>dateInput(Date.now()-30*60000))
 const [end,setEnd]=useState(()=>dateInput(Date.now()))
 const [saving,setSaving]=useState(false)
 const [error,setError]=useState('')
 const inFlight=useRef(false)
 useEffect(()=>{if(!running||running.end!==undefined)return;const tick=setInterval(()=>setNow(Date.now()),1000);return ()=>clearInterval(tick)},[running])
 const persistRunning=(r:Running|null)=>{put(key,r);setRunning(r)}
 const submit=async(d:TimeDraft,fromTimer:boolean)=>{
  if(inFlight.current||saving||busy||!online)return
  setError('')
  try{
   buildTimeLog(d)
   if(fromTimer)persistRunning({id:d.id,title:d.title,category:d.category,start:d.start,end:d.end})
   else{put(pendingKey,d);setPending(d)}
  }catch(e){setError(e instanceof Error?e.message:String(e));return}
  inFlight.current=true;setSaving(true)
  try{
   if(await onSave(d)){
    if(fromTimer)persistRunning(null)
    else{put(pendingKey,null);setPending(null);setManual(false)}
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
 {error&&<p role="alert" className="or-error">{error}</p>}<p className="or-muted">{demo?'模拟记录，不写入云端。':'计时和未确认补记保存在当前浏览器会话，切换页面或刷新后可以恢复；关闭标签页可能清除会话。云端回读成功后才清理。'}</p>
 </section>
}
