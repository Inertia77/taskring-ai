import {useQuery} from '@tanstack/react-query'
import type {ReactNode} from 'react'
import {supabase} from '../../lib/supabaseClient'
import {createTaskRepository} from '../../data/tasks/taskRepository'
import {createProjectRepository} from '../../data/projects/projectRepository'
import {createDailyPlanRepository} from '../../data/dailyPlans/dailyPlanRepository'
import {managementQueryKeys,todayQueryKeys} from '../../data/queryKeys'
import {planDateForInstant} from '../../data/planningDate'
import type {ActiveTodayPlan} from '../../data/dailyPlans/models'
import {strategySummary,type StrategyTab,type StrategySummary} from './strategyModel'
import {OrbitGlyph} from './OrbitGlyph'
export function useStrategy(uid:string,online:boolean,demo:boolean,now:number,enabled:boolean){
 const day=planDateForInstant(new Date(now),'Asia/Tokyo'),read=enabled&&online&&!demo&&!!supabase&&!!uid
 const tasks=useQuery({queryKey:managementQueryKeys.tasks(uid),enabled:read,retry:false,queryFn:()=>createTaskRepository(supabase!,uid).list()})
 const projects=useQuery({queryKey:managementQueryKeys.projects(uid),enabled:read,retry:false,queryFn:()=>createProjectRepository(supabase!,uid).list()})
 const plan=useQuery({queryKey:todayQueryKeys.plan(uid,day),enabled:read,retry:false,queryFn:async():Promise<ActiveTodayPlan|null>=>{const repo=createDailyPlanRepository(supabase!,uid),p=await repo.getActivePlan(day);return p?{plan:p,items:await repo.getPlanItems(p.id)}:null}})
 const failed=tasks.isError||projects.isError||plan.isError
 const ready=tasks.isSuccess&&projects.isSuccess&&plan.isSuccess
 return {summary:demo?strategySummary([],[],null,now):ready?strategySummary(tasks.data!,projects.data!,plan.data!,now):undefined,failed:!demo&&failed,day,refresh:()=>{if(read){void tasks.refetch();void projects.refetch();void plan.refetch()}}}
}
const labels:Record<StrategyTab,string>={overview:'总览',all:'任务总览',projects:'项目',tasks:'单次任务',daily:'今日安排',timeline:'时间线'}
const jst=(d:string)=>new Date(d).toLocaleString('zh-CN',{timeZone:'Asia/Tokyo',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
export function StrategyCenter({tab,setTab,summary,failed,online,demo,day,refresh,openControl,newItem,content,openTarget}:{tab:StrategyTab;setTab:(t:StrategyTab)=>void;summary?:StrategySummary;failed:boolean;online:boolean;demo:boolean;day:string;refresh:()=>void;openControl:()=>void;newItem:()=>void;content:ReactNode;openTarget:(kind:'task'|'project',id:string)=>void}){
 const entries=summary?.timeline||[]
 const groups=[{title:'已逾期',rows:summary?.overdue||[]},{title:'未来七天',rows:summary?.soon||[]},{title:'后续期限',rows:entries.filter(e=>e.deadline!==null&&!summary?.overdue.includes(e)&&!summary?.soon.includes(e))},{title:'未设期限',rows:entries.filter(e=>e.deadline===null)}]
 return <section className="or-strategy" aria-label="战略计划中心"><header className="or-strategy-heading"><div><small>STRATEGY / MISSION PLANNING</small><h2>战略计划中心</h2><p>项目、单次任务与每日安排 · 独立于必要星环</p></div><button onClick={newItem}>＋ 新增事项</button></header><div className="or-strategy-tabs" role="tablist" aria-label="计划视图">{(Object.keys(labels) as StrategyTab[]).map(t=><button key={t} role="tab" aria-selected={tab===t} onClick={()=>setTab(t)}>{labels[t]}</button>)}</div>
 {demo&&<p className="or-muted">演示模式 · 不读取真实项目，不写入云端。</p>}
 {(tab==='overview'||tab==='timeline')&&<>{!summary?<div className="or-panel"><p role={failed?'alert':'status'}>{!online?'离线 · 尚无完整计划数据':failed?'计划数据读取失败':'正在读取项目及计划…'}</p><button disabled={!online} onClick={refresh}>重新读取</button></div>:<>
 {!online&&<p className="or-muted">离线 · 显示已读取的数据。</p>}
 {tab==='overview'&&<><div className="or-strategy-metrics">{[{title:'未结束项目',value:summary.openProjects.length,tab:'projects'},{title:'未结束任务',value:summary.openTasks.length,tab:'tasks'},{title:'今日待处理',value:summary.pendingPlan.length,tab:'daily'},{title:'临期 / 逾期',value:summary.soon.length+summary.overdue.length,tab:'timeline'}].map(m=><button key={m.title} onClick={()=>setTab(m.tab as StrategyTab)}><small>{m.title}</small><strong>{m.value}</strong></button>)}</div><div className="or-strategy-columns"><section className="or-panel"><div className="or-section-head"><h3>今日推进 · {day}</h3><button onClick={()=>setTab('daily')}>安排与执行 ›</button></div>{summary.pendingPlan.length?summary.pendingPlan.slice(0,6).map(i=><div className="or-strategy-row" key={i.id}><span>{i.task.title}</span><small>{i.project?.title||'单次任务'}</small></div>):<p className="or-muted">没有已发布计划中的待处理事项。</p>}</section><section className="or-panel"><div className="or-section-head"><h3>项目态势</h3><button onClick={()=>setTab('projects')}>管理项目 ›</button></div>{summary.projectRows.length?summary.projectRows.slice(0,6).map(r=><div className="or-strategy-project" key={r.project.id}><div><strong>{r.project.title}</strong><small>{r.done}/{r.total} · {r.project.target_date||'未设目标日期'}</small></div><progress max={r.total||1} value={r.done}/></div>):<p className="or-muted">暂无未结束项目。</p>}</section></div></>}
 <section className="or-panel or-strategy-timeline"><div className="or-section-head"><h3>{tab==='overview'?'期限关注':'事项时间线'}</h3>{tab==='overview'&&<button onClick={()=>setTab('timeline')}>完整时间线 ›</button>}</div>{(tab==='overview'?groups.slice(0,2):groups).filter(g=>g.rows.length).map(g=><div key={g.title}><h4>{g.title} · {g.rows.length}</h4>{(tab==='overview'?g.rows.slice(0,4):g.rows).map(e=><button className="or-strategy-deadline" key={e.kind+e.id} onClick={()=>openTarget(e.kind,e.id)}><span>{e.title}</span><small>{e.kind==='project'?'项目':'任务'} · {e.date?(e.kind==='project'?e.date:jst(e.date)):'无期限'}</small></button>)}</div>)}{!(tab==='overview'?summary.soon.length+summary.overdue.length:entries.length)&&<p className="or-muted">{tab==='overview'?'暂无临期或逾期事项。':'暂无未结束事项。'}</p>}</section></>}</>}
 {(tab==='projects'||tab==='tasks'||tab==='daily'||tab==='all')&&content}
 <footer className="or-strategy-footer"><span>每日计划按 JST 00:00 换日；循环任务仍为 04:00。</span><button onClick={openControl}><OrbitGlyph name="config"/> 管理终端</button></footer></section>
}
export function StrategyBrief({summary,open}:{summary?:StrategySummary;open:()=>void}){if(!summary||!summary.pendingPlan.length&&!summary.soon.length&&!summary.overdue.length&&!summary.openProjects.length)return null;return <button className="or-strategy-brief" onClick={open}><OrbitGlyph name="plan"/><span><strong>战略计划</strong><small>{summary.openProjects.length} 项目 · {summary.pendingPlan.length} 今日待处理 · {summary.soon.length+summary.overdue.length} 临期 / 逾期</small></span><span>›</span></button>}
