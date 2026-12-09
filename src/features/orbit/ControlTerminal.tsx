import {useState} from 'react'
import {OrbitGlyph,type OrbitGlyphName} from './OrbitGlyph'
import type {OrbitPage} from './orbitNavigation'
import type {OrbitData,Workspace} from './orbitData'

type Module={page:OrbitPage;icon:OrbitGlyphName;title:string;description:string;tag:string}
const groups:{label:string;modules:Module[]}[]=[
 {label:'任务与内容',modules:[
  {page:'manage',icon:'task',title:'个人任务',description:'循环任务 · 新增、编辑、启停',tag:'TASKS'},
  {page:'aiConfig',icon:'config',title:'AI 协作',description:'Prompt · Chat · 归档入口',tag:'AI'},
  {page:'gameConfig',icon:'games',title:'游戏管理',description:'游戏分级 · 日常周常定义',tag:'GAMES'},
  {page:'studyConfig',icon:'study',title:'双轨学习',description:'学科名称 · 学习入口',tag:'ACADEMY'},
  {page:'config',icon:'library',title:'资料与配置',description:'分组、资料、移动、JSON 补丁',tag:'LIBRARY'},
  {page:'projects',icon:'project',title:'项目与单次任务',description:'创建、编辑、取消、项目状态',tag:'PROJECTS'}]},
 {label:'执行与系统',modules:[
  {page:'todayPlan',icon:'plan',title:'手动每日计划',description:'安排原生单次任务',tag:'PLAN'},
  {page:'time',icon:'time',title:'时间账本',description:'补记、修正、删除记录',tag:'TIME'},
  {page:'history',icon:'history',title:'执行历史',description:'历史记录 · 可恢复操作',tag:'HISTORY'},
  {page:'settings',icon:'settings',title:'系统设置',description:'账户、同步、应用更新',tag:'SYSTEM'}]}
]
const modules=groups.flatMap(g=>g.modules)
export const isControlPage=(page:OrbitPage)=>page==='control'||modules.some(m=>m.page===page)||page==='newTask'||page==='newProject'
export function ControlNav({page,open,exit}:{page:OrbitPage;open:(page:OrbitPage)=>void;exit:()=>void}){
 return <aside className="or-control-side" aria-label="管理终端导航"><div className="or-control-brand"><OrbitGlyph name="config"/><div><small>CONTROL // 01</small><strong>管理终端</strong></div></div><label className="or-control-mobile-select">管理模块<select aria-label="选择管理模块" value={page==='newTask'||page==='newProject'?'projects':page} onChange={e=>open(e.target.value as OrbitPage)}><option value="control">管理总览</option>{groups.map(g=><optgroup key={g.label} label={g.label}>{g.modules.map(m=><option key={m.page} value={m.page}>{m.title}</option>)}</optgroup>)}</select></label><button className="or-control-nav-item" aria-current={page==='control'?'page':undefined} onClick={()=>open('control')}><OrbitGlyph name="domains"/><span>管理总览</span></button>{groups.map(g=><div className="or-control-nav-group" key={g.label}><small>{g.label}</small>{g.modules.map(m=><button key={m.page} className="or-control-nav-item" aria-current={m.page===page||m.page==='projects'&&['newTask','newProject'].includes(page)?'page':undefined} onClick={()=>open(m.page)}><OrbitGlyph name={m.icon}/><span>{m.title}</span></button>)}</div>)}<button className="or-control-exit" onClick={exit}><OrbitGlyph name="orbit"/> 返回星环</button></aside>
}
export function ControlHome({data,demo,online,failed,open,newTask}:{data?:OrbitData;demo:boolean;online:boolean;failed:boolean;open:(page:OrbitPage)=>void;newTask:()=>void}){
 const [term,setTerm]=useState('')
 const cfg=data?.workspace?.configuration
 const q=term.trim().toLowerCase()
 const list=modules.filter(m=>[m.title,m.description,m.tag].join(' ').toLowerCase().includes(q))
 const counts=[{label:'个人循环定义',value:cfg?.tasks?.filter(t=>!t.ai_enabled).length},{label:'AI 协作定义',value:cfg?.tasks?.filter(t=>t.ai_enabled).length},{label:'游戏策略',value:data?.games.length},{label:'可见资料',value:data?.refs?.reduce((n,g)=>n+(g.items||[]).filter(i=>i.enabled!==false).length,0)}]
 return <section className="or-control-home" aria-label="管理总览"><div className="or-control-hero"><div><small>WORKSPACE ADMINISTRATION</small><h2>共享工作区</h2><p>在独立终端调整任务、资料和系统配置。日常执行界面保持不变。</p></div><div className="or-control-sync" data-state={demo?'demo':!online||failed?'offline':'online'}><b>{demo?'演示 · 不写云端':!online?'离线':failed?'读取异常':cfg?'共享配置已读取':'等待读取'}</b><span>配置版本 {data?.workspace?.config_revision??'—'} · JST</span></div></div><div className="or-control-metrics">{counts.map(c=><div key={c.label}><small>{c.label}</small><strong>{c.value??'—'}</strong></div>)}</div><div className="or-control-search"><input type="search" aria-label="搜索管理功能" placeholder="搜索管理功能…" value={term} onChange={e=>setTerm(e.target.value)}/><button disabled={!demo&&(!online||failed||!cfg)} onClick={newTask}>＋ 循环任务</button></div><div className="or-control-modules">{list.map(m=><button className="or-control-module" key={m.page} onClick={()=>open(m.page)}><OrbitGlyph name={m.icon}/><div><small>{m.tag}</small><strong>{m.title}</strong><span>{m.description}</span></div><span aria-hidden="true">›</span></button>)}</div>{!list.length&&<p>没有匹配功能。</p>}<div className="or-control-note"><strong>数据治理</strong><p>正式保存通过现有 Supabase 接口。共享配置带版本校验；完整备份在游戏管理，恢复保留 Classic 入口。新增游戏、限时活动定义、学科重排尚未开放为普通表单。</p><a href="https://inertia77.github.io/task-ring/">Classic 备用端 ↗</a></div></section>
}
export function StudyConfig({workspace,disabled,onSave}:{workspace?:Workspace;disabled:boolean;onSave:(baseline:Workspace,patch:unknown)=>Promise<void>}){
 const [draft,setDraft]=useState<{baseline:Workspace;track:string;id:string;title:string;url:string}|null>(null)
 const [saving,setSaving]=useState(false)
 const [error,setError]=useState('')
 const stale=!!draft&&draft.baseline.config_revision!==workspace?.config_revision
 const save=async()=>{if(!draft||disabled||stale||saving)return;setSaving(true);setError('');try{await onSave(draft.baseline,{version:1,operations:[{type:'sequenceItem',track:draft.track,id:draft.id,set:{title:draft.title,url:draft.url}}]});setDraft(null)}catch(e){setError(e instanceof Error?e.message:'保存未确认，请刷新')}finally{setSaving(false)}}
 return <section className="or-control-study"><h2>双轨学习配置</h2><p className="or-muted">仅修改名称及学习链接，保持学科 ID、学习顺序和进度不变。专用 Chat 仍通过学习任务入口维护。</p>{!workspace?<p>读取正式工作区后可管理学科。</p>:['LANGUAGE','KNOWLEDGE'].map(track=><section className="or-panel" key={track}><h3>{track==='LANGUAGE'?'语言轨道':'知识轨道'}</h3>{(workspace.configuration.sequences?.[track]?.items||[]).map((item,index)=><div className="or-management-row" key={item.id}><span><strong>{index+1}. {item.title}</strong><small>{item.enabled===false?'停用':'启用'} · {item.subjectCode||item.id}</small></span><button disabled={disabled||saving} onClick={()=>{setDraft({baseline:workspace,track,id:item.id,title:item.title,url:item.url||''});setError('')}}>编辑</button></div>)}</section>)}{draft&&<div className="or-panel or-config-fields"><h3>编辑学科入口</h3><label>名称<input value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label><label>链接<input value={draft.url} onChange={e=>setDraft({...draft,url:e.target.value})}/></label>{stale&&<p role="alert">配置版本已变化，请重新选择。</p>}{error&&<p role="alert">{error}</p>}<button disabled={disabled||saving||stale||!draft.title.trim()} onClick={()=>void save()}>{saving?'保存中…':'确认保存'}</button><button disabled={saving} onClick={()=>setDraft(null)}>取消</button></div>}</section>
}
