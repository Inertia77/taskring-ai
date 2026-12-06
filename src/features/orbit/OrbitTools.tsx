import {useLayoutEffect,useRef,useState} from 'react'
import {type OrbitData,type TaskDraft,type Domain,type TimeChange} from './orbitData'
import {TimeOrbit} from './TimeOrbit'
type Props={mode:'editor'|'resources'|'time'|'manage';data?:OrbitData;busy:boolean;taskId?:string|null;onClose?:()=>void;onSave?:(draft:TaskDraft)=>void;onEdit?:(id:string)=>void;canEditTime?:boolean;onChangeLog?:(change:TimeChange)=>Promise<void>}
export function OrbitTools(props:Props){
  const {mode,data,busy,taskId,onClose,onSave,onEdit}=props
  const t=data?.workspace?.configuration.tasks?.find(x=>x.id===taskId)
  const [title,setTitle]=useState(t?.title||'')
  const [url,setUrl]=useState(t?.url||'')
  const [schedule,setSchedule]=useState<TaskDraft['mode']>('daily')
  const [days,setDays]=useState([1,2,3,4,5])
  const [optional,setOptional]=useState(!!t?.optional)
  const [domain,setDomain]=useState<Domain>('生活')
  const [q,setQ]=useState('')
  if(mode==='editor')return <div className="or-modal" role="dialog" aria-modal="true" aria-label={t?'编辑任务':'新增任务'}><form className="or-panel or-editor" onSubmit={e=>{e.preventDefault();onSave?.({title,url,mode:schedule,days,optional,domain})}}><div className="or-section-head"><h2>{t?'编辑任务':'快速新增任务'}</h2><button type="button" onClick={onClose}>关闭</button></div><label>任务名称<input autoFocus value={title} maxLength={180} onChange={e=>setTitle(e.target.value)} required/></label>{!t&&<><label>周期<select value={schedule} onChange={e=>setSchedule(e.target.value as TaskDraft['mode'])}><option value="daily">每日</option><option value="scheduled">指定星期</option><option value="weekly">每周</option></select></label>{schedule==='scheduled'&&<div className="or-filters">{[1,2,3,4,5,6,0].map(d=><button key={d} type="button" aria-pressed={days.includes(d)} onClick={()=>setDays(s=>s.includes(d)?s.filter(x=>x!==d):[...s,d])}>{'日一二三四五六'[d]}</button>)}</div>}<label>领域<select value={domain} onChange={e=>setDomain(e.target.value as Domain)}><option>生活</option><option>成长</option></select></label></>}<label>链接（可选）<input type="url" value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://…"/></label><label className="or-check"><input type="checkbox" checked={optional} onChange={e=>setOptional(e.target.checked)}/>可选任务</label>{t&&<p className="or-muted">保留原有任务 ID、周期及历史完成键。仅修改标题、链接和可选属性。</p>}<button type="submit" disabled={busy||!title.trim()||!t&&schedule==='scheduled'&&!days.length||!!url&&!/^https?:\/\//i.test(url)}>{busy?'保存中…':'保存任务'}</button></form></div>
  if(mode==='manage')return <><h2>共享任务定义</h2><input className="or-field" value={q} onChange={e=>setQ(e.target.value)} placeholder="搜索任务名称" aria-label="搜索任务定义"/>{!data?.workspace&&<p className="or-muted">登录后可查看真实配置。</p>}{data?.workspace?.configuration.tasks?.filter(t=>t.title.toLowerCase().includes(q.toLowerCase())).map(t=><div key={t.id} className="or-panel or-management-row"><span><strong>{t.title}</strong><small>{t.plan_mode} · {t.enabled===false?'已停用':t.optional?'可选':'常规'}</small></span><button onClick={()=>onEdit?.(t.id)} disabled={busy}>编辑</button></div>)}{data?.workspace&&<button onClick={()=>{const blob=new Blob([JSON.stringify(data.workspace?.configuration,null,2)],{type:'application/json'});const href=URL.createObjectURL(blob);const a=document.createElement('a');a.href=href;a.download='taskring-config-'+data.date+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000)}}>导出当前配置 JSON</button>}<p className="or-muted">增量 JSON 修改可在配置工作台完成；完整备份恢复暂保留 Classic。</p></>
  if(mode==='resources')return <ResourceLibrary data={data}/>
  return <div className="or-time-details"><TimeOrbit data={data} busy={busy} canEdit={props.canEditTime} onChangeLog={props.onChangeLog}/></div>
}

/** Whole-row links keep the complete title and note readable without redundant open buttons. */
export function ResourceLibrary({data}:{data?:OrbitData}){
 const [query,setQuery]=useState('')
 const [collapsed,setCollapsed]=useState<Record<string,boolean>>({})
 const gridRef=useRef<HTMLDivElement>(null)
 // Measure each card independently; dense row spans allow later cards to fill earlier gaps.
 useLayoutEffect(()=>{
  const grid=gridRef.current
  if(!grid||typeof ResizeObserver==='undefined')return
  grid.dataset.masonry='true'
  let frame=0
  const layout=()=>{
   const columns=window.getComputedStyle(grid).gridTemplateColumns.split(' ').length
   // Read all natural heights before writing spans, to avoid repeated layout.
   const cards=Array.from(grid.children) as HTMLElement[]
   const values=cards.map(card=>columns>1?'span '+Math.ceil((card.getBoundingClientRect().height+8)/4):'')
   cards.forEach((card,i)=>{if(card.style.gridRowEnd!==values[i])card.style.gridRowEnd=values[i]})
  }
  const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(layout)}
  const observer=new ResizeObserver(schedule)
  observer.observe(grid)
  for(const card of Array.from(grid.children))observer.observe(card)
  // Recompute synchronously on expand/collapse and filtering, before painting.
  layout()
  return()=>{observer.disconnect();cancelAnimationFrame(frame);delete grid.dataset.masonry}
 },[data,collapsed,query])
 const term=query.trim().toLowerCase()
 const groups=(data?.refs||[]).filter(g=>g.enabled!==false).map(g=>({...g,items:(g.items||[]).filter(i=>i.enabled!==false&&[g.title,i.title,i.note].join(' ').toLowerCase().includes(term))})).filter(g=>g.items.length)
 const count=groups.reduce((sum,g)=>sum+g.items.length,0)
 const allExpanded=groups.length>0&&groups.every(g=>!collapsed[g.id])
 const allCollapsed=groups.length>0&&groups.every(g=>!!collapsed[g.id])
 const setAll=(close:boolean)=>setCollapsed(old=>({...old,...Object.fromEntries(groups.map(g=>[g.id,close]))}))
 return <section className="or-resource-library" aria-label="资料目录">
  <div className="or-resource-search"><input className="or-field" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜索资料、分类、备注" aria-label="搜索资料"/><div className="or-resource-controls"><span aria-live="polite">{groups.length} 类 · {count} 项</span><div className="or-resource-bulk" role="group" aria-label="资料分类批量操作"><button type="button" disabled={!!term||!groups.length||allExpanded} onClick={()=>setAll(false)}><span aria-hidden="true">⊞</span> 全部展开</button><button type="button" disabled={!!term||!groups.length||allCollapsed} onClick={()=>setAll(true)}><span aria-hidden="true">⊟</span> 全部收起</button></div></div></div>{term&&<small className="or-resource-search-hint">搜索结果自动展开；清除搜索后恢复原折叠状态。</small>}
  {!groups.length&&<p className="or-panel or-muted">{term?'没有匹配资料':data?'暂无资料':'正在读取资料'}</p>}
  <div className="or-resource-grid" ref={gridRef}>{groups.map(g=>{
   const open=!!term||!collapsed[g.id]
   return <section className="or-panel or-resource-card" key={g.id}>
    <h2><button className="or-resource-heading" aria-expanded={open} aria-disabled={!!term} onClick={()=>{if(!term)setCollapsed(old=>({...old,[g.id]:open}))}}><span>{g.title}</span><small>{g.items.length}</small><span aria-hidden="true">{open?'▾':'▸'}</span></button></h2>
    {open&&<div className="or-resource-items">{g.items.map(i=>{
     const body=<><span className="or-resource-label"><strong>{i.title}</strong>{i.note&&<small>{i.note}</small>}</span><span className="or-resource-arrow" aria-hidden="true">{i.url&&/^https?:\/\//i.test(i.url)?'↗':'·'}</span></>
     return i.url&&/^https?:\/\//i.test(i.url)?<a className="or-resource-item" key={i.id} href={i.url} target="_blank" rel="noopener noreferrer">{body}</a>:<div className="or-resource-item or-resource-static" key={i.id}>{body}</div>
    })}</div>}
   </section>
  })}</div>
 </section>
}
