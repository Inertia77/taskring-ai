import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { demoOrbit, businessDate, loadOrbit, writeOrbit, writeOrbitStep, stepChanges, saveOrbitTask, setWeeklyPlan, appendOrbitTime, buildTimeLog, saveOrbitConfigPatch, type Workspace, type TimeDraft, type TaskDraft, type Action, type Domain, type OrbitData } from './orbitData'
import { OrbitTools } from './OrbitTools'
import { ConfigWorkbench } from './ConfigWorkbench'
import { LedgerControls } from './LedgerControls'
import { TasksPage } from '../tasks/TasksPage'
import { canQueue,createPending,readPending,enqueuePending,removePending,snapshotOrbit,readSnapshot,clearSnapshot,projectPending,syncPending,type PendingAction } from './orbitOffline'
import { gameProgress,executionStats } from './orbitStats'
import { TodayPage } from '../today/TodayPage'
import { useNativePlanSync } from '../../app/useNativePlanSync'
import { HistoryPage } from '../history/HistoryPage'
import { SettingsPage } from '../settings/SettingsPage'
import { GameConfigPanel } from './GameConfigPanel'
import './orbit.css'

const domains:Domain[]=['事务','成长','游戏','生活']
const colors=['#efcb8a','#70dbc9','#b4a0f6','#84bce9']
const periodLabel={daily:'日常',weekly:'周常',limited:'限时周期',sequence:'学习序列'}
function Starcore({data}:{data:OrbitData}){
 const core=data.actions.filter(a=>a.required),done=core.filter(a=>a.done).length,pct=core.length?Math.round(100*done/core.length):0
 const circumference=2*Math.PI*54
 return <svg className="or-star" viewBox="0 0 360 224" role="img" aria-label={'核心完成 '+done+'/'+core.length}>
  <defs>
   <radialGradient id="or-space" cx=".5" cy=".45"><stop stopColor="#263d61"/><stop offset=".55" stopColor="#101e35"/><stop offset="1" stopColor="#070e1b"/></radialGradient>
   <radialGradient id="or-planet" cx=".33" cy=".23"><stop stopColor="#4e7294"/><stop offset=".52" stopColor="#243f60"/><stop offset=".85" stopColor="#0b192d"/><stop offset="1" stopColor="#07101d"/></radialGradient>
   <linearGradient id="or-halo"><stop stopColor="#335176"/><stop offset=".5" stopColor="#c6ebff"/><stop offset="1" stopColor="#47617f"/></linearGradient>
   <linearGradient id="or-metal"><stop stopColor="#80603d"/><stop offset=".3" stopColor="#f1c887"/><stop offset=".6" stopColor="#fff1cb"/><stop offset="1" stopColor="#be9057"/></linearGradient>
   <clipPath id="or-disc"><circle cx="180" cy="110" r="62"/></clipPath>
  </defs>
  <rect width="360" height="224" rx="8" fill="url(#or-space)"/>
  {Array.from({length:95},(_,i)=><circle key={i} cx={(i*73.71+7)%360} cy={(i*i*19.17+13)%224} r={i%17===0?1.25:.48} fill="#d5e9ff" opacity={.12+i%6*.095}/>)}
  <g fill="none" stroke="#799bbc" opacity=".28"><path d="M12 36V12H38M322 12h26v24M12 188v24h26M322 212h26v-24"/><path d="M180 12v7M180 205v7M12 110h8M340 110h8"/></g>
  <g transform="rotate(-22 180 110)" fill="none">
   <ellipse cx="180" cy="110" rx="166" ry="60" stroke="#92b9e1" opacity=".34" strokeDasharray="1 6"/>
   <ellipse cx="180" cy="110" rx="153" ry="49" stroke="#75a7c9" opacity=".35"/>
   <ellipse cx="180" cy="110" rx="146" ry="43" stroke="#719fc8" strokeWidth="13" opacity=".08"/>
   <ellipse cx="180" cy="110" rx="146" ry="43" stroke="url(#or-halo)" opacity=".7"/>
   <ellipse cx="180" cy="110" rx="125" ry="34" stroke="#f0bb70" strokeWidth="18" opacity=".065"/>
   <ellipse cx="180" cy="110" rx="125" ry="34" stroke="url(#or-metal)" strokeWidth="2.5" opacity=".74"/>
   <ellipse cx="180" cy="110" rx="117" ry="30" stroke="#dbb47a" strokeWidth=".8" opacity=".55"/>
  </g>
  <circle cx="180" cy="110" r="73" stroke="#84b0d7" opacity=".25" fill="none" strokeDasharray="1 5"/>
  <circle cx="180" cy="110" r="67" stroke="url(#or-halo)" opacity=".4" fill="none" strokeWidth="4"/>
  <circle cx="180" cy="110" r="62" fill="url(#or-planet)" stroke="#aacbe0" strokeOpacity=".64"/>
  <g clipPath="url(#or-disc)" fill="none" stroke="#a9c7e6" opacity=".13" transform="rotate(-22 180 110)">
   {Array.from({length:6},(_,i)=><ellipse key={i} cx="180" cy="110" rx={15+i*11} ry="62"/>)}
   {[-43,-25,0,25,43].map(y=><ellipse key={y} cx="180" cy={110+y} rx={Math.sqrt(62*62-y*y)} ry="12"/>)}
  </g>
  <circle cx="180" cy="110" r="54" stroke="#e8c58b" strokeWidth="3.5" opacity=".18" fill="none"/>
  {pct>0&&<circle cx="180" cy="110" r="54" fill="none" stroke="url(#or-metal)" strokeWidth="3.5" strokeDasharray={(circumference*pct/100)+' '+circumference} strokeLinecap="round" transform="rotate(-90 180 110)"/>}
  <g transform="rotate(-22 180 110)" fill="none">
   <path d="M55 110A125 34 0 0 0 305 110" stroke="#f7c681" strokeWidth="14" opacity=".10"/>
   <path d="M55 110A125 34 0 0 0 305 110" stroke="url(#or-metal)" strokeWidth="5"/>
   <path d="M63 110A117 30 0 0 0 297 110" stroke="#ffdfa4" strokeWidth=".9"/>
   <path d="M34 110A146 43 0 0 0 326 110" stroke="url(#or-halo)" strokeWidth="1.8"/>
  </g>
  {[[285,56],[52,143],[291,143],[90,53]].map(([x,y],i)=>{const rows=data.actions.filter(a=>a.required&&a.domain===domains[i]),n=rows.filter(a=>a.done).length;return <g key={i}><circle cx={x} cy={y} r="13" fill={colors[i]} opacity=".08"/><circle cx={x} cy={y} r="8" stroke={colors[i]} fill="#101e32" strokeWidth="1"/><circle cx={x} cy={y} r="3.5" fill={colors[i]} opacity={rows.length&&n===rows.length?1:.65}/><text x={x} y={y<110?y-14:y+19} fill={colors[i]} textAnchor="middle" fontSize="10" fontWeight="600">{domains[i]}</text><text x={x} y={y<110?y-25:y+31} fill="#b8cde0" textAnchor="middle" fontSize="8">{n}/{rows.length}</text></g>})}
  <g><rect x="135" y="81" width="90" height="58" rx="24" fill="#0b192d" fillOpacity=".88"/><text x="180" y="94" fill="#acc4db" textAnchor="middle" fontSize="8" letterSpacing="2">STARCORE</text><text x="180" y="119" fill="#ffe6ae" textAnchor="middle" fontSize="27" fontWeight="750">{core.length?pct+'%':'—'}</text><text x="180" y="133" fill="#c7d8e9" textAnchor="middle" fontSize="9">{done}/{core.length} 核心行动</text></g>
  <text x="20" y="25" fill="#8aa8c5" fontSize="8" letterSpacing="1.5">ORBIT / 01</text><text x="20" y="201" fill="#8aa8c5" fontSize="8" letterSpacing="1.2">JST · 04:00 RESET</text><text x="340" y="201" textAnchor="end" fill="#8aa8c5" fontSize="8" letterSpacing="1">PERSONAL SECTOR</text>
 </svg>
}
export function OrbitApp({userId='',demo=false,online=true,onSignOut}:{userId?:string;demo?:boolean;online?:boolean;onSignOut?:()=>void}){
  const [page,setPage]=useState<'orbit'|'plan'|'domains'|'games'|'resources'|'time'|'manage'|'projects'|'config'|'todayPlan'|'history'|'settings'|'gameConfig'>('orbit')
  const [filter,setFilter]=useState<Domain|'全部'>('全部')
  const [tier,setTier]=useState(1)
  const [gameByTier,setGameByTier]=useState<Record<number,string>>({})
  const game=gameByTier[tier]||''
  const setGame=(value:string)=>setGameByTier(old=>({...old,[tier]:value}))
  const [mode,setMode]=useState<'fleet'|'sweep'>('fleet')
  const [period,setPeriod]=useState<'all'|Action['period']>('all')
  const [doneVisibility,setDoneVisibility]=useState({orbit:true,games:true})
  const doneSurface=page==='games'?'games':'orbit'
  const showDone=doneVisibility[doneSurface]
  const setShowDone=(value:boolean)=>setDoneVisibility(old=>({...old,[doneSurface]:value}))
  const [compact,setCompact]=useState(false)
  const [sample,setSample]=useState(demoOrbit)
  const [undo,setUndo]=useState<{actions:Action[];value:boolean}|null>(null)
  const [notice,setNotice]=useState('')
  const [editor,setEditor]=useState<string|null>(null)
  const [editorBaseline,setEditorBaseline]=useState<OrbitData['workspace']>(undefined)
  const [search,setSearch]=useState('')
  const [expandedSteps,setExpandedSteps]=useState<Record<string,boolean>>({})
  const qc=useQueryClient()
  const nativeSync=useNativePlanSync(userId,online,!demo)
  const query=useQuery({queryKey:['orbit-preview',userId],queryFn:()=>loadOrbit(userId),enabled:!demo&&online,staleTime:0,refetchOnWindowFocus:true,refetchInterval:60000,retry:false})
  const [pending,setPending]=useState<PendingAction[]>(()=>{try{return demo?[]:readPending(userId)}catch{return []}})
  const [cached]=useState<OrbitData|undefined>(()=>demo?undefined:readSnapshot(userId))
  const [blocked,setBlocked]=useState<Record<string,string>>({})
  const autoAttempt=useRef(false)
  useEffect(()=>{if(demo||!query.data)return;try{snapshotOrbit(userId,query.data)}catch{/* online remains usable */}},[demo,userId,query.data])
  useEffect(()=>{if(demo)return;const update=()=>{try{setPending(readPending(userId))}catch{/* storage unavailable */}};window.addEventListener('storage',update);return()=>window.removeEventListener('storage',update)},[demo,userId])
  const baseData=demo?sample:query.data??(!online?cached:undefined)
  const data=baseData?projectPending(baseData,pending):undefined
  const pendingIds=new Set(pending.map(p=>p.actionId))
  const mutation=useMutation({mutationFn:({actions,value,date}:{actions:Action[];value:boolean;date:string})=>writeOrbit(userId,actions,value,date),onSuccess:(result,vars)=>{qc.setQueryData(['orbit-preview',userId],result);setUndo({actions:result.actions.filter(a=>vars.actions.some(old=>old.id===a.id)),value:!vars.value});setNotice('已同步，可撤销')},onError:()=>{setUndo(null);setNotice('操作未确认，请刷新核对');void query.refetch()}})
  const editing=useMutation({mutationFn:({draft,id}:{draft:TaskDraft;id:string|null})=>{if(!editorBaseline)throw new Error('配置未读取');return saveOrbitTask(userId,editorBaseline,draft,id)},onSuccess:result=>{qc.setQueryData(['orbit-preview',userId],result);setEditor(null);setNotice('配置已保存并回读确认');setUndo(null)},onError:()=>setNotice('保存未确认，请刷新核对')})
  const planning=useMutation({mutationFn:({a,value}:{a:Action;value:boolean})=>setWeeklyPlan(userId,a,value,data!.date),onSuccess:result=>{qc.setQueryData(['orbit-preview',userId],result);setUndo(null);setNotice('今日安排已同步')},onError:()=>{setNotice('计划未确认，请刷新核对');void query.refetch()}})
  const timeSaving=useMutation({mutationFn:(draft:TimeDraft)=>appendOrbitTime(userId,draft),onSuccess:result=>{qc.setQueryData(['orbit-preview',userId],result);setNotice('时间记录已同步');setUndo(null)}})
  const configSaving=useMutation({mutationFn:({baseline,patch}:{baseline:Workspace;patch:unknown})=>saveOrbitConfigPatch(userId,baseline,patch),onSuccess:result=>{qc.setQueryData(['orbit-preview',userId],result);setUndo(null);setNotice('共享配置已保存并回读确认')}})
  const reconciliation=useMutation({mutationFn:async()=>syncPending(userId,readPending(userId)),onSuccess:result=>{
    if(result.data)qc.setQueryData(['orbit-preview',userId],result.data)
    try{for(const row of result.acknowledged)removePending(userId,row);setPending(readPending(userId))}catch{setNotice('云端已回读，但本地队列清理失败，请重试');return}
    setBlocked(Object.fromEntries(result.blocked.map(x=>[x.row.id,x.reason])))
    setUndo(null);setNotice('同步确认 '+result.acknowledged.length+' 项'+(result.blocked.length?' · 有待核对操作':''))
  },onError:()=>setNotice('待同步队列无法读取，请检查本地存储')})
  const stepMutation=useMutation({mutationFn:({parent,key,value,date}:{parent:Action;key:string;value:boolean;date:string})=>writeOrbitStep(userId,parent,key,value,date),onSuccess:result=>{qc.setQueryData(['orbit-preview',userId],result);setUndo(null);setNotice('子任务已同步')},onError:()=>{setUndo(null);setNotice('子任务操作未确认，请刷新核对');void query.refetch()}})
  const busy=stepMutation.isPending||mutation.isPending||editing.isPending||planning.isPending||timeSaving.isPending||configSaving.isPending||reconciliation.isPending
  const syncNow=reconciliation.mutate
  useEffect(()=>{if(!online){autoAttempt.current=false;return}if(!demo&&pending.length&&query.isSuccess&&!busy&&!autoAttempt.current){autoAttempt.current=true;syncNow()}},[online,demo,pending.length,query.isSuccess,busy,syncNow])
  const cancelPending=(row:PendingAction)=>{try{setPending(removePending(userId,row));setNotice('已撤回本地待同步操作；未修改云端')}catch{setNotice('本地撤回未确认')}}
  const canAct=(a:Action)=>!a.disabled&&!busy&&!pendingIds.has(a.id)&&(demo||online&&!!query.data||!!baseData&&canQueue(a,baseData.date))
  const openEditor=(id:string)=>{setEditorBaseline(data?.workspace);setEditor(id)}
  const apply=(actions:Action[],value:boolean)=>{if(!data||!actions.length||!actions.every(canAct))return;if(demo){const ids=new Set(actions.map(a=>a.id));setSample(s=>({...s,actions:s.actions.map(a=>ids.has(a.id)?{...a,done:value,steps:a.period==='daily'?a.steps?.map(step=>({...step,done:value})):a.steps}:a)}));setUndo({actions:actions.map(a=>({...a,done:value})),value:!value});setNotice('演示状态已更新，可撤销')}else if(!online){try{setPending(enqueuePending(userId,actions.map(a=>createPending(a,value,data.date))));setUndo(null);setNotice('已保存到本地待同步队列，尚未写入云端')}catch{try{setPending(readPending(userId))}catch{/* storage unavailable */}setNotice('本地保存未确认，请检查存储空间')}}else mutation.mutate({actions,value,date:data.date})}
  const applyStep=(a:Action,key:string,value:boolean)=>{if(!data||busy||!canAct(a)||(!demo&&!online))return;if(demo){const changes=stepChanges(a,key,value);setSample(s=>({...s,actions:s.actions.map(x=>x.id===a.id?{...x,done:changes[x.id]??x.done,steps:x.steps?.map(y=>({...y,done:changes[y.key]??y.done}))}:x)}));setUndo(null);setNotice('演示子任务已更新')}else stepMutation.mutate({parent:a,key,value,date:data.date})}
  const rows=(items:Action[])=>items.length?items.map(a=><div className="or-task-wrap" key={a.id}><div className={'or-task'+(a.done?' done':'')}><label><input type="checkbox" checked={a.done} disabled={!canAct(a)} onChange={()=>apply([a],!a.done)}/><span><strong>{a.title}</strong><small>{a.game?data?.games.find(g=>g.game_key===a.game)?.game_name+' · ':''}{periodLabel[a.period]}{a.lane?' · '+({must:'常规',optional:'可选',sprint:'速攻',steady:'中速',wait:'等待'}[a.lane]||a.lane):''}{a.note?' · '+a.note:''}{pendingIds.has(a.id)?' · 待同步':''}</small>{!!a.steps?.length&&<small className="or-step-summary">子任务 {a.steps.filter(s=>s.done).length}/{a.steps.length}{a.period==='weekly'?' · 独立勾选':' · 随父任务联动'}</small>}</span></label>{a.url&&/^https?:\/\//i.test(a.url)&&<a href={a.url} target="_blank" rel="noreferrer" aria-label="打开相关链接">↗</a>}{!!a.steps?.length&&<button className="or-step-toggle" aria-expanded={!!expandedSteps[a.id]} aria-label={'展开子任务：'+a.title} onClick={()=>setExpandedSteps(old=>({...old,[a.id]:!old[a.id]}))}>{expandedSteps[a.id]?'−':'＋'}</button>}</div>{expandedSteps[a.id]&&a.steps?.map(s=><label className="or-child" key={s.key}><input type="checkbox" checked={s.done} disabled={!canAct(a)||!demo&&!online} onChange={()=>applyStep(a,s.key,!s.done)}/><span>{s.title}</span></label>)}</div>):<p className="or-muted">暂无任务</p>
  const visible=(items:Action[])=>items.filter(a=>(showDone||!a.done)&&matchesSearch(a))
  const scrollPositions=useRef<Partial<Record<typeof page,number>>>({})
  const searchPositions=useRef<Partial<Record<typeof page,string>>>({})
  const move=(next:typeof page,reset=false)=>{if(next===page&&!reset)return;setNotice('');setUndo(null);scrollPositions.current[page]=window.scrollY;searchPositions.current[page]=search;setPage(next);setSearch(reset?'':searchPositions.current[next]||'');requestAnimationFrame(()=>window.scrollTo({top:reset?0:scrollPositions.current[next]||0,behavior:'instant'}))}
  const legacy=(path:string)=>import.meta.env.BASE_URL+path
  const gameActions=data?.actions.filter(a=>a.domain==='游戏'&&a.tier===tier)||[]
  const gameStats=gameProgress(gameActions)
  const urgent=gameProgress(data?.actions.filter(a=>a.domain==='游戏'&&(a.tier===1||a.tier===2))||[]).urgent
  const openGame=(a:Action)=>{setTier(a.tier||1);setGameByTier(old=>({...old,[a.tier||1]:a.game||''}));setMode('fleet');setPeriod('limited');move('games',true)}
  const quickFleet=(t:number)=>{setTier(t);setMode('sweep');setPeriod('daily');move('games',true)}
  const matchesSearch=(a:Action)=>!search.trim()||[a.title,a.note,data?.games.find(g=>g.game_key===a.game)?.game_name,...(a.steps||[]).map(s=>s.title)].join(' ').toLowerCase().includes(search.trim().toLowerCase())
  const todayActions=data?.actions.filter(a=>a.required||a.planned||a.period==='daily'&&a.tier===undefined||a.period==='sequence')||[]
  return <div className="or-app"><header className="or-header"><div><small>TASKRING // ORBIT</small><h1>{page==='orbit'?'星环指挥中心':page==='games'?'游戏作战':page==='plan'?'计划轨道':page==='resources'?'资料库':page==='time'?'时间星环':page==='manage'?'任务管理':page==='projects'?'项目与单次任务':page==='config'?'配置工作台':page==='todayPlan'?'手动每日计划':page==='history'?'执行历史':page==='settings'?'系统设置':page==='gameConfig'?'游戏配置与备份':'领域空间'}</h1></div><div className="or-head-actions"><button onClick={()=>openEditor('new')} disabled={busy||!demo&&(!data?.workspace||!online)}>＋ 新增</button>{!demo&&<button onClick={()=>void query.refetch()} disabled={query.isFetching||!online||busy}>刷新</button>}{demo?<a href={legacy('?orbit=1')}>连接账户</a>:<button onClick={()=>move('settings')} aria-label="系统设置">设置</button>}</div></header>
    <div className="or-status" role="status">{demo?'演示模式 · 不连接数据库':!online?'离线 · '+(baseData?'本地快照':'无可用快照'):query.isError?'读取失败 · 请刷新':query.isFetching?'读取中':data?'已读取共享工作区':'连接工作区中'}<span>{data?.date||''} · JST</span></div>
    {!demo&&query.isError&&<p className="or-error">无法读取工作区。确认与 Classic 使用同一账户；{query.error instanceof Error?query.error.message:String(query.error)}</p>}
    {notice&&<div className="or-toast" role="status"><span>{notice}</span>{undo&&<button onClick={()=>apply(undo.actions,undo.value)} disabled={!undo.actions.length||!undo.actions.every(canAct)}>撤销</button>}<button aria-label="关闭提示" onClick={()=>{setNotice('');setUndo(null)}}>×</button></div>}
    {pending.length>0&&<section className="or-pending" aria-label="待同步操作"><div className="or-section-head"><h2>待同步 · {pending.length}</h2><button disabled={!online||busy} onClick={()=>syncNow()}>{reconciliation.isPending?'同步中…':'同步并核对'}</button></div><p className="or-muted">离线勾选仅代表本地状态；跨日或云端冲突不会自动覆盖。</p>{pending.map(p=><div key={p.id} className="or-pending-row"><span><strong>{p.title}</strong><small>{p.date} · {p.value?'完成':'撤销完成'} · {blocked[p.id]||'尚未同步'}</small></span><button disabled={busy} onClick={()=>cancelPending(p)}>撤回本地</button></div>)}</section>}
    {!demo&&!online&&baseData&&baseData.date!==businessDate()&&<p className="or-error">快照属于旧业务日。仅可查看，连接后才能执行新任务。</p>}
    {editor!==null&&<OrbitTools mode="editor" data={data?{...data,workspace:editorBaseline}:undefined} taskId={editor==='new'?null:editor} busy={busy} onClose={()=>setEditor(null)} onSave={draft=>{if(demo){setSample(s=>({...s,actions:[...s.actions,{id:'demo-'+crypto.randomUUID(),title:draft.title,domain:draft.domain,period:draft.mode==='weekly'?'weekly':'daily',required:!draft.optional&&draft.mode!=='weekly',optional:draft.optional,done:false}]}));setEditor(null);setNotice('演示任务已添加')}else editing.mutate({draft,id:editor==='new'?null:editor})}}/>}
    <main className="or-main">
    {page==='games'&&<div className="or-search"><input aria-label="搜索当前任务" placeholder="搜索当前任务…" value={search} onChange={e=>setSearch(e.target.value)}/>{search&&<button onClick={()=>setSearch('')}>清除</button>}</div>}
    {page==='orbit'&&data&&<><section className="or-hero"><button className="or-compact" onClick={()=>setCompact(v=>!v)}>{compact?'展开星环':'收起星环'}</button>{compact?<p className="or-compact-summary">核心行动 {data.actions.filter(a=>a.required&&a.done).length}/{data.actions.filter(a=>a.required).length}</p>:<Starcore data={data}/>}<div className="or-filters">{(['全部',...domains] as const).map((d,i)=><button key={d} aria-pressed={filter===d} onClick={()=>setFilter(d)} style={{color:i?colors[i-1]:colors[0]}}>{d}</button>)}</div><div className="or-shortcuts" aria-label="常用操作">{[1,2].map(t=>{const p=gameProgress(data.actions.filter(a=>a.tier===t)).daily;return <button key={t} className={'or-shortcut tier-'+t} onClick={()=>quickFleet(t)}><span className="or-shortcut-symbol">{t===1?'S':'A'}</span><span><strong>{t===1?'核心日常':'余力日常'}</strong><small>{p.done}/{p.total} 常规</small></span></button>})}<button className="or-shortcut or-time-shortcut" onClick={()=>move('time',true)}><span className="or-shortcut-symbol">◷</span><span><strong>时间记录</strong><small>计时 / 补记</small></span></button></div></section><section className="or-queue"><div className="or-section-head"><h2>今日行动 <small className="or-count">{todayActions.filter(a=>!a.done).length} 待完成</small></h2><label><input type="checkbox" checked={showDone} onChange={e=>setShowDone(e.target.checked)}/> 显示已完成</label></div><div className="or-search"><input aria-label="搜索当前任务" placeholder="搜索今日任务…" value={search} onChange={e=>setSearch(e.target.value)}/>{search&&<button onClick={()=>setSearch('')}>清除</button>}</div>{(filter==='全部'||filter==='游戏')&&urgent.length>0&&<section className="or-panel or-alerts"><h3>临期行动 · 48小时内</h3>{urgent.slice(0,5).map(a=><button key={a.id} onClick={()=>openGame(a)}><span><strong>{a.title}</strong><small>{data.games.find(g=>g.game_key===a.game)?.game_name} · {a.note}</small></span><b>→</b></button>)}{urgent.length>5&&<small>另有 {urgent.length-5} 项临期活动，可在游戏区查看</small>}</section>}{domains.filter(d=>filter==='全部'||filter===d).map(d=><section className="or-panel" key={d}><h3 className="or-domain-head" style={{color:colors[domains.indexOf(d)]}}>{d}<small>{(()=>{const r=executionStats(data.actions.filter(a=>a.domain===d&&(a.required||a.planned||a.period==='daily'&&a.tier===undefined||a.period==='sequence')));return r.done+'/'+r.total})()}</small></h3>{rows(visible(data.actions.filter(a=>a.domain===d&&(a.required||a.planned||a.period==='daily'&&a.tier===undefined||a.period==='sequence'))))}{d==='游戏'&&<button className="or-wide" onClick={()=>move('games')}>进入完整游戏作战 →</button>}</section>)}</section></>}
    {page==='games'&&data&&<section className="or-games"><div className="or-tiers" aria-label="游戏分级">{[1,2,3,4].map(t=>{const r=gameProgress(data.actions.filter(a=>a.tier===t));return <button key={t} aria-pressed={tier===t} onClick={()=>setTier(t)}><b style={{color:['#efcb8a','#b4a0f6','#84bce9','#70dbc9'][t-1]}}>{['S','A','B','D'][t-1]}</b><span>{['核心','余力','自由','观察'][t-1]}<small>{r.regular.total?r.regular.done+'/'+r.regular.total+' 常规':r.limited+' 限时'}</small></span></button>})}</div><div className="or-game-metrics">{([{label:'日常常规',data:gameStats.daily},{label:'周常常规',data:gameStats.weekly},{label:'全部任务',data:gameStats.all}] as const).map(m=><div key={m.label}><small>{m.label}</small><strong>{m.data.done}/{m.data.total}</strong><span className="or-meter"><i style={{width:(m.data.total?m.data.done/m.data.total*100:0)+'%'}}/></span></div>)}<div><small>待处理限时</small><strong>{gameStats.limited}</strong><small>{gameStats.urgent.length} 项48小时内</small></div></div><div className="or-tools"><button onClick={()=>setMode(m=>m==='fleet'?'sweep':'fleet')}>{mode==='fleet'?'切换扫荡':'切换舰队'}</button><button disabled={busy||!gameActions.some(a=>a.period==='daily'&&!a.optional&&!a.done&&canAct(a))} onClick={()=>apply(gameActions.filter(a=>a.period==='daily'&&!a.optional&&!a.done&&canAct(a)),true)}>一键完成日常</button><button onClick={()=>move('gameConfig')}>游戏配置</button><label><input type="checkbox" checked={showDone} onChange={e=>setShowDone(e.target.checked)}/> 已完成</label></div><div className="or-filters">{(['all','daily','weekly','limited'] as const).map(p=><button key={p} aria-pressed={period===p} onClick={()=>setPeriod(p)}>{p==='all'?'全部':periodLabel[p]}</button>)}</div>
    {search.trim()&&!gameActions.some(matchesSearch)&&<p className="or-panel or-muted" role="status">当前等级未找到匹配任务。可以清除搜索或切换等级。</p>}{mode==='fleet'?data.games.filter(g=>g.play_tier===tier&&(!search.trim()||gameActions.some(a=>a.game===g.game_key&&matchesSearch(a)))).map(g=>{const r=gameActions.filter(a=>a.game===g.game_key),expanded=game===g.game_key||!!search.trim();return <section className="or-panel or-fleet-card" data-tier={tier} data-game={g.game_key} key={g.game_key}><button className="or-game-head" onClick={()=>setGame(game===g.game_key?'':g.game_key)} aria-expanded={expanded}><span className="or-mini-orbit" data-tier={tier} data-game={g.game_key} aria-hidden="true"><span>{g.game_key.slice(0,3).toUpperCase()}</span></span><span><strong>{g.game_name}</strong><small>日常 {gameProgress(r).daily.done}/{gameProgress(r).daily.total} · 周常 {gameProgress(r).weekly.done}/{gameProgress(r).weekly.total} · 限时 {gameProgress(r).limited}</small></span><b aria-hidden="true">{expanded?'−':'+'}</b></button>{expanded&&(['daily','weekly','limited'] as const).filter(p=>period==='all'||period===p).map(p=><div key={p} className="or-game-group"><h3>{periodLabel[p]}</h3>{rows(visible(r.filter(a=>a.period===p)))}</div>)}</section>}):(['daily','weekly','limited'] as const).filter(p=>period==='all'||period===p).map(p=><section className="or-panel" key={p}><h3>{periodLabel[p]}</h3>{rows(visible(gameActions.filter(a=>a.period===p)))}</section>)}</section>}
    {page==='plan'&&<section className="or-queue"><div className="or-section-head"><h2>本周行动</h2></div>{data&&data.actions.filter(a=>a.domain!=='游戏'&&a.period==='weekly').map(a=><div className="or-panel" key={a.id}>{rows([a])}<button aria-pressed={!!a.planned} disabled={busy||!demo&&!online||pendingIds.has(a.id)} onClick={()=>{if(demo)setSample(s=>({...s,actions:s.actions.map(x=>x.id===a.id?{...x,planned:!x.planned}:x)}));else planning.mutate({a,value:!a.planned})}}>{a.planned?'已安排今日 · 取消':'安排到今日'}</button></div>)}<div className="or-links"><a href={legacy('inbox')}>收件箱 →</a><button onClick={()=>move('projects')}>任务与项目 →</button><button onClick={()=>move('todayPlan')}>手动每日计划 →</button><button onClick={()=>move('history')}>执行历史 →</button></div><p className="or-muted">项目管理已接入星环；收件箱与每日手动计划沿用原管理引擎。AI 自动规划不在 ORBIT 中启用。</p></section>}
    {page==='domains'&&<section className="or-queue"><div className="or-domains"><button onClick={()=>move('games')}>◉ 游戏作战<small>舰队 / 扫荡</small></button>{(['事务','成长','生活'] as Domain[]).map(d=><button key={d} onClick={()=>{setFilter(d);move('orbit')}}>✧ {d}<small>今日行动</small></button>)}<button onClick={()=>move('manage')}>▤ 任务管理</button><button onClick={()=>move('gameConfig')}>◉ 游戏配置与备份<small>分级 / 常规任务 / 导出</small></button><button onClick={()=>move('config')}>⚙ 配置工作台<small>资料编辑 / JSON 增量</small></button><button onClick={()=>move('resources')}>▧ 资料库</button><button onClick={()=>move('time')}>◷ 时间星环</button><button onClick={()=>move('projects')}>▤ 项目管理</button><button onClick={()=>move('history')}>◷ 执行历史</button><button onClick={()=>move('settings')}>⚙ 系统设置</button><a href="https://inertia77.github.io/task-ring/">↗ Classic 备用端</a></div><p className="or-muted">训练饮食已纳入今日行动。计时及补记共用历史账本。支持增量配置工作台；完整备份恢复仍可在 Classic 使用。</p></section>}
    {(page==='resources'||page==='time'||page==='manage')&&<section className="or-queue"><button onClick={()=>move('domains')}>‹ 返回领域</button>{(page==='resources'||page==='manage')&&<button onClick={()=>move('config')}>打开配置工作台 →</button>}{page==='time'&&<LedgerControls uid={userId} data={data} demo={demo} online={demo||online} busy={busy} onSave={async draft=>{if(demo){const log=buildTimeLog(draft);setSample(s=>({...s,logs:[...(s.logs||[]).filter(l=>l.id!==log.id),log]}));return true}try{await timeSaving.mutateAsync(draft);return true}catch{return false}}}/>}<OrbitTools key={page} mode={page} data={data} busy={busy} onEdit={openEditor}/></section>}
    {page==='gameConfig'&&<section className="or-queue"><button onClick={()=>move('domains')}>‹ 返回领域</button><GameConfigPanel uid={userId} online={online} demo={demo} busy={busy}/></section>}
    {page==='config'&&<section className="or-queue"><button onClick={()=>move('domains')}>‹ 返回领域</button><ConfigWorkbench workspace={data?.workspace} busy={busy} online={!demo&&online} onSave={async(baseline,patch)=>{await configSaving.mutateAsync({baseline,patch})}}/></section>}
    {page==='projects'&&<section className="or-queue or-native"><button onClick={()=>move('domains')}>‹ 返回领域</button>{demo?<p className="or-muted">真实账号中可创建单次任务、设定期限及维护项目。演示模式不连接生产数据库。</p>:<TasksPage userId={userId} online={online}/>}<button onClick={()=>move('todayPlan')}>手动每日计划与执行 →</button><p className="or-muted">项目任务使用原有手动任务引擎，当前与 Classic 循环任务独立统计；没有 AI 自动规划。</p></section>}
    {page==='todayPlan'&&<section className="or-queue or-native"><button onClick={()=>move('plan')}>‹ 返回计划</button>{demo?<p className="or-muted">登录后可手动安排原生单次任务；不会调用 AI 自动规划。</p>:<TodayPage userId={userId} online={online} planningTimeZone="Asia/Tokyo" offlineRepository={nativeSync.offlineRepository} syncNow={nativeSync.syncNow}/>}</section>}
    {page==='history'&&<section className="or-queue or-native"><button onClick={()=>move('plan')}>‹ 返回计划</button>{demo?<p className="or-muted">登录后查看实际执行历史。</p>:<HistoryPage userId={userId} online={online} offlineRepository={nativeSync.offlineRepository} syncNow={nativeSync.syncNow} showCalibration={false}/>}</section>}
    {page==='settings'&&<section className="or-queue or-native"><button onClick={()=>move('domains')}>‹ 返回领域</button><div className="or-panel"><h2>TaskRing ORBIT</h2><p>AI 智能规划默认停用。原管理引擎与代码保留。</p><a href={legacy('today')}>原管理终端（兼容入口） →</a><a href="https://inertia77.github.io/task-ring/">Classic 备用端 →</a><a href={legacy('?orbit=demo')}>演示模式 →</a></div>{!demo&&onSignOut&&<SettingsPage userId={userId} online={online} supabaseHealth={online?'online':'offline'} busy={busy} authErrorMessage={null} offlineRepository={nativeSync.offlineRepository} syncNow={nativeSync.syncNow} onSignOut={()=>{try{clearSnapshot(userId)}catch{/* storage unavailable */}onSignOut()}}/>}</section>}
    </main><nav className="or-nav" aria-label="主导航">{([{p:'orbit',t:'星环',i:'◉'},{p:'plan',t:'计划',i:'◇'},{p:'domains',t:'领域',i:'▦'}] as const).map(n=><button key={n.p} aria-label={n.t} aria-current={page===n.p||(page==='todayPlan'||page==='history')&&n.p==='plan'||['games','resources','time','manage','projects','config','settings','gameConfig'].includes(page)&&n.p==='domains'?'page':undefined} onClick={()=>move(n.p)}><b aria-hidden="true">{n.i}</b>{n.t}</button>)}</nav></div>
}
