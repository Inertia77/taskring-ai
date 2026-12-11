import {useState} from 'react'
import {useQuery,useQueryClient} from '@tanstack/react-query'
import {supabase} from '../../lib/supabaseClient'
import {createProjectRepository} from '../../data/projects/projectRepository'
import {createTaskRepository} from '../../data/tasks/taskRepository'
import {managementQueryKeys} from '../../data/queryKeys'
import type {Project,VentureStage} from '../../data/models'
import {economyProjects,ventureStages} from './economyModel'
import {safeTaskUrl} from './taskDetailsModel'
import type {OrbitData} from './orbitData'
export function EconomyPage({uid,data,demo,online,onProject}:{uid:string;data?:OrbitData;demo:boolean;online:boolean;onProject:(id:string)=>void;onBack:()=>void}){
 const qc=useQueryClient(),read=!demo&&online&&!!supabase
 const projects=useQuery({queryKey:managementQueryKeys.projects(uid),enabled:read,retry:false,queryFn:()=>createProjectRepository(supabase!,uid).list()})
 const tasks=useQuery({queryKey:managementQueryKeys.tasks(uid),enabled:read,retry:false,queryFn:()=>createTaskRepository(supabase!,uid).list()})
 const rows=economyProjects(projects.data||[],tasks.data||[])
 const [title,setTitle]=useState(''),[notes,setNotes]=useState(''),[adding,setAdding]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[stage,setStage]=useState<VentureStage>('opportunity')
 const canWrite=read&&projects.isSuccess&&tasks.isSuccess&&!projects.isError&&!tasks.isError&&!busy
 const reload=async()=>{await qc.invalidateQueries({queryKey:managementQueryKeys.projects(uid)});await qc.invalidateQueries({queryKey:managementQueryKeys.tasks(uid)})}
 const create=async()=>{if(!canWrite||!title.trim())return;setBusy(true);setMessage('');try{await createProjectRepository(supabase!,uid).create({title:title.trim(),notes:notes.trim()||null,priorityHint:null,targetDate:null,ventureStage:'opportunity'});setTitle('');setNotes('');setAdding(false);await reload();setMessage('机会已加入正式项目库。')}catch{setMessage('保存未确认，请刷新项目后核对。')}finally{setBusy(false)}}
 const move=async(p:Project,stage:VentureStage)=>{if(!canWrite||p.venture_stage===stage)return;setBusy(true);setMessage('');try{const {data:saved,error}=await supabase!.from('projects').update({venture_stage:stage}).eq('user_id',uid).eq('id',p.id).eq('updated_at',p.updated_at).select('id,venture_stage').maybeSingle();if(error||!saved||saved.venture_stage!==stage)throw new Error('stage not confirmed');await reload();setMessage('阶段已更新。')}catch{setMessage('项目可能已变化，请刷新后重试。');await reload()}finally{setBusy(false)}}
 const configured=(data?.workspace?.configuration.refs||[]).find(g=>g.id==='ref-group-economy')?.items||[]
 const original=[{code:'t034',title:'原经济战略资料'},{code:'t035',title:'EC 项目资料'}].flatMap(t=>{const url=data?.workspace?.configuration.tasks?.find(r=>r.code===t.code)?.url;return url?[{id:t.code,title:t.title,url,enabled:true}]:[]})
 const links=[...new Map([...configured,...original].filter(l=>l.enabled!==false&&l.url&&safeTaskUrl(l.url)).map(l=>[l.url,l])).values()]
 return <section className="or-workspace or-economy-workspace" aria-label="经济战略工作台">
 <details className="or-panel or-economic-income"><summary>收入结构与长期战略</summary><div className="or-sector-income"><span>本职工作<small>基础收入</small></span><span>游戏UP主<small>第一副业 · GUCC</small></span><span>第二副业<small>自主探索</small></span><span>第三副业<small>长期储备</small></span></div></details>
 <section className="or-panel or-sector-card" data-sector="economy"><header><h2>机会与验证</h2><button disabled={!canWrite} onClick={()=>setAdding(v=>!v)}>{adding?'收起':'＋ 新机会'}</button></header><p>事业推进按主轨计划执行，项目本身不设每日硬性里程碑。所有阶段使用现有项目库，关联任务只在原项目内维护。</p>
 {demo?<p>演示模式不写入生产项目。</p>:!online||projects.isError||tasks.isError?<p role="alert">暂时无法读取项目；保留现有数据。</p>:!projects.isSuccess||!tasks.isSuccess?<p>读取项目…</p>:null}
 {adding&&<form className="or-economy-form" onSubmit={e=>{e.preventDefault();void create()}}><label>机会名称<input required maxLength={180} value={title} onChange={e=>setTitle(e.target.value)} placeholder="例如：待验证的AI辅助服务"/></label><label>机会假设<textarea value={notes} onChange={e=>setNotes(e.target.value)} rows={3} placeholder="需要解决的问题、目标对象、初步想法"/></label><button disabled={!canWrite||!title.trim()}>保存机会</button></form>}
 {message&&<p role="status">{message}</p>}</section>
 <div className="or-economy-tabs" role="group" aria-label="经济项目阶段">{ventureStages.map(s=><button key={s.key} aria-pressed={s.key===stage} onClick={()=>setStage(s.key)}><b>{rows.filter(r=>r.stage===s.key&&!r.closed).length}</b><span>{s.label}</span></button>)}</div><div className="or-venture-board">{ventureStages.map(s=><section data-selected={s.key===stage} className="or-panel or-sector-card" key={s.key} data-sector="economy"><header><h2>{s.label}</h2><b>{rows.filter(r=>r.stage===s.key&&!r.closed).length}</b></header><p>{s.description}</p>{rows.filter(r=>r.stage===s.key&&!r.closed).map(r=><article className="or-economy-project" key={r.project.id}><button className="or-economy-title" onClick={()=>onProject(r.project.id)}>{r.project.title} ›</button><small>{r.project.status==='active'?'推进中':r.project.status==='paused'?'已暂停':'等待'} · 关联行动 {r.done}/{r.total}</small>{r.next&&<p>下一项待处理：{r.next.title}</p>}<label>当前阶段<select disabled={!canWrite} value={r.stage} onChange={e=>void move(r.project,e.target.value as VentureStage)}>{ventureStages.map(v=><option key={v.key} value={v.key}>{v.label}</option>)}</select></label></article>)}{!rows.some(r=>r.stage===s.key&&!r.closed)&&<p className="or-muted">暂无项目</p>}</section>)}</div>
 {rows.some(r=>r.closed)&&<details className="or-panel"><summary>已结束项目</summary>{rows.filter(r=>r.closed).map(r=><button key={r.project.id} onClick={()=>onProject(r.project.id)}>{r.project.title} ›</button>)}</details>}
 {!!links.length&&<section className="or-panel or-sector-card" data-sector="economy"><h2>战略资料</h2><div className="or-sector-actions">{links.filter(l=>l.enabled!==false&&l.url&&safeTaskUrl(l.url)).map(l=><a key={l.id} className="or-sector-link" href={safeTaskUrl(l.url!)!} target="_blank" rel="noopener noreferrer">{l.title} ↗</a>)}</div></section>}</section>
}
