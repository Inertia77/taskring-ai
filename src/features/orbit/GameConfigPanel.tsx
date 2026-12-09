import {useState} from 'react'
import {ControlDialog} from './ControlDialog'
import {useMutation,useQuery,useQueryClient} from '@tanstack/react-query'
import {loadGameConfig,saveGameTier,saveGameRoutine,exportClassicWorkspace} from './orbitData'
import {tierLabels,tierFullLabel,tierDescriptions,seatError,routineRequired,routinePhaseKey,type PhaseSettings,type GamePolicy,type GameRoutine,type RoutineEdit} from './gameConfigModel'
const routineId=(r:GameRoutine)=>JSON.stringify([r.game_key,r.board,r.task_key])
function downloadBackup(data:Awaited<ReturnType<typeof exportClassicWorkspace>>){
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='taskring-classic-workspace-'+data.business_date+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
export function GameConfigPanel({uid,online,demo,busy,phaseSettings}:{uid:string;online:boolean;demo:boolean;busy:boolean;phaseSettings?:PhaseSettings}){
 const qc=useQueryClient()
 const key=['orbit-game-config',uid]
 const query=useQuery({queryKey:key,queryFn:()=>loadGameConfig(uid),enabled:!demo&&online,retry:false})
 const [game,setGame]=useState('')
 const [board,setBoard]=useState<'daily'|'weekly'>('daily')
 const [policy,setPolicy]=useState<{baseline:GamePolicy;tier:number}|null>(null)
 const [editor,setEditor]=useState<{baseline:GameRoutine;revision:number;draft:RoutineEdit}|null>(null)
 const [notice,setNotice]=useState('')
 const changed=async(result:Awaited<ReturnType<typeof loadGameConfig>>)=>{qc.setQueryData(key,result);await qc.invalidateQueries({queryKey:['orbit-preview',uid]});setEditor(null);setPolicy(null);setNotice('已保存，云端回读确认')}
 const saveTier=useMutation({mutationFn:(p:{baseline:GamePolicy;tier:number})=>saveGameTier(uid,p.baseline,p.tier),onSuccess:changed,onError:e=>{setNotice(e instanceof Error?e.message:'分级保存未确认');void query.refetch()}})
 const saveRoutine=useMutation({mutationFn:(p:NonNullable<typeof editor>)=>saveGameRoutine(uid,p.revision,p.baseline,p.draft),onSuccess:changed,onError:e=>{setNotice(e instanceof Error?e.message:'常规任务保存未确认');void query.refetch()}})
 const backup=useMutation({mutationFn:()=>exportClassicWorkspace(uid),onSuccess:data=>{downloadBackup(data);setNotice('共享工作区备份已生成')},onError:e=>setNotice(e instanceof Error?e.message:'备份读取未确认')})
 const disabled=busy||!online||demo||saveTier.isPending||saveRoutine.isPending||backup.isPending
 const current=query.data,activeGame=game||current?.policies[0]?.game_key||''
 const currentPolicy=current?.policies.find(p=>p.game_key===activeGame)
 const rows=current?.routines.rows.filter(r=>r.game_key===activeGame&&r.board===board)||[]
 const patch=(v:Partial<RoutineEdit>)=>setEditor(old=>old?{...old,draft:{...old.draft,...v}}:null)
 return <div className="or-config-stack">
  <section className="or-panel or-workbench"><div className="or-section-head"><h2>游戏配置</h2><button disabled={disabled||query.isFetching} onClick={()=>{setPolicy(null);setEditor(null);void query.refetch()}}>刷新</button></div>
  {demo?<p className="or-muted">演示模式不读写真实配置。</p>:query.isError?<p role="alert" className="or-error">游戏配置未读取成功。</p>:!current?<p className="or-muted">读取游戏配置…</p>:<>
   <label className="or-config-field">游戏<select value={activeGame} disabled={disabled} onChange={e=>{setGame(e.target.value);setPolicy(null);setEditor(null)}}>{current.policies.map(p=><option key={p.game_key} value={p.game_key}>{p.game_name} · {tierLabels[p.play_tier]}</option>)}</select></label>
   {currentPolicy&&<div className="or-management-row"><span><strong>{currentPolicy.game_name}</strong><small>{tierFullLabel(currentPolicy.play_tier)} · {tierDescriptions[currentPolicy.play_tier]}</small></span><button disabled={disabled} onClick={()=>{setNotice('');setPolicy({baseline:currentPolicy,tier:currentPolicy.play_tier})}}>调整等级</button></div>}
   {policy&&<ControlDialog title="调整游戏等级" busy={saveTier.isPending} onClose={()=>setPolicy(null)}><div className="or-config-fields"><label>新等级<select value={policy.tier} disabled={disabled} onChange={e=>setPolicy({...policy,tier:Number(e.target.value)})}>{Object.keys(tierLabels).map(k=><option key={k} value={k} disabled={Number(k)!==policy.baseline.play_tier&&!!seatError(current.policies,policy.baseline.game_key,Number(k))}>{tierLabels[Number(k)]}{Number(k)!==policy.baseline.play_tier&&seatError(current.policies,policy.baseline.game_key,Number(k))?' · 不可用':''}</option>)}</select></label><p className="or-muted">{tierLabels[policy.baseline.play_tier]} → {tierLabels[policy.tier]}。{tierDescriptions[policy.tier]}。会影响共享游戏策略，不删除任务历史。</p><button disabled={disabled||policy.tier===policy.baseline.play_tier||!!seatError(current.policies,policy.baseline.game_key,policy.tier)} onClick={()=>saveTier.mutate(policy)}>确认修改等级</button><button disabled={disabled} onClick={()=>setPolicy(null)}>取消</button>{notice&&<p role="status">{notice}</p>}</div></ControlDialog>}
   <div className="or-filters">{(['daily','weekly'] as const).map(b=><button key={b} aria-pressed={board===b} disabled={disabled} onClick={()=>{setBoard(b);setEditor(null)}}>{b==='daily'?'日常':'周常'}</button>)}</div>
   <small>常规配置版本 {current.routines.revision} · {rows.length} 项</small>
   {rows.map(r=><div className="or-management-row" key={routineId(r)}><span><strong>{r.title}</strong><small>{routineRequired(currentPolicy?.play_tier??5,r.lane,routinePhaseKey(r.game_key,r.board,r.task_key),phaseSettings)?'必要作战':r.lane==='optional'?'可选 · 自由巡游':'自由巡游'} · {r.enabled?'启用':'停用'}</small></span><button disabled={disabled} onClick={()=>{setNotice('');setEditor({baseline:r,revision:current.routines.revision,draft:{title:r.title,note:r.note||'',url:r.url||'',enabled:r.enabled,lane:r.lane}})}}>编辑</button></div>)}
   {!rows.length&&<p className="or-muted">暂无常规任务</p>}
  </>}
  {editor&&<ControlDialog title={'编辑常规任务 · '+editor.baseline.title} busy={saveRoutine.isPending} onClose={()=>setEditor(null)}><form className="or-config-fields" onSubmit={e=>{e.preventDefault();saveRoutine.mutate(editor)}}><label>标题<input value={editor.draft.title} required maxLength={180} disabled={disabled} onChange={e=>patch({title:e.target.value})}/></label><label>备注<textarea value={editor.draft.note} disabled={disabled} onChange={e=>patch({note:e.target.value})}/></label><label>链接<input value={editor.draft.url} disabled={disabled} onChange={e=>patch({url:e.target.value})}/></label><label>基础任务义务<select value={editor.draft.lane==='optional'?'optional':'required'} disabled={disabled} onChange={e=>patch({lane:e.target.value==='optional'?'optional':editor.baseline.lane!=='optional'?editor.baseline.lane:editor.baseline.board==='daily'?'must':'steady'})}><option value="required">必做</option><option value="optional">可选</option></select></label><label className="or-inline"><input type="checkbox" checked={editor.draft.enabled} disabled={disabled} onChange={e=>patch({enabled:e.target.checked})}/>启用</label><p className="or-muted">保持现有任务 ID、排序、有效日期及历史；停用不等于删除。自由级的基础非可选任务默认仍为自由巡游。</p><button type="submit" disabled={disabled||!editor.draft.title.trim()}>确认保存</button><button type="button" disabled={disabled} onClick={()=>setEditor(null)}>取消</button>{notice&&<p role="status">{notice}</p>}</form></ControlDialog>}
  </section>
  <section className="or-panel or-workbench"><h2>共享工作区备份</h2><p className="or-muted">导出 Classic 配置、完整执行记录、时间账本与当前游戏配置。不含账号凭证、已归档游戏运营记录或原生项目数据库，不是全系统灾备。</p><button disabled={disabled} onClick={()=>backup.mutate()}>{backup.isPending?'正在核对数据…':'导出共享工作区 JSON'}</button><p className="or-muted">只读导出；完整恢复仍使用 Classic 的受保护流程。</p></section>
  {notice&&<p className="or-panel" role="status">{notice}</p>}
 </div>
}
