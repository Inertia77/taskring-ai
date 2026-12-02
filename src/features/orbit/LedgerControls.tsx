import { useEffect,useState } from 'react'
import { TIME_CATEGORIES,buildTimeLog,type TimeDraft,type OrbitData } from './orbitData'
const labels:Record<string,string>={game:'游戏',language:'语言与音乐',it_ai:'IT / AI',science:'自然科学',creator:'创作',body:'身体',economy:'经济',life:'生活'}
type Running={id:string;title:string;category:string;start:number;end?:number}
function readRunning(key:string):Running|null{try{const r=JSON.parse(sessionStorage.getItem(key)||'null');return r&&typeof r.id==='string'&&typeof r.title==='string'&&Number.isFinite(r.start)?r:null}catch{return null}}
function dateInput(n:number){return new Date(n+9*3600000).toISOString().slice(0,16)}
export function LedgerControls({uid,data,demo,online,busy,onSave}:{uid:string;data?:OrbitData;demo:boolean;online:boolean;busy:boolean;onSave:(draft:TimeDraft)=>Promise<boolean>}){
  const key='taskring-orbit-timer-v1:'+ (demo?'demo':uid)
  const [running,setRunning]=useState<Running|null>(()=>readRunning(key))
  const [now,setNow]=useState(Date.now)
  const [title,setTitle]=useState('')
  const [category,setCategory]=useState('life')
  const [manual,setManual]=useState(false)
  const [start,setStart]=useState(()=>dateInput(Date.now()-30*60000))
  const [end,setEnd]=useState(()=>dateInput(Date.now()))
  const [pending,setPending]=useState<TimeDraft|null>(null)
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState('')
  useEffect(()=>{if(!running)return;const tick=setInterval(()=>setNow(Date.now()),1000);return ()=>clearInterval(tick)},[running])
  const persist=(r:Running|null)=>{setRunning(r);try{if(r)sessionStorage.setItem(key,JSON.stringify(r));else sessionStorage.removeItem(key)}catch{/* memory remains available */}}
  const submit=async(d:TimeDraft,fromTimer:boolean)=>{
    if(saving||busy||!online)return
    setError('')
    try{buildTimeLog(d)}catch(e){setError(e instanceof Error?e.message:String(e));return}
    setSaving(true);if(!fromTimer)setPending(d)
    try{if(await onSave(d)){if(fromTimer)persist(null);else{setPending(null);setManual(false)}setTitle('')}else setError('尚未确认，保留原记录，可重试。')}
    catch(e){setError(e instanceof Error?e.message:String(e))}
    finally{setSaving(false)}
  }
  const disabled=saving||busy||!online||!data
  const elapsed=running?Math.max(0,Math.floor(((running.end??now)-running.start)/1000)):0
  return <section className="or-panel or-ledger-controls"><div className="or-section-head"><h2>时间记录</h2><button disabled={!!running||!!pending||saving} onClick={()=>setManual(v=>!v)}>{manual?'返回计时':'手动补记'}</button></div>
    {running?<><div className="or-timer"><small>{running.title} · {labels[running.category]}</small><strong>{String(Math.floor(elapsed/3600)).padStart(2,'0')}:{String(Math.floor(elapsed/60)%60).padStart(2,'0')}:{String(elapsed%60).padStart(2,'0')}</strong></div><button disabled={disabled||elapsed<1} onClick={()=>{const r={...running,end:running.end??Date.now()};persist(r);void submit({...r,end:r.end,source:'timer'},true)}}>{running.end?'重试保存':'结束并保存'}</button><button disabled={saving||!!running.end} onClick={()=>{if(window.confirm('放弃本次尚未提交的计时？'))persist(null)}}>取消计时</button></>:<><label>记录标题<input value={pending?.title??title} disabled={!!pending} onChange={e=>setTitle(e.target.value)} maxLength={180} placeholder="例如：学习、游戏、创作"/></label><label>分类<select value={pending?.category??category} disabled={!!pending} onChange={e=>setCategory(e.target.value)}>{TIME_CATEGORIES.map(k=><option key={k} value={k}>{labels[k]}</option>)}</select></label>{manual?<><label>开始时间（JST）<input type="datetime-local" value={start} disabled={!!pending} onChange={e=>setStart(e.target.value)}/></label><label>结束时间（JST）<input type="datetime-local" value={end} disabled={!!pending} onChange={e=>setEnd(e.target.value)}/></label><button disabled={disabled||!(pending||title.trim())} onClick={()=>void submit(pending||{id:'orbit-time-'+crypto.randomUUID(),title,category,start:Date.parse(start+'+09:00'),end:Date.parse(end+'+09:00'),source:'manual'},false)}>{pending?'重试保存':'保存补记'}</button></>:<button disabled={disabled||!title.trim()} onClick={()=>{const n=Date.now();setNow(n);persist({id:'orbit-time-'+crypto.randomUUID(),title:title.trim(),category,start:n})}}>开始计时</button>}</>}
    {error&&<p role="alert" className="or-error">{error}</p>}<p className="or-muted">{demo?'模拟记录，不写入云端。':'计时保存在当前浏览器会话，结束后才提交共享账本；离线时保留计时，不伪造同步成功。'}</p>
  </section>
}
