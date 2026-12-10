import {domainLabel} from './domainLabel'
import {useState} from 'react'
import {createPortal} from 'react-dom'
import {validAiChatUrl,type OrbitData,type TaskDraft,type Domain,type TimeChange} from './orbitData'
import {safeTaskUrl} from './taskDetailsModel'
import {MasonryGrid} from './MasonryGrid'
import {TimeOrbit} from './TimeOrbit'
type Props={mode:'editor'|'resources'|'time'|'manage';data?:OrbitData;busy:boolean;taskId?:string|null;onClose?:()=>void;onSave?:(draft:TaskDraft)=>void;onEdit?:(id:string)=>void;canEditTime?:boolean;onChangeLog?:(change:TimeChange)=>Promise<void>;initialAiOnly?:boolean;createAi?:boolean;onCreateTask?:(ai?:boolean)=>void;onToggleTask?:(id:string,enabled:boolean)=>Promise<void>;canEditTasks?:boolean}
export function OrbitTools(props:Props){
  const {mode,data,busy,taskId,onClose,onSave,onEdit}=props
  const t=data?.workspace?.configuration.tasks?.find(x=>x.id===taskId)
  const [title,setTitle]=useState(t?.title||'')
  const [url,setUrl]=useState(t?.url||'')
  const [schedule,setSchedule]=useState<TaskDraft['mode']>(props.createAi?'scheduled':'daily')
  const [days,setDays]=useState([1,2,3,4,5])
  const [optional,setOptional]=useState(!!t?.optional)
  const [domain,setDomain]=useState<Domain>(props.createAi?'事务':'生活')
  const [q,setQ]=useState('')
  const [aiOnly,setAiOnly]=useState(!!props.initialAiOnly)
  const [taskStatus,setTaskStatus]=useState<'all'|'enabled'|'disabled'>('all')
  const [taskPeriod,setTaskPeriod]=useState<'all'|'daily'|'weekly'>('all')
  const [taskError,setTaskError]=useState('')
  const [taskSaving,setTaskSaving]=useState(false)
  const [prompt,setPrompt]=useState(t?.note||'')
  const [chatUrl,setChatUrl]=useState(t?.ai_chat_url||'')
  const [archiveUrl,setArchiveUrl]=useState(t?.ai_archive_url||'')
  const [copyStatus,setCopyStatus]=useState('')
  const isAi=t?.ai_enabled===true||!t&&!!props.createAi
  const validChat=!chatUrl.trim()||chatUrl.trim()===(t?.ai_chat_url||'')||validAiChatUrl(chatUrl)
  const validAi=validChat&&(!isAi||!!prompt.trim()&&(archiveUrl.trim()===(t?.ai_archive_url||'')||!archiveUrl.trim()||!!safeTaskUrl(archiveUrl)))
  if(mode==='editor')return <div className="or-modal" role="dialog" aria-modal="true" aria-label={t?'编辑任务':'新增任务'}><form className={'or-panel or-editor'+(isAi?' or-ai-editor':'')} onSubmit={e=>{e.preventDefault();if(validAi)onSave?.({title,url,mode:schedule,days,optional,domain,...(isAi?{ai:{prompt,chatUrl,archiveUrl}}:{chatUrl})})}}><div className="or-section-head"><h2>{isAi?'AI 协作配置':t?'编辑任务':'快速新增任务'}</h2><button type="button" onClick={onClose}>关闭</button></div><label>任务名称<input autoFocus value={title} maxLength={180} onChange={e=>setTitle(e.target.value)} required/></label>{!t&&<><label>周期<select value={schedule} onChange={e=>setSchedule(e.target.value as TaskDraft['mode'])}><option value="daily">每日</option><option value="scheduled">指定星期</option><option value="weekly">每周</option></select></label>{schedule==='scheduled'&&<div className="or-filters">{[1,2,3,4,5,6,0].map(d=><button key={d} type="button" aria-pressed={days.includes(d)} onClick={()=>setDays(s=>s.includes(d)?s.filter(x=>x!==d):[...s,d])}>{'日一二三四五六'[d]}</button>)}</div>}<label>领域<select value={domain} onChange={e=>setDomain(e.target.value as Domain)}><option>事务</option><option>生活</option><option value="成长">{domainLabel('成长')}</option></select></label></>}<label>链接（可选）<input type="url" value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://…"/></label><label className="or-check"><input type="checkbox" checked={optional} disabled={isAi&&!t} onChange={e=>setOptional(e.target.checked)}/>可选任务</label>{!isAi&&<label>关联 Chat（可选）<input type="url" value={chatUrl} onChange={e=>setChatUrl(e.target.value)} placeholder="https://chatgpt.com/c/…"/><small>更换或清空链接时，原 Chat 自动进入历史。</small></label>}{isAi&&<section className="or-ai-settings" aria-label="AI 协作配置"><p className="or-muted">永久任务定义 · {t?.code||'新建'} · 保存在共享 Supabase 工作区</p><label>完整执行 Prompt<textarea className="or-field" rows={12} value={prompt} onChange={e=>{setPrompt(e.target.value);setCopyStatus('')}} required/></label><div className="or-ai-editor-actions"><small>{prompt.length.toLocaleString()} 字符</small><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(prompt);setCopyStatus('已复制完整 Prompt')}catch{setCopyStatus('复制失败，请手动选择文本')}}}>复制 Prompt</button><a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">新建 Chat ↗</a></div>{copyStatus&&<small role="status">{copyStatus}</small>}<label>当前 Chat 链接<input type="url" value={chatUrl} onChange={e=>setChatUrl(e.target.value)} placeholder="https://chatgpt.com/c/…"/></label><small>在新 Chat 中发送完整 Prompt，再将该对话地址粘贴至此并保存。更换后原链接自动进入历史，不改变已有任务排程或完成状态。</small>{validAiChatUrl(chatUrl)&&<a href={chatUrl.trim()} target="_blank" rel="noopener noreferrer">打开当前填写的 Chat ↗</a>}<label>归档入口<input type="url" value={archiveUrl} onChange={e=>setArchiveUrl(e.target.value)} placeholder="https://www.notion.so/…"/></label><details className="or-ai-history"><summary>历史 Chat · {t?.ai_chat_history?.length||0} 条</summary>{!t?.ai_chat_history?.length?<p className="or-muted">首次更换链接后自动保留旧 Chat。</p>:t?.ai_chat_history?.filter(h=>validAiChatUrl(h.url)).map(h=><div className="or-ai-history-row" key={h.url}><a href={h.url} target="_blank" rel="noopener noreferrer">历史对话 ↗</a><small>{Number.isFinite(Date.parse(h.replaced_at))?new Date(h.replaced_at).toLocaleString('zh-CN',{timeZone:'Asia/Tokyo',hour12:false})+' JST':'历史记录'}</small><button type="button" onClick={()=>setChatUrl(h.url)}>设为当前</button></div>)}</details>{!validAi&&<p role="alert" className="or-error">请填写非空 Prompt 与有效的 ChatGPT 对话链接、归档链接。</p>}</section>}{t&&<p className="or-muted">保留原有任务 ID、周期及历史完成键。{isAi?'AI 配置独立保存，不启动 ChatGPT 或改变完成记录。':'仅修改标题、链接和可选属性。'}</p>}<button type="submit" disabled={busy||!validAi||!title.trim()||!t&&schedule==='scheduled'&&!days.length||!!url&&!/^https?:\/\//i.test(url)}>{busy?'保存中…':'保存任务'}</button></form></div>
  if(mode==='manage')return <><div className="or-section-head"><h2>{aiOnly?'AI 协作定义':'共享任务定义'}</h2><button disabled={!props.canEditTasks||busy} onClick={()=>props.onCreateTask?.(aiOnly)}>{aiOnly?'＋ 新增 AI 协作':'＋ 新增循环任务'}</button></div>{taskError&&<p role="alert" className="or-error">{taskError}</p>}<div className="or-filters" role="group" aria-label="任务定义筛选"><button type="button" aria-pressed={!aiOnly} onClick={()=>setAiOnly(false)}>个人循环</button><button type="button" aria-pressed={aiOnly} onClick={()=>setAiOnly(true)}>AI 协作 · {data?.workspace?.configuration.tasks?.filter(t=>t.ai_enabled===true).length||0}</button></div><input className="or-field" value={q} onChange={e=>setQ(e.target.value)} placeholder="搜索任务名称" aria-label="搜索任务定义"/><div className="or-control-task-filters"><label>状态<select value={taskStatus} onChange={e=>setTaskStatus(e.target.value as typeof taskStatus)}><option value="all">全部</option><option value="enabled">启用</option><option value="disabled">停用</option></select></label><label>周期<select value={taskPeriod} onChange={e=>setTaskPeriod(e.target.value as typeof taskPeriod)}><option value="all">全部</option><option value="daily">日常 / 指定星期</option><option value="weekly">周常</option></select></label></div>{!data?.workspace&&<p className="or-muted">登录后可查看真实配置。</p>}{data?.workspace?.configuration.tasks?.filter(t=>(aiOnly?t.ai_enabled===true:t.ai_enabled!==true)&&(taskStatus==='all'||(taskStatus==='enabled'?t.enabled!==false:t.enabled===false))&&(taskPeriod==='all'||(taskPeriod==='weekly'?t.plan_mode==='weekly':t.plan_mode!=='weekly'))&&[t.title,t.code].join(' ').toLowerCase().includes(q.toLowerCase())).map(t=><div key={t.id} className="or-panel or-management-row"><span><strong>{t.title}</strong><small>{t.ai_enabled?'AI 协作 · ':''}{t.plan_mode==='weekly'?'周常':t.plan_mode==='scheduled'?'指定星期':'日常'} · {t.enabled===false?'已停用':t.optional?'可选':'常规'}</small></span><button onClick={()=>onEdit?.(t.id)} disabled={busy||!props.canEditTasks}>{t.ai_enabled?'AI 配置':'编辑'}</button>{props.onToggleTask&&<button disabled={busy||taskSaving||!props.canEditTasks} onClick={async()=>{setTaskSaving(true);setTaskError('');try{await props.onToggleTask!(t.id,t.enabled===false)}catch(e){setTaskError(e instanceof Error?e.message:'保存未确认，请刷新')}finally{setTaskSaving(false)}}}>{t.enabled===false?'启用':'停用'}</button>}</div>)}{data?.workspace&&<button onClick={()=>{const blob=new Blob([JSON.stringify(data.workspace?.configuration,null,2)],{type:'application/json'});const href=URL.createObjectURL(blob);const a=document.createElement('a');a.href=href;a.download='taskring-config-'+data.date+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000)}}>导出当前配置 JSON</button>}<p className="or-muted">增量 JSON 修改可在配置工作台完成；完整备份恢复暂保留 Classic。</p></>
  if(mode==='resources')return <ResourceLibrary data={data}/>
  return <div className="or-time-details"><TimeOrbit data={data} busy={busy} canEdit={props.canEditTime} onChangeLog={props.onChangeLog}/></div>
}

/** Whole-row links keep the complete title and note readable without redundant open buttons. */
export function ResourceLibrary({data}:{data?:OrbitData}){
 const [query,setQuery]=useState('')
 const [detail,setDetail]=useState<{title:string;note?:string}|null>(null)
 const closeDetail=()=>setDetail(null)
 const [collapsed,setCollapsed]=useState<Record<string,boolean>>({})
 const term=query.trim().toLowerCase()
 const groups=(data?.refs||[]).filter(g=>g.enabled!==false).map(g=>({...g,items:(g.items||[]).filter(i=>i.enabled!==false&&[g.title,i.title,i.note].join(' ').toLowerCase().includes(term))})).filter(g=>g.items.length)
 const count=groups.reduce((sum,g)=>sum+g.items.length,0)
 const allExpanded=groups.length>0&&groups.every(g=>!collapsed[g.id])
 const allCollapsed=groups.length>0&&groups.every(g=>!!collapsed[g.id])
 const setAll=(close:boolean)=>setCollapsed(old=>({...old,...Object.fromEntries(groups.map(g=>[g.id,close]))}))
 return <section className="or-resource-library" aria-label="资料目录">
  <div className="or-resource-search"><input className="or-field" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜索资料、分类、备注" aria-label="搜索资料"/><div className="or-resource-controls"><span aria-live="polite">{groups.length} 类 · {count} 项</span><div className="or-resource-bulk" role="group" aria-label="资料分类批量操作"><button type="button" disabled={!!term||!groups.length||allExpanded} onClick={()=>setAll(false)}><span aria-hidden="true">⊞</span> 全部展开</button><button type="button" disabled={!!term||!groups.length||allCollapsed} onClick={()=>setAll(true)}><span aria-hidden="true">⊟</span> 全部收起</button></div></div></div>{term&&<small className="or-resource-search-hint">搜索结果自动展开；清除搜索后恢复原折叠状态。</small>}
  {!groups.length&&<p className="or-panel or-muted">{term?'没有匹配资料':data?'暂无资料':'正在读取资料'}</p>}
  <MasonryGrid className="or-resource-grid">{groups.map(g=>{
   const open=!!term||!collapsed[g.id]
   return <section className="or-panel or-resource-card" key={g.id}>
    <h2><button className="or-resource-heading" aria-expanded={open} aria-disabled={!!term} onClick={()=>{if(!term)setCollapsed(old=>({...old,[g.id]:open}))}}><span>{g.title}</span><small>{g.items.length}</small><span aria-hidden="true">{open?'▾':'▸'}</span></button></h2>
    {open&&<div className="or-resource-items">{g.items.map(i=>{
     const body=<><span className="or-resource-label"><strong>{i.title}</strong>{i.note&&<small>{i.note}</small>}</span><span className="or-resource-arrow" aria-hidden="true">{i.url&&safeTaskUrl(i.url)?'↗':'·'}</span></>
     return <div className="or-resource-tile" key={i.id}>{i.url&&safeTaskUrl(i.url)?<a className="or-resource-item" href={safeTaskUrl(i.url)!} title={[i.title,i.note].filter(Boolean).join("\n")} target="_blank" rel="noopener noreferrer">{body}</a>:<button type="button" className="or-resource-item or-resource-static" title={i.title} onClick={()=>setDetail({title:i.title,note:i.note})}>{body}</button>}</div>
    })}</div>}
   </section>
  })}</MasonryGrid>
  {detail&&createPortal(<div className="or-modal or-task-detail-modal" role="presentation" onKeyDown={e=>{if(e.key==='Escape')closeDetail()}}><section className="or-panel or-editor or-task-detail-dialog" role="dialog" aria-modal="true" aria-label={'资料详情：'+detail.title}><div className="or-section-head"><h2>{detail.title}</h2><button autoFocus type="button" onClick={closeDetail}>关闭</button></div>{detail.note?<div className="or-note-text">{detail.note}</div>:<p className="or-muted">暂无链接或备注。</p>}</section></div>,document.querySelector('.or-app')||document.body)}
 </section>
}
