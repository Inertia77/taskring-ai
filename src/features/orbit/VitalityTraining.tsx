import type {DevelopmentProgress} from './developmentModel'
import {useRef,useState} from 'react'
import type {OrbitData,TimeDraft} from './orbitData'
import {activityTitles,vitalityGoals,vitalityProgress,type ActivityKind} from './vitalityModel'
import {safeTaskUrl} from './taskDetailsModel'
const labels:Record<ActivityKind,string>={strength:'力量',cardio:'有氧 / 快走',mobility:'活动度'}
export function VitalityTraining({data,progress,onRecovery,canRecord,onSave,onStart}:{data:OrbitData;progress?:DevelopmentProgress;onRecovery?:(rest:boolean)=>void;canRecord:boolean;onSave:(d:TimeDraft)=>Promise<boolean>;onStart?:(title:string)=>void}){
 const goals=progress?.policy??vitalityGoals
 const stats=vitalityProgress(data.logs||[],data.date,goals)
 const [kind,setKind]=useState<ActivityKind|null>(null),[minutes,setMinutes]=useState(progress?.policy.exerciseMinutes??15),[saving,setSaving]=useState(false),[message,setMessage]=useState(''),[manual,setManual]=useState(false)
 const draft=useRef<TimeDraft|null>(null)
 const current=kind||stats.recommended
 const old=(Object.values(data.workspace?.configuration.fitness?.days||{})).flatMap(d=>d.training||[])
 const raw=old.find(i=>i.id===(current==='strength'?'train-mon-rowan':'train-tue-mobility'))?.url
 const guide=current==='cardio'?null:raw?safeTaskUrl(raw):null
 const reset=()=>{draft.current=null;setMessage('')}
 const record=async()=>{
  if(!canRecord||saving)return
  const end=Date.now()
  const input=draft.current??{id:crypto.randomUUID(),title:activityTitles[current],category:'body',start:end-minutes*60000,end,source:'manual' as const}
  draft.current=input;setSaving(true);setMessage('')
  try{if(await onSave(input)){draft.current=null;setKind(null);setMessage('已记录真实运动量。')}else setMessage('尚未确认保存；可原样重试。')}catch{setMessage('尚未确认保存；可原样重试。')}finally{setSaving(false)}
 }
 return <div className="or-vitality-training">{progress?.active&&progress.policy.exerciseEnabled&&<section className="or-development-panel or-exercise-progress"><header><strong>{progress.exerciseRequired?'身体激活 · 主轨必做':progress.exerciseRest?'身体激活 · 恢复日':'身体激活 · 弹性休息日'}</strong><b>{Math.floor(progress.exerciseSeconds/60)}/{progress.policy.exerciseMinutes} 分钟</b></header><p>本周有效运动日 {progress.exerciseDays}/{progress.exerciseTarget} · {progress.exerciseDone?'今日已达成':'真实运动累计自动完成'}</p>{onRecovery&&(progress.exerciseRequired||progress.exerciseRest)&&<button disabled={!canRecord} onClick={()=>{if(progress.exerciseRest||window.confirm('身体不适时可设为恢复日。今天不要求运动，也不会记录虚构的运动量。'))onRecovery(!progress.exerciseRest)}}>{progress.exerciseRest?'取消恢复日':'身体不适 · 设为恢复日'}</button>}</section>}<div className="or-sector-income"><span>力量训练 <b>{stats.strengthDays}/{goals.strengthDays} 天</b><small>同一天累计至少{goals.strengthMinutes}分钟</small></span><span>有氧运动 <b>{stats.cardio}/{goals.cardioMinutes} 分钟</b><small>本周实际记录</small></span></div>
 <p>今日建议：{labels[stats.recommended]} · {progress?.exerciseRequired?progress.policy.exerciseMinutes+' 分钟':stats.recommended==='mobility'?'5–10 分钟':'15 分钟'}。按身体状态调整，可休息，不补债。</p>
 <div className="or-sector-actions" role="group" aria-label="运动类型">{(Object.keys(labels) as ActivityKind[]).map(k=><button key={k} disabled={saving} aria-pressed={current===k} onClick={()=>{reset();setKind(k)}}>{labels[k]}</button>)}{guide&&<a className="or-sector-link" href={guide} target="_blank" rel="noopener noreferrer">原训练指导 ↗</a>}</div>
 <div className="or-sector-actions">{onStart&&<button className="or-primary-cta" disabled={!canRecord||saving} onClick={()=>onStart(activityTitles[current])}>打开训练计时</button>}<button aria-expanded={manual} onClick={()=>setManual(m=>!m)}>{manual?'收起补记':'补记已完成运动'}</button></div>
 {manual&&<><div className="or-sector-actions"><label htmlFor="or-exercise-minutes">实际分钟</label><select id="or-exercise-minutes" disabled={saving} value={minutes} onChange={e=>{reset();setMinutes(Number(e.target.value))}}>{[...new Set([5,10,15,20,25,30,40,45,60,minutes,progress?.policy.exerciseMinutes??15])].sort((a,b)=>a-b).map(m=><option key={m} value={m}>{m}</option>)}</select><button disabled={!canRecord||saving} onClick={()=>void record()}>{saving?'正在同步…':'刚完成 · 记录'}</button></div><small>仅在实际运动结束后记录；时间按刚结束的时段估算。较早的运动请使用时间星环手动记录，并选择相同运动名称。初始周目标可调整，旧打卡不推算运动量。</small></>}{message&&<p role="status">{message}</p>}</div>
}
