import {domainLabel} from './domainLabel'
import type {Action,OrbitData} from './orbitData'
import type {StrategySummary} from './strategyModel'
import {inDashboard} from './dashboardPhaseModel'
import {actionableLimited} from './orbitStats'
export type TaskSource='personal'|'study'|'game'|'event'|'ai'|'native'
export type TaskState='pending'|'waiting'|'done'|'skipped'
export type UnifiedEntry={key:string;title:string;source:TaskSource;state:TaskState;context:string;deadline?:number;obligation:'required'|'optional'|'independent';action?:Action;nativeId?:string}
export const sourceLabels:Record<TaskSource,string>={personal:'个人循环',study:'双轨学习',game:'游戏常规',event:'限时周期',ai:'AI 协作',native:'单次任务'}
export const stateLabels:Record<TaskState,string>={pending:'待处理',waiting:'未就绪',done:'已完成',skipped:'不做'}
export function unifiedTasks(data:OrbitData|undefined,summary:StrategySummary|undefined,now:number):UnifiedEntry[]{
 const rows:UnifiedEntry[]=[]
 const weekday=data?new Date(data.date+'T00:00:00Z').getUTCDay():0
 const aiIds=new Set((data?.workspace?.configuration.tasks||[]).filter(t=>t.enabled!==false&&t.ai_enabled===true&&(!t.days?.length||t.days.includes(weekday))).map(t=>t.id))
 for(const a of data?.actions||[]){
  if(a.aiCollab?!!data?.workspace&&(!a.definitionId||!aiIds.has(a.definitionId)):!inDashboard(a))continue
  const source:TaskSource=a.aiCollab?'ai':a.period==='sequence'?'study':a.period==='limited'?'event':a.domain==='游戏'?'game':'personal'
  const waiting=a.disabled&&!a.development||a.period==='limited'&&!actionableLimited(a,now)
  const state:TaskState=a.done?'done':a.skipped?'skipped':waiting?'waiting':'pending'
  const name=data?.games.find(g=>g.game_key===a.game)?.game_name||domainLabel(a.domain)
  const cycle=a.period==='weekly'?'周常':a.period==='limited'?'活动':a.period==='sequence'?'今日学习':'日常'
  rows.push({key:'orbit:'+a.id,title:a.title,source,state,context:name+' · '+cycle,deadline:source==='event'?a.deadlineMs:undefined,obligation:source==='ai'||source==='event'?'independent':a.optional?'optional':'required',action:a})
 }
 const planned=new Set(summary?.pendingPlan.map(i=>i.task.id)||[])
 for(const t of summary?.openTasks||[]){
  const p=summary?.openProjects.find(p=>p.id===t.project_id)
  const deadline=t.due_at?Date.parse(t.due_at):NaN
  const waiting=t.status!=='active'||!!t.not_before&&Date.parse(t.not_before)>now
  rows.push({key:'native:'+t.id,title:t.title,source:'native',state:waiting?'waiting':'pending',context:(planned.has(t.id)?'今日已安排':'未结束')+' · '+(p?.title||'单次任务'),deadline:Number.isFinite(deadline)?deadline:undefined,obligation:'independent',nativeId:t.id})
 }
 const rank={pending:0,waiting:1,done:2,skipped:3}
 return rows.sort((a,b)=>rank[a.state]-rank[b.state]||Number(b.obligation==='required')-Number(a.obligation==='required')||(a.deadline??Infinity)-(b.deadline??Infinity)||a.title.localeCompare(b.title,'zh'))
}
