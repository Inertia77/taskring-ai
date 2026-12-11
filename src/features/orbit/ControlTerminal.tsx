import {useState} from 'react'
import {ControlDialog} from './ControlDialog'
import {StudyAuthoring} from './StudyAuthoring'
import {applyConfigPatch} from './configPatch'
import {ChatLinkControl} from './ChatLinkControl'
import {OrbitGlyph,type OrbitGlyphName} from './OrbitGlyph'
import type {OrbitPage} from './orbitNavigation'
import type {OrbitData,Workspace} from './orbitData'

type Module={page:OrbitPage;icon:OrbitGlyphName;title:string;description:string;tag:string}
const groups:{label:string;modules:Module[]}[]=[
 {label:'任务与内容',modules:[
  {page:'manage',icon:'task',title:'个人任务',description:'循环任务 · 新增、编辑、启停',tag:'TASKS'},
  {page:'aiConfig',icon:'config',title:'AI 协作',description:'Prompt · Chat · 归档入口',tag:'AI'},
  {page:'gameConfig',icon:'games',title:'游戏管理',description:'游戏分级 · 常规与限时日期',tag:'GAMES'},
  {page:'studyConfig',icon:'study',title:'双轨学习',description:'学科、学习权重与入口',tag:'ACADEMY'},
  {page:'developmentConfig',icon:'economy',title:'发展轨道',description:'运动与事业 · 周期、时长、配额、启停',tag:'DEVELOPMENT'},
  {page:'config',icon:'library',title:'资料与配置',description:'分组、资料、移动、JSON 补丁',tag:'LIBRARY'},
  {page:'projects',icon:'project',title:'项目与单次任务',description:'前往计划中心 · 项目、单次任务管理',tag:'PROJECTS'}]},
 {label:'执行与系统',modules:[
  {page:'todayPlan',icon:'plan',title:'手动每日计划',description:'前往计划中心 · 今日安排与执行',tag:'PLAN'},
  {page:'time',icon:'time',title:'时间账本',description:'补记、修正、删除记录',tag:'TIME'},
  {page:'history',icon:'history',title:'执行历史',description:'历史记录 · 可恢复操作',tag:'HISTORY'},
  {page:'governance',icon:'config',title:'数据治理',description:'配置版本 · 历史对比 · 备份',tag:'DATA'},
  {page:'settings',icon:'settings',title:'系统设置',description:'账户、同步、应用更新',tag:'SYSTEM'}]}
]
const modules=groups.flatMap(g=>g.modules)
export const isControlPage=(page:OrbitPage)=>page==='control'||modules.some(m=>m.page===page)||page==='newTask'||page==='newProject'
export function ControlNav({page,open,exit}:{page:OrbitPage;open:(page:OrbitPage)=>void;exit:()=>void}){
 return <aside className="or-control-side" aria-label="管理终端导航"><div className="or-control-brand"><OrbitGlyph name="config"/><div><small>CONTROL // 02</small><strong>管理终端</strong></div></div><label className="or-control-mobile-select">管理模块<select aria-label="选择管理模块" value={page==='newTask'||page==='newProject'?'projects':page} onChange={e=>open(e.target.value as OrbitPage)}><option value="control">管理总览</option>{groups.map(g=><optgroup key={g.label} label={g.label}>{g.modules.map(m=><option key={m.page} value={m.page}>{m.title}</option>)}</optgroup>)}</select></label><button className="or-control-nav-item" aria-current={page==='control'?'page':undefined} onClick={()=>open('control')}><OrbitGlyph name="domains"/><span>管理总览</span></button>{groups.map(g=><div className="or-control-nav-group" key={g.label}><small>{g.label}</small>{g.modules.map(m=><button key={m.page} className="or-control-nav-item" aria-current={m.page===page||m.page==='projects'&&['newTask','newProject'].includes(page)?'page':undefined} onClick={()=>open(m.page)}><OrbitGlyph name={m.icon}/><span>{m.title}</span></button>)}</div>)}<button className="or-control-exit" onClick={exit}><OrbitGlyph name="orbit"/> 返回 ORBIT</button></aside>
}
export function ControlHome({data,demo,online,failed,open,newTask}:{data?:OrbitData;demo:boolean;online:boolean;failed:boolean;open:(page:OrbitPage)=>void;newTask:()=>void}){
 const [term,setTerm]=useState('')
 const cfg=data?.workspace?.configuration
 const q=term.trim().toLowerCase()
 const list=modules.filter(m=>[m.title,m.description,m.tag].join(' ').toLowerCase().includes(q))
 const counts=[{label:'个人循环定义',value:cfg?.tasks?.filter(t=>!t.ai_enabled).length},{label:'AI 协作定义',value:cfg?.tasks?.filter(t=>t.ai_enabled).length},{label:'游戏策略',value:data?.games.length},{label:'可见资料',value:data?.refs?.reduce((n,g)=>n+(g.items||[]).filter(i=>i.enabled!==false).length,0)}]
 return <section className="or-control-home" aria-label="管理总览"><div className="or-control-hero"><div><small>WORKSPACE ADMINISTRATION</small><h2>共享工作区</h2><p>在独立终端调整任务、资料和系统配置。日常执行界面保持不变。</p></div><div className="or-control-sync" data-state={demo?'demo':!online||failed?'offline':'online'}><b>{demo?'演示 · 不写云端':!online?'离线':failed?'读取异常':cfg?'共享配置已读取':'等待读取'}</b><span>配置版本 {data?.workspace?.config_revision??'—'} · JST</span></div></div><div className="or-control-metrics">{counts.map(c=><div key={c.label}><small>{c.label}</small><strong>{c.value??'—'}</strong></div>)}</div><div className="or-control-search"><input type="search" aria-label="搜索管理功能" placeholder="搜索管理功能…" value={term} onChange={e=>setTerm(e.target.value)}/><button disabled={!demo&&(!online||failed||!cfg)} onClick={newTask}>＋ 循环任务</button></div><div className="or-control-catalog">{groups.map(g=>({label:g.label,modules:g.modules.filter(m=>list.includes(m))})).filter(g=>g.modules.length>0).map(g=><section className="or-control-catalog-group" key={g.label} aria-label={g.label}><h3>{g.label}<small>{g.modules.length} 项</small></h3><div className="or-control-modules">{g.modules.map(m=><button className="or-control-module" key={m.page} onClick={()=>open(m.page)}><OrbitGlyph name={m.icon}/><div><small>{m.tag}</small><strong>{m.title}</strong><span>{m.description}</span></div><span aria-hidden="true">›</span></button>)}</div></section>)}</div>{!list.length&&<p>没有匹配功能。</p>}<div className="or-control-note"><strong>数据治理</strong><p>正式保存通过现有 Supabase 接口。共享配置带版本校验；备份及历史版本集中在数据治理，恢复保留 Classic 入口。新增游戏仅维护 TaskRing；新增限时活动仅维护 TaskRing，新增学科仅登记外部链接。</p><a href="https://inertia77.github.io/task-ring/">Classic 备用端 ↗</a></div></section>
}
type StudyTrack='LANGUAGE'|'KNOWLEDGE'
type StudyItem=NonNullable<Workspace['configuration']['sequences']>[string]['items'][number]
const demoStudy:Workspace={config_revision:0,configuration:{refs:[{id:'ref-group-academy-demo',title:'演示学科组',items:[]}],sequences:{LANGUAGE:{items:[{id:'demo-fr',subjectCode:'FR',title:'法语',url:'https://example.com/fr'}]},KNOWLEDGE:{items:Array.from({length:60},(_,i)=>({id:'demo-slot-'+i,subjectCode:i%2?'PHY':'AST',title:i%2?'物理学':'天文学',url:i%2?'https://example.com/phy':'https://example.com/ast'}))}}}}
export function StudyConfig({workspace,disabled,demo=false,onSave}:{workspace?:Workspace;disabled:boolean;demo?:boolean;onSave:(baseline:Workspace,patch:unknown)=>Promise<void>}){
 const [example,setExample]=useState(demoStudy)
 const current=demo?example:workspace
 const [track,setTrack]=useState<StudyTrack>('LANGUAGE')
 const [view,setView]=useState<'subjects'|'sequence'>('subjects')
 const [search,setSearch]=useState('')
 const [draft,setDraft]=useState<{baseline:Workspace;track:StudyTrack;items:StudyItem[];title:string;url:string}|null>(null)
 const [order,setOrder]=useState<{baseline:Workspace;track:StudyTrack;ids:string[]}|null>(null)
 const [saving,setSaving]=useState(false)
 const [error,setError]=useState('')
 const items=current?.configuration.sequences?.[track]?.items||[]
 const groups=new Map<string,{item:StudyItem;position:number}[]>()
 items.forEach((item,i)=>{const key=view==='subjects'?(item.subjectCode||item.id):item.id;groups.set(key,[...(groups.get(key)||[]),{item,position:i+1}])})
 const rows=[...groups.entries()].filter(([key,entries])=>[key,...entries.flatMap(e=>[e.item.title,e.item.url,String(e.position)])].join(' ').toLowerCase().includes(search.trim().toLowerCase()))
 const unique=new Set(items.map(i=>i.subjectCode||i.id)).size
 const stale=!!draft&&draft.baseline.config_revision!==current?.config_revision
 const blocked=disabled&&!demo
 const orderStale=!!order&&order.baseline.config_revision!==current?.config_revision
 const shift=(index:number,delta:number)=>setOrder(old=>{if(!old||index+delta<0||index+delta>=old.ids.length)return old;const ids=[...old.ids];[ids[index],ids[index+delta]]=[ids[index+delta],ids[index]];return {...old,ids}})
 const saveOrder=async()=>{if(!order||orderStale||blocked||saving)return;setSaving(true);setError('');try{const patch={version:1,operations:[{type:'reorderSequence',track:order.track,ids:order.ids}]};if(demo){const {configuration}=applyConfigPatch(example.configuration,patch);setExample({configuration,config_revision:example.config_revision+1})}else await onSave(order.baseline,patch);setOrder(null)}catch(e){setError(e instanceof Error?e.message:'保存未确认')}finally{setSaving(false)}}
 const open=(selected:StudyItem[])=>{if(!current||blocked)return;setError('');setDraft({baseline:current,track,items:selected,title:selected[0].title,url:selected[0].url||''})}
 const save=async()=>{if(!draft||blocked||stale||saving)return;setSaving(true);setError('');try{
  const first=draft.items[0],set:Record<string,string>={}
  if(draft.title.trim()!==first.title)set.title=draft.title
  if(draft.url.trim()!==(first.url||''))set.url=draft.url
  if(!Object.keys(set).length){setDraft(null);return}
  const patch={version:1,operations:draft.items.map(i=>({type:'sequenceItem',track:draft.track,id:i.id,set}))}
  if(demo){const {configuration}=applyConfigPatch(example.configuration,patch);setExample({configuration,config_revision:example.config_revision+1})}
  else await onSave(draft.baseline,patch)
  setDraft(null)
 }catch(e){setError(e instanceof Error?e.message:'保存未确认，请刷新')}finally{setSaving(false)}}
 return <section className="or-control-study" aria-label="双轨学习配置"><div className="or-control-section-title"><div><small>ACADEMY / CURRICULUM</small><h2>双轨学习配置</h2></div><span>{demo?'演示 · 不写云端':blocked?'只读 · 请联网刷新':'保留原循环进度'}</span></div><div className="or-study-toolbar"><div className="or-filters" role="group" aria-label="学习轨道">{(['LANGUAGE','KNOWLEDGE'] as const).map(t=><button key={t} aria-pressed={track===t} onClick={()=>{setTrack(t);setSearch('')}}>{t==='LANGUAGE'?'语言轨道':'知识轨道'}</button>)}</div><div className="or-filters" role="group" aria-label="学科视图"><button aria-pressed={view==='subjects'} onClick={()=>{setView('subjects');setSearch('')}}>学科目录</button><button aria-pressed={view==='sequence'} onClick={()=>{setView('sequence');setSearch('')}}>循环顺序</button></div></div><div className="or-study-search"><input className="or-field" type="search" aria-label="搜索学科" placeholder="搜索学科、代码、位置…" value={search} onChange={e=>setSearch(e.target.value)}/><small>{unique} 个学科 · {items.filter(i=>i.enabled!==false).length}/{items.length} 个启用位置</small>{view==='sequence'&&<button disabled={blocked||saving||!current||items.length<2} onClick={()=>{if(current){setError('');setOrder({baseline:current,track,ids:items.map(i=>i.id)})}}}>调整顺序</button>}</div>
 {current&&<StudyAuthoring workspace={current} track={track} disabled={blocked||saving} onSave={async(baseline,patch)=>{if(demo){const {configuration}=applyConfigPatch(example.configuration,patch);setExample({configuration,config_revision:example.config_revision+1})}else await onSave(baseline,patch)}}/>}
 {!current?<p>读取正式工作区后可管理学科。</p>:<><div className={'or-study-grid'+(view==='sequence'?' or-study-sequence':'')}>{rows.map(([key,entries])=>{const {item,position}=entries[0],mixed=entries.some(e=>e.item.title!==item.title||(e.item.url||'')!==(item.url||''));return <article className="or-study-card" key={key}><div className="or-study-card-copy"><small>{view==='sequence'?String(position).padStart(2,'0')+' · ':''}{item.subjectCode||'学科'}</small><strong>{item.title}</strong><span>{view==='subjects'?entries.filter(e=>e.item.enabled!==false).length+'/'+entries.length+' 次 / 循环':item.enabled===false?'停用':'启用'}{mixed?' · 属性有差异':''}</span></div><div className="or-study-card-actions">{!demo&&<ChatLinkControl action={{id:item.id,title:item.title,domain:'成长',period:'sequence',required:true,optional:false,done:false,sequence:{itemId:item.id,date:''}}} workspace={current} disabled={blocked||saving} onSave={onSave}/>}<button disabled={blocked||saving} aria-label={'编辑 '+item.title+(view==='sequence'?' · '+position:'')} onClick={()=>open(entries.map(e=>e.item))}>编辑</button></div></article>})}</div>{!rows.length&&<p className="or-muted">没有匹配学科。</p>}</>}
 <p className="or-muted">{view==='subjects'?'按学科代码汇总，编辑会应用到该学科的全部循环位置；未修改的字段保持原样。':'按原始循环顺序展示，可单独编辑某个位置。'}普通编辑不调整学科 ID、顺序或完成记录。</p>
 {order&&<ControlDialog title="调整学习循环顺序" busy={saving} onClose={()=>setOrder(null)}><p className="or-muted">保留所有循环位置及历史 ID。重新排序可能改变下次学习内容；不会清除已有完成记录。确认后才写入。</p><div className="or-study-reorder">{order.ids.map((id,i)=><div className="or-management-row" key={id}><span><strong>{i+1}. {order.baseline.configuration.sequences?.[order.track]?.items.find(x=>x.id===id)?.title}</strong></span><button disabled={saving||i===0} aria-label={'上移位置 '+(i+1)} onClick={()=>shift(i,-1)}>↑</button><button disabled={saving||i===order.ids.length-1} aria-label={'下移位置 '+(i+1)} onClick={()=>shift(i,1)}>↓</button></div>)}</div>{orderStale&&<p role="alert">配置已变化，请关闭重试。</p>}{error&&<p role="alert">{error}</p>}<div className="or-control-dialog-actions"><button disabled={saving} onClick={()=>setOrder(null)}>取消</button><button disabled={saving||blocked||orderStale||JSON.stringify(order.ids)===JSON.stringify(order.baseline.configuration.sequences?.[order.track]?.items.map(i=>i.id))} onClick={()=>void saveOrder()}>确认调整</button></div></ControlDialog>}
 {draft&&<ControlDialog title={'编辑学科 · '+draft.items[0].title} busy={saving} onClose={()=>setDraft(null)}><form className="or-config-fields" onSubmit={e=>{e.preventDefault();void save()}}><p className="or-muted">{draft.track==='LANGUAGE'?'语言':'知识'}轨道 · 修改 {draft.items.length} 个循环位置 · 不改变学习顺序</p><label>名称<input autoFocus required maxLength={180} disabled={saving} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label><label>学习链接<input type="url" maxLength={2000} disabled={saving} value={draft.url} onChange={e=>setDraft({...draft,url:e.target.value})}/></label>{stale&&<p role="alert">配置版本已变化，请关闭后重新选择。</p>}{error&&<p role="alert">{error}</p>}<div className="or-control-dialog-actions"><button type="button" disabled={saving} onClick={()=>setDraft(null)}>取消</button><button type="submit" disabled={blocked||saving||stale||!draft.title.trim()}>{saving?'保存中…':'确认保存'}</button></div></form></ControlDialog>}</section>
}
