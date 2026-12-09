import {useState} from 'react'
import {ResourceOrder} from './ResourceOrder'
import {applyConfigPatch,PATCH_EXAMPLE,type ConfigChange} from './configPatch'
import type {Workspace} from './orbitData'
type Props={workspace?:Workspace;busy:boolean;online:boolean;onSave:(baseline:Workspace,patch:unknown)=>Promise<void>}
const dump=(v:unknown)=>typeof v==='string'?v:JSON.stringify(v)
export function ConfigWorkbench({workspace,busy,online,onSave}:Props){
 const [raw,setRaw]=useState('')
 const [baseline,setBaseline]=useState<Workspace|null>(null)
 const [preview,setPreview]=useState<{patch:unknown;changes:ConfigChange[]}|null>(null)
 const [error,setError]=useState('')
 const [mode,setMode]=useState<'refs'|'json'|'order'>('refs')
 const [group,setGroup]=useState('')
 const [item,setItem]=useState('')
 const [title,setTitle]=useState('')
 const [url,setUrl]=useState('')
 const [note,setNote]=useState('')
 const [enabled,setEnabled]=useState(true)
 const [action,setAction]=useState<'edit'|'addItem'|'addGroup'|'moveItem'>('edit')
 const [targetGroup,setTargetGroup]=useState('')
 const [saving,setSaving]=useState(false)
 const source=baseline||workspace
 const groups=source?.configuration.refs||[]
 const selected=groups.find(g=>g.id===group)
 const load=(g:string,i:string)=>{
  const base=workspace
  if(!base)return
  setBaseline(base);setGroup(g);setItem(i);setPreview(null);setError('')
  const ref=base.configuration.refs?.find(x=>x.id===g),row=ref?.items?.find(x=>x.id===i)
  setTitle(row?.title||ref?.title||'');setUrl(row?.url||'');setNote(row?.note||'');setEnabled((row||ref)?.enabled!==false)
 }
 const changeAction=(v:typeof action)=>{setAction(v);setTargetGroup('');setPreview(null);setError('');if(v==='edit'){load(group,item)}else{setBaseline(workspace||null);setTitle('');setUrl('');setNote('');setEnabled(true);setItem('')}}
 const inspect=()=>{
  setError('');setPreview(null)
  if(!source)return
  try{
   const operation=action==='moveItem'?{type:'moveRefItem',groupId:group,id:item,targetGroupId:targetGroup}:action==='addGroup'?{type:'addRefGroup',id:'orbit-ref-'+crypto.randomUUID(),title}:action==='addItem'?{type:'addRefItem',groupId:group,id:'orbit-ref-'+crypto.randomUUID(),title,url,note}:item?{type:'refItem',groupId:group,id:item,set:{title,url,note,enabled}}:{type:'refGroup',id:group,set:{title,enabled}}
   const patch:unknown=mode==='json'?JSON.parse(raw):{version:1,operations:[operation]}
   const result=applyConfigPatch(source.configuration,patch)
   if(!result.changes.length)throw new Error('没有实际变更')
   setBaseline(source);setPreview({patch,changes:result.changes})
  }catch(e){setError(e instanceof Error?e.message:String(e))}
 }
 const reset=()=>{setBaseline(null);setPreview(null);setError('');setRaw('');setGroup('');setItem('');setTitle('');setUrl('');setNote('');setEnabled(true);setAction('edit');setTargetGroup('')}
 if(!workspace)return <p className="or-muted">登录并读取共享工作区后才能编辑配置。</p>
 const stale=!!baseline&&baseline.config_revision!==workspace.config_revision
 return <section className="or-panel or-workbench"><div className="or-section-head"><h2>统一配置工作台</h2><button onClick={reset} disabled={busy||saving}>重新读取</button></div><small>配置版本 {source?.config_revision} · 保留既有任务键、历史与游戏数据</small>
 <div className="or-filters"><button aria-pressed={mode==='refs'} onClick={()=>{reset();setMode('refs')}}>资料编辑</button><button aria-pressed={mode==='order'} onClick={()=>{reset();setMode('order')}}>资料排序</button><button aria-pressed={mode==='json'} onClick={()=>{reset();setMode('json')}}>JSON 增量修改</button></div>
 {mode==='order'?<ResourceOrder workspace={workspace} busy={busy||saving} online={online} onSave={onSave}/>:mode==='refs'?<div className="or-config-fields" onChange={()=>setPreview(null)}>
 <label>操作<select value={action} onChange={e=>changeAction(e.target.value as typeof action)}><option value="edit">编辑现有分组或资料</option><option value="addGroup">新增分组</option><option value="addItem">新增资料</option><option value="moveItem">移动资料</option></select></label>
 {action!=='addGroup'&&<label>资料分组<select value={group} onChange={e=>{if(action==='edit'||action==='moveItem'){load(e.target.value,'');setTargetGroup('')}else{setGroup(e.target.value);setBaseline(workspace);setPreview(null)}}}><option value="">选择分组</option>{groups.map(g=><option key={g.id} value={g.id}>{g.title}</option>)}</select></label>}
 {(action==='edit'||action==='moveItem')&&selected&&<label>{action==='moveItem'?'选择资料':'编辑对象'}<select value={item} onChange={e=>load(group,e.target.value)}><option value="">{action==='moveItem'?'选择资料':'分组本身'}</option>{selected.items?.map(i=><option key={i.id} value={i.id}>{i.title}</option>)}</select></label>}
 {action==='moveItem'?<label>目标分组<select value={targetGroup} onChange={e=>setTargetGroup(e.target.value)}><option value="">选择目标分组</option>{groups.filter(g=>g.id!==group&&g.enabled!==false&&!g.id.startsWith('ref-group-academy-')&&g.id!=='ref-group-learning').map(g=><option key={g.id} value={g.id}>{g.title}</option>)}</select></label>:<label>标题<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={180}/></label>}
 {(action==='addItem'||action==='edit'&&!!item)&&<><label>链接<input value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://…"/></label><label>备注<textarea value={note} onChange={e=>setNote(e.target.value)}/></label></>}
 {action==='edit'&&<label className="or-inline"><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/>启用</label>}
 </div>:<div className="or-config-fields"><p className="or-muted">仅支持增量补丁：task、refGroup、refItem、moveRefItem、reorderRefItems、reorderRefGroups、addRefGroup、addRefItem、sequenceItem、reorderSequence、addStudySubject、appendStudySlots、fitnessItem。禁止直接覆盖完整配置、执行历史、游戏分级、任务 ID 和周期；排序保留全部节点。</p><textarea aria-label="JSON 增量补丁" spellCheck={false} rows={12} value={raw} placeholder={JSON.stringify(PATCH_EXAMPLE,null,2)} onChange={e=>{if(!baseline)setBaseline(workspace);setRaw(e.target.value);setPreview(null);setError('')}}/><button onClick={()=>{setBaseline(workspace);setRaw(JSON.stringify(PATCH_EXAMPLE,null,2));setPreview(null)}}>载入示例格式</button><button onClick={()=>{const file=new Blob([JSON.stringify(workspace.configuration,null,2)],{type:'application/json'});const href=URL.createObjectURL(file);const a=document.createElement('a');a.href=href;a.download='taskring-config-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000)}}>导出配置备份（查询 ID）</button></div>}
 {stale&&<p role="alert" className="or-error">其他终端已修改配置。请重新读取，再检查变更。</p>}
 {error&&<p role="alert" className="or-error">{error}</p>}
 {mode!=='order'&&<button disabled={busy||saving||stale||!online||(mode==='json'?!raw.trim():action==='moveItem'?!group||!item||!targetGroup:!title.trim()||action!=='addGroup'&&!group)} onClick={inspect}>预览变更</button>}
 {preview&&<div className="or-patch-preview"><h3>待提交 · {preview.changes.length} 处变更</h3>{preview.changes.map((x,i)=><div key={i} className="or-patch-row"><strong>{x.path}</strong><del>{dump(x.before)}</del><ins>{dump(x.after)}</ins></div>)}<button disabled={busy||saving||stale||!online} onClick={async()=>{if(!baseline)return;setSaving(true);setError('');try{await onSave(baseline,preview.patch);reset()}catch(e){setError(e instanceof Error?e.message:'保存未确认，请刷新核对')}finally{setSaving(false)}}}>{saving?'保存中…':'确认提交这些变更'}</button></div>}
 <p className="or-muted">不删除历史、不重新生成任务 ID；游戏配置与共享备份可在管理终端中打开；完整备份恢复仍使用 Classic。</p></section>
}
