import {useState} from 'react'
import {correctTimeLog,type TimeLog,type TimeChange} from './orbitData'
import {timeLabels} from './timeOrbitModel'
const jst=(value:string)=>Number.isFinite(Date.parse(value))?new Date(Date.parse(value)+9*3600000).toISOString().slice(0,19):''
export function TimeHistoryEditor({log,mode,busy,onClose,onCommit}:{log:TimeLog;mode:'edit'|'delete';busy:boolean;onClose:()=>void;onCommit:(change:TimeChange)=>Promise<void>}){
 const [title,setTitle]=useState(log.title),[start,setStart]=useState(()=>jst(log.started_at)),[end,setEnd]=useState(()=>jst(log.ended_at))
 const [attempt,setAttempt]=useState<TimeChange|null>(null),[saving,setSaving]=useState(false),[error,setError]=useState('')
 const locked=!!attempt||busy||saving
 const submit=async()=>{
  if(busy||saving)return
  setError('')
  try{
   const change=attempt||{original:log,deletedAt:new Date().toISOString(),...(mode==='edit'?{replacement:correctTimeLog(log,{id:'orbit-time-'+crypto.randomUUID(),title,start:Date.parse(start+'+09:00'),end:Date.parse(end+'+09:00')})}:{})}
   setAttempt(change);setSaving(true)
   await onCommit(change)
   onClose()
  }catch(e){setError(e instanceof Error?e.message:'保存未确认，请刷新核对或重试')}
  finally{setSaving(false)}
 }
 return <div className="or-modal" role="dialog" aria-modal="true" aria-label={mode==='edit'?'更正时间记录':'删除时间记录'}><form className="or-panel or-editor" onSubmit={e=>{e.preventDefault();void submit()}}>
  <div className="or-section-head"><h2>{mode==='edit'?'更正时间记录':'删除时间记录'}</h2><button type="button" disabled={busy||saving} onClick={onClose}>关闭</button></div>
  {mode==='edit'?<>
   <label>记录标题<input value={title} onChange={e=>setTitle(e.target.value)} disabled={locked} maxLength={180} required/></label>
   <label>开始时间（JST）<input type="datetime-local" step="1" value={start} onChange={e=>setStart(e.target.value)} disabled={locked} required/></label>
   <label>结束时间（JST）<input type="datetime-local" step="1" value={end} onChange={e=>setEnd(e.target.value)} disabled={locked} required/></label>
   <p className="or-muted">分类：{timeLabels[log.category]||log.category}。保留原任务关联；更正时原记录将被替换为新的记录 ID，旧记录不会重新同步。</p>
  </>:<><strong>{log.title}</strong><p>{start.replace('T',' ')} — {end.replace('T',' ')} · JST</p><p className="or-muted">删除会同步至 Classic，并永久保留删除标记以防旧记录恢复。该操作不提供一键撤销。</p></>}
  {error&&<p role="alert" className="or-error">{error}</p>}
  {attempt&&error&&<p className="or-muted">重试使用相同的记录 ID；关闭前请核对最新账本，避免重复操作。</p>}
  <button type="submit" disabled={busy||saving||mode==='edit'&&!title.trim()}>{saving?'保存中…':attempt?'重试并核对':mode==='edit'?'确认更正':'确认删除'}</button>
 </form></div>
}
