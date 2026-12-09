import {useState} from 'react'
import {ControlDialog} from './ControlDialog'
import {applyConfigPatch} from './configPatch'
import type {Workspace} from './orbitData'
const ordinary=(id:string)=>!id.startsWith('ref-group-academy-')&&id!=='ref-group-learning'
type Entry={id:string;title:string;enabled?:boolean}
export function ResourceOrder({workspace,busy,online,onSave}:{workspace:Workspace;busy:boolean;online:boolean;onSave:(baseline:Workspace,patch:unknown)=>Promise<void>}){
 const groups=(workspace.configuration.refs||[]).filter(g=>ordinary(g.id))
 const [group,setGroup]=useState('')
 const [draft,setDraft]=useState<{baseline:Workspace;group:string;rows:Entry[]}|null>(null)
 const [saving,setSaving]=useState(false),[error,setError]=useState('')
 const current=group?groups.find(g=>g.id===group)?.items||[]:groups
 const stale=!!draft&&draft.baseline.config_revision!==workspace.config_revision
 const patch=draft?{version:1,operations:[draft.group?{type:'reorderRefItems',groupId:draft.group,ids:draft.rows.map(r=>r.id)}:{type:'reorderRefGroups',ids:draft.rows.map(r=>r.id)}]}:null
 const changed=!!draft&&JSON.stringify(draft.rows.map(r=>r.id))!==JSON.stringify((draft.group?draft.baseline.configuration.refs?.find(g=>g.id===draft.group)?.items||[]:(draft.baseline.configuration.refs||[]).filter(g=>ordinary(g.id))).map(r=>r.id))
 const move=(index:number,delta:number)=>setDraft(old=>{if(!old||index+delta<0||index+delta>=old.rows.length)return old;const rows=[...old.rows];[rows[index],rows[index+delta]]=[rows[index+delta],rows[index]];return {...old,rows}})
 const save=async()=>{if(!draft||!patch||!changed||stale||saving||busy||!online)return;setSaving(true);setError('');try{applyConfigPatch(draft.baseline.configuration,patch);await onSave(draft.baseline,patch);setDraft(null)}catch(e){setError(e instanceof Error?e.message:'保存未确认，请刷新核对')}finally{setSaving(false)}}
 return <section className="or-config-fields" aria-label="资料排序"><label>排序对象<select value={group} onChange={e=>setGroup(e.target.value)}><option value="">全部普通分组</option>{groups.map(g=><option key={g.id} value={g.id}>{g.title}</option>)}</select></label><small>{current.length} 项 · 包含停用资料，保留学习专用分组的位置。</small><div className="or-study-reorder">{current.map((r,i)=><div className="or-management-row" key={r.id}><span><strong>{i+1}. {r.title}</strong><small>{r.enabled===false?'停用':'启用'}</small></span></div>)}</div><button disabled={!online||busy||current.length<2} onClick={()=>{setError('');setDraft({baseline:workspace,group,rows:current.map(r=>({id:r.id,title:r.title,enabled:r.enabled}))})}}>调整排列顺序</button>{draft&&<ControlDialog title={draft.group?'调整资料顺序':'调整分组顺序'} busy={saving} onClose={()=>setDraft(null)}><p className="or-muted">只调整排列顺序，保留全部资料、ID、启停状态及链接。确认后保存到共享工作区。</p><div className="or-study-reorder">{draft.rows.map((r,i)=><div className="or-management-row" key={r.id}><span><strong>{i+1}. {r.title}</strong></span><button aria-label={'上移位置 '+(i+1)} disabled={saving||i===0} onClick={()=>move(i,-1)}>↑</button><button aria-label={'下移位置 '+(i+1)} disabled={saving||i===draft.rows.length-1} onClick={()=>move(i,1)}>↓</button></div>)}</div>{stale&&<p role="alert">配置已变化，请重新打开。</p>}{error&&<p role="alert">{error}</p>}<div className="or-control-dialog-actions"><button disabled={saving} onClick={()=>setDraft(null)}>取消</button><button disabled={saving||busy||!online||stale||!changed} onClick={()=>void save()}>确认排序</button></div></ControlDialog>}</section>
}
