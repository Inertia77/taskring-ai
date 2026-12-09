import type {Task,Project} from '../../data/models'
import type {ActiveTodayPlan} from '../../data/dailyPlans/models'
export type StrategyTab='overview'|'projects'|'tasks'|'daily'|'timeline'|'all'
export type DeadlineEntry={id:string;kind:'project'|'task';title:string;date:string|null;deadline:number|null}
const ended=(status:string)=>['done','completed','cancelled','archived','discarded'].includes(status)
const dateOnly=(date:string)=>Date.parse(date+'T23:59:59.999+09:00')
export function strategySummary(tasks:Task[],projects:Project[],plan:ActiveTodayPlan|null,now:number){
 const openTasks=tasks.filter(t=>!ended(t.status)),openProjects=projects.filter(p=>!ended(p.status))
 const entry=(kind:DeadlineEntry['kind'],id:string,title:string,date:string|null):DeadlineEntry=>{
  const n=date?(kind==='project'?dateOnly(date):Date.parse(date)):NaN
  return {kind,id,title,date:date&&Number.isFinite(n)?date:null,deadline:Number.isFinite(n)?n:null}
 }
 const timeline=[...openTasks.map(t=>entry('task',t.id,t.title,t.due_at)),...openProjects.map(p=>entry('project',p.id,p.title,p.target_date))].sort((a,b)=>(a.deadline??Infinity)-(b.deadline??Infinity)||a.title.localeCompare(b.title,'zh'))
 const pendingPlan=(plan?.items||[]).filter(i=>!ended(i.current_state)&&!ended(i.task.status))
 const projectRows=openProjects.map(p=>{const linked=tasks.filter(t=>t.project_id===p.id&&t.status!=='cancelled');return {project:p,done:linked.filter(t=>['done','completed'].includes(t.status)).length,total:linked.length}})
 return {openTasks,openProjects,pendingPlan,projectRows,timeline,overdue:timeline.filter(t=>t.deadline!==null&&t.deadline<now),soon:timeline.filter(t=>t.deadline!==null&&t.deadline>=now&&t.deadline-now<=7*86400000)}
}
export type StrategySummary=ReturnType<typeof strategySummary>
