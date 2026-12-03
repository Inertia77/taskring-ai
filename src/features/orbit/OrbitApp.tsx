import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { demoOrbit, businessDate, loadOrbit, writeOrbit, writeOrbitStep, stepChanges, saveOrbitTask, setWeeklyPlan, appendOrbitTime, changeOrbitTime, planTimeChange, buildTimeLog, saveOrbitConfigPatch, type Workspace, type TimeDraft, type TimeChange, type TaskDraft, type Action, type Domain, type OrbitData } from './orbitData'
import {Dashboard} from './Dashboard'
import {GroupWindow} from './GroupWindow'
import {TaskDetails} from './TaskDetails'
import {actionPriority,priorityLabel} from './taskDetailsModel'
import { OrbitTools } from './OrbitTools'
import { ConfigWorkbench } from './ConfigWorkbench'
import { LedgerControls } from './LedgerControls'
import { LedgerIndicator } from './LedgerIndicator'
import { TasksPage } from '../tasks/TasksPage'
import { canQueue,createPending,readPending,enqueuePending,removePending,snapshotOrbit,readSnapshot,clearSnapshot,projectPending,syncPending,type PendingAction } from './orbitOffline'
import { gameProgress,executionStats } from './orbitStats'
import { TodayPage } from '../today/TodayPage'
import { useNativePlanSync } from '../../app/useNativePlanSync'
import { HistoryPage } from '../history/HistoryPage'
import { SettingsPage } from '../settings/SettingsPage'
import { GameConfigPanel } from './GameConfigPanel'
import {GameOpsPanel} from './GameOpsPanel'
import {readDeckPrefs,saveDeckPrefs,type DeckPeriod} from './deckPrefs'
import {parseOrbitPage,orbitHash,routeKey,type OrbitPage} from './orbitNavigation'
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
  const [page,setPage]=useState<OrbitPage>(()=>typeof window==='undefined'?'orbit':parseOrbitPage(window.location.hash))
  const [filter,setFilter]=useState<Domain|'全部'>('全部')
  const [prefs]=useState(()=>readDeckPrefs(userId,demo))
  const [tier,setTier]=useState(prefs.tier)
  const [gameByTier,setGameByTier]=useState<Record<number,string>>(prefs.gameByTier)
  const game=gameByTier[tier]||''
  const setGame=(value:string)=>setGameByTier(old=>({...old,[tier]:value}))
  const [period,setPeriod]=useState<DeckPeriod>(prefs.period)
  const [doneVisibility,setDoneVisibility]=useState(prefs.doneVisibility)
  const doneSurface=page==='games'?'games':'orbit'
  const showDone=doneVisibility[doneSurface]
  const setShowDone=(value:boolean)=>setDoneVisibility(old=>({...old,[doneSurface]:value}))
  const [compact,setCompact]=useState(prefs.compact)
  useEffect(()=>{if(!demo)saveDeckPrefs(userId,{tier,gameByTier,period,doneVisibility,compact})},[userId,demo,tier,gameByTier,period,doneVisibility,compact])
  const [sample,setSample]=useState(demoOrbit)
  const [toastCollapsed,setToastCollapsed]=useState(false)
  const [undo,setUndo]=useState<{actions:Action[];value:boolean;date:string}|null>(null)
  const [notice,setNoticeText]=useState('')
  const setNotice=(message:string)=>{setNoticeText(message);setToastCollapsed(false)}
  const [editor,setEditor]=useState<string|null>(null)
  const [editorBaseline,setEditorBaseline]=useState<OrbitData['workspace']>(undefined)
  const [search,setSearch]=useState('')
  const [expandedSteps,setExpandedSteps]=useState<Record<string,boolean>>({})
  const qc=useQueryClient()
  const nativeSync=useNativePlanSync(userId,online,!demo)
  const query=useQuery({queryKey:['orbit-preview',userId],queryFn:()=>loadOrbit(userId),enabled:!demo&&online,staleTime:0,refetchOnWindowFocus:true,refetchInterval:60000,retry:false})
  const [pending,setPending]=useState<PendingAction[]>(()=>{try{return demo?[]:readPending(userId)}catch{return []}})
  const [cached]=useState<OrbitData|undefined>(()=>{try{return demo?undefined:readSnapshot(userId)}catch{return undefined}})
  const [blocked,setBlocked]=useState<Record<string,string>>({})
  const autoAttempt=useRef(false)
  useEffect(()=>{if(demo||!query.data)return;try{snapshotOrbit(userId,query.data)}catch{/* online remains usable */}},[demo,userId,query.data])
  useEffect(()=>{if(demo)return;const update=()=>{try{setPending(readPending(userId))}catch{/* storage unavailable */}};window.addEventListener('storage',update);return()=>window.removeEventListener('storage',update)},[demo,userId])
  const baseData=demo?sample:query.data??(!online?cached:undefined)
  const data=baseData?projectPending(baseData,pending):undefined
  const confirmed=baseData
  const pendingIds=new Set(pending.map(p=>p.actionId))
  const mutation=useMutation({mutationFn:({actions,value,date}:{actions:Action[];value:boolean;date:string})=>writeOrbit(userId,actions,value,date),onSuccess:(result,vars)=>{qc.setQueryData(['orbit-preview',userId],result);setUndo(vars.actions.some(a=>(a.keys?.length||0)>1)?null:{actions:result.actions.filter(a=>vars.actions.some(old=>old.id===a.id)),value:!vars.value,date:vars.date});setNotice(vars.actions.some(a=>(a.keys?.length||0)>1)?'已同步；含多个子任务，请在原任务内调整':'已同步，可撤销')},onError:()=>{setUndo(null);setNotice('操作未确认，请刷新核对');void query.refetch()}})
  const editing=useMutation({mutationFn:({draft,id}:{draft:TaskDraft;id:string|null})=>{if(!editorBaseline)throw new Error('配置未读取');return saveOrbitTask(userId,editorBaseline,draft,id)},onSuccess:result=>{qc.setQueryData(['orbit-preview',userId],result);setEditor(null);setNotice('配置已保存并回读确认');setUndo(null)},onError:()=>setNotice('保存未确认，请刷新核对')})
  const planning=useMutation({mutationFn:({a,value}:{a:Action;value:boolean})=>setWeeklyPlan(userId,a,value,data!.date),onSuccess:result=>{qc.setQueryData(['orbit-preview',userId],result);setUndo(null);setNotice('今日安排已同步')},onError:()=>{setNotice('计划未确认，请刷新核对');void query.refetch()}})
  const timeSaving=useMutation({mutationFn:(draft:TimeDraft)=>appendOrbitTime(userId,draft),onSuccess:result=>{qc.setQueryData(['orbit-preview',userId],result);setNotice('时间记录已同步');setUndo(null)}})
  const timeChanging=useMutation({mutationFn:(change:TimeChange)=>changeOrbitTime(userId,change),onSuccess:result=>{qc.setQueryData(['orbit-preview',userId],result);setNotice('历史记录已同步并回读确认');setUndo(null)}})
  const configSaving=useMutation({mutationFn:({baseline,patch}:{baseline:Workspace;patch:unknown})=>saveOrbitConfigPatch(userId,baseline,patch),onSuccess:result=>{qc.setQueryData(['orbit-preview',userId],result);setUndo(null);setNotice('共享配置已保存并回读确认')}})
  const reconciliation=useMutation({mutationFn:async()=>syncPending(userId,readPending(userId)),onSuccess:result=>{
    if(result.data)qc.setQueryData(['orbit-preview',userId],result.data)
    try{for(const row of result.acknowledged)removePending(userId,row);setPending(readPending(userId))}catch{setNotice('云端已回读，但本地队列清理失败，请重试');return}
    setBlocked(Object.fromEntries(result.blocked.map(x=>[x.row.id,x.reason])))
    setUndo(null);setNotice('同步确认 '+result.acknowledged.length+' 项'+(result.blocked.length?' · 有待核对操作':''))
  },onError:()=>setNotice('待同步队列无法读取，请检查本地存储')})
  const stepMutation=useMutation({mutationFn:({parent,key,value,date}:{parent:Action;key:string;value:boolean;date:string})=>writeOrbitStep(userId,parent,key,value,date),onSuccess:result=>{qc.setQueryData(['orbit-preview',userId],result);setUndo(null);setNotice('子任务已同步')},onError:()=>{setUndo(null);setNotice('子任务操作未确认，请刷新核对');void query.refetch()}})
  const busy=stepMutation.isPending||mutation.isPending||editing.isPending||planning.isPending||timeSaving.isPending||timeChanging.isPending||configSaving.isPending||reconciliation.isPending
  const syncNow=reconciliation.mutate
  useEffect(()=>{if(!online){autoAttempt.current=false;return}if(!demo&&pending.length&&query.isSuccess&&!busy&&!autoAttempt.current){autoAttempt.current=true;syncNow()}},[online,demo,pending.length,query.isSuccess,busy,syncNow])
  const cancelPending=(row:PendingAction)=>{try{setPending(removePending(userId,row));setNotice('已清除本地待同步操作；不会撤销已发生的云端写入')}catch{setNotice('本地撤回未确认')}}
  const canAct=(a:Action)=>!a.disabled&&!busy&&!pendingIds.has(a.id)&&(demo||!!baseData&&baseData.date===businessDate()&&(online?!!query.data&&!query.isError:canQueue(a,baseData.date)))
  const openEditor=(id:string)=>{setEditorBaseline(data?.workspace);setEditor(id)}
  const apply=(actions:Action[],value:boolean)=>{if(!data||!actions.length||!actions.every(canAct))return;if(demo){const ids=new Set(actions.map(a=>a.id));setSample(s=>({...s,actions:s.actions.map(a=>ids.has(a.id)?{...a,done:value,steps:a.period==='daily'?a.steps?.map(step=>({...step,done:value})):a.steps}:a)}));setUndo({actions:actions.map(a=>({...a,done:value})),value:!value,date:data.date});setNotice('演示状态已更新，可撤销')}else if(!online){try{setPending(enqueuePending(userId,actions.map(a=>createPending(a,value,data.date))));setUndo(null);setNotice('已保存到本地待同步队列，尚未写入云端')}catch{try{setPending(readPending(userId))}catch{/* storage unavailable */}setNotice('本地保存未确认，请检查存储空间')}}else mutation.mutate({actions,value,date:data.date})}
  const applyStep=(a:Action,key:string,value:boolean)=>{if(!data||busy||!canAct(a)||(!demo&&!online))return;if(demo){const changes=stepChanges(a,key,value);setSample(s=>({...s,actions:s.actions.map(x=>x.id===a.id?{...x,done:changes[x.id]??x.done,steps:x.steps?.map(y=>({...y,done:changes[y.key]??y.done}))}:x)}));setUndo(null);setNotice('演示子任务已更新')}else stepMutation.mutate({parent:a,key,value,date:data.date})}
  const rows=(items:Action[])=>items.length?<div className="or-task-list">{items.slice().sort((x,y)=>Number(x.optional)-Number(y.optional)||Number(!!y.core)-Number(!!x.core)||Number(!!y.important)-Number(!!x.important)).map(a=><div className="or-task-wrap" data-priority={actionPriority(a)} key={a.id}><div className={'or-task'+(a.done?' done':'')+(pendingIds.has(a.id)?' or-local-pending':'')}><label><input type="checkbox" checked={a.done} disabled={!canAct(a)} onChange={()=>apply([a],!a.done)}/><span><strong>{a.title}</strong><small className="or-task-meta"><b className="or-priority-label">{priorityLabel(a)}</b>{a.important&&!a.done&&' · 重要'}{' · '}{periodLabel[a.period]}{a.lane&&a.period==='weekly'?' · '+({sprint:'速攻',steady:'中速',wait:'等待'}[a.lane]||'可选'):''}{a.period==='limited'&&a.note?' · '+a.note:''}{pendingIds.has(a.id)?' · 待同步':''}</small>{!!a.steps?.length&&<small className="or-step-summary">子任务 {a.steps.filter(s=>s.done).length}/{a.steps.length}{a.period==='weekly'?' · 独立勾选':' · 随父任务联动'}</small>}</span></label>{!!a.steps?.length&&<button className="or-step-toggle" aria-expanded={!!expandedSteps[a.id]} aria-label={'展开子任务：'+a.title} onClick={()=>setExpandedSteps(old=>({...old,[a.id]:!old[a.id]}))}>{expandedSteps[a.id]?'−':'＋'}</button>}</div><TaskDetails action={a}/>{expandedSteps[a.id]&&a.steps?.map(s=><div className="or-child-wrap" key={s.key}><label className="or-child"><input type="checkbox" checked={s.done} disabled={!canAct(a)||!demo&&!online} onChange={()=>applyStep(a,s.key,!s.done)}/><span>{s.title}</span></label><TaskDetails action={{...a,note:s.note,url:s.url,links:s.links,period:a.period}}/></div>)}</div>)}</div>:<p className="or-muted">暂无任务</p>
  const visible=(items:Action[])=>items.filter(a=>(showDone||!a.done||pendingIds.has(a.id))&&matchesSearch(a))
  const scrollPositions=useRef<Partial<Record<typeof page,number>>>({})
  const searchPositions=useRef<Partial<Record<typeof page,string>>>({})
  const move=(next:OrbitPage,reset=false)=>{
    if(next===page&&!reset)return
    if(!undo)setNotice('');else setToastCollapsed(true)
    scrollPositions.current[page]=window.scrollY;searchPositions.current[page]=search
    if(next!==page)window.history.pushState({...window.history.state,[routeKey]:true},'',orbitHash(next))
    setPage(next);setSearch(reset?'':searchPositions.current[next]||'')
    requestAnimationFrame(()=>window.scrollTo({top:reset?0:scrollPositions.current[next]||0,behavior:'instant'}))
  }
  useEffect(()=>{
    const restore=()=>{
      const next=parseOrbitPage(window.location.hash)
      if(next===page)return
      scrollPositions.current[page]=window.scrollY;searchPositions.current[page]=search
      setEditor(null);setPage(next);setSearch(searchPositions.current[next]||'')
      if(!undo){setNoticeText('');setToastCollapsed(false)}else setToastCollapsed(true)
      requestAnimationFrame(()=>window.scrollTo({top:scrollPositions.current[next]||0,behavior:'instant'}))
    }
    window.addEventListener('popstate',restore)
    return ()=>window.removeEventListener('popstate',restore)
  },[page,search,undo])
  const goBack=(fallback:OrbitPage)=>{
    if(window.history.state?.[routeKey])window.history.back()
    else move(fallback,true)
  }
  const legacy=(path:string)=>import.meta.env.BASE_URL+path
  const urgent=gameProgress(confirmed?.actions.filter(a=>a.domain==='游戏'&&a.tier!==5)||[]).urgent
  const openGame=(a:Action)=>{setTier(a.tier||1);setGameByTier(old=>({...old,[a.tier||1]:a.game||''}));setPeriod('limited');move('games',true)}
  const quickFleet=(t:number,period:DeckPeriod='daily')=>{setTier(t);setGameByTier(old=>({...old,[t]:''}));setPeriod(period);move('games',true)}
  const openToday=(domain:Domain|'全部')=>{setFilter(domain);move('today',true)}
  const matchesSearch=(a:Action)=>!search.trim()||[a.title,a.note,...(a.links||[]).flatMap(l=>[l.label,l.url]),data?.games.find(g=>g.game_key===a.game)?.game_name,...(a.steps||[]).map(s=>s.title)].join(' ').toLowerCase().includes(search.trim().toLowerCase())
  const todayActions=confirmed?.actions.filter(a=>a.domain!=='游戏'&&(a.required||a.planned||a.period==='daily'&&a.tier===undefined||a.period==='sequence'))||[]
  const core=confirmed?.actions.filter(a=>a.required)||[],coreDone=core.filter(a=>a.done).length,corePercent=core.length?Math.round(coreDone/core.length*100):0
  return <div className="or-app"><header className="or-header"><div><small>TASKRING // ORBIT 03</small><h1>{page==='orbit'?'星环指挥中心':page==='today'?'今日行动':page==='games'?'游戏作战':page==='plan'?'计划轨道':page==='resources'?'资料库':page==='time'?'时间星环':page==='manage'?'任务管理':page==='projects'?'项目与单次任务':page==='config'?'配置工作台':page==='todayPlan'?'手动每日计划':page==='history'?'执行历史':page==='settings'?'系统设置':page==='gameConfig'?'游戏配置与备份':page==='create'?'新增行动':page==='newTask'?'新增单次任务':page==='newProject'?'新增项目':'领域空间'}</h1></div><div className="or-head-actions"><button onClick={()=>move('create',true)} disabled={busy||!demo&&!online}>＋ 新增</button>{!demo&&<button onClick={()=>void query.refetch()} disabled={query.isFetching||!online||busy}>刷新</button>}{demo?<a href={legacy('?orbit=1')}>连接账户</a>:<button onClick={()=>move('settings')} aria-label="系统设置">设置</button>}</div></header>
    <div className="or-status" role="status">{demo?'演示模式 · 不连接数据库':!online?'离线 · '+(baseData?'本地快照':'无可用快照'):query.isError?'读取失败 · 请刷新':query.isFetching?'读取中':data?'已读取共享工作区':'连接工作区中'}<span>{data?.date||''} · JST</span></div>
    {page!=='time'&&<LedgerIndicator key={userId} uid={userId} demo={demo} onOpen={()=>move('time',true)}/>}
    {!demo&&query.isError&&<p className="or-error">无法读取工作区。确认与 Classic 使用同一账户；{query.error instanceof Error?query.error.message:String(query.error)}</p>}
    {notice&&<div className={'or-toast'+(toastCollapsed&&undo?' or-toast-minimized':'')} role="status"><span>{toastCollapsed&&undo?'可撤销上次操作':notice}</span>{undo&&<button onClick={()=>apply(undo.actions,undo.value)} disabled={undo.date!==data?.date||!undo.actions.length||!undo.actions.every(canAct)}>撤销</button>}<button aria-label="关闭提示" onClick={()=>{setNotice('');setUndo(null)}}>×</button></div>}
    {pending.length>0&&<section className="or-pending" aria-label="待同步操作"><div className="or-section-head"><h2>待同步 · {pending.length}</h2><button disabled={!online||busy} onClick={()=>syncNow()}>{reconciliation.isPending?'同步中…':'同步并核对'}</button></div><p className="or-muted">离线勾选仅代表本地状态；跨日或云端冲突不会自动覆盖。</p>{pending.map(p=><div key={p.id} className="or-pending-row"><span><strong>{p.title}</strong><small>{p.date} · {p.value?'完成':'撤销完成'} · {blocked[p.id]||'尚未同步'}</small></span><button disabled={busy} onClick={()=>cancelPending(p)}>撤回本地</button></div>)}</section>}
    {!demo&&!online&&baseData&&baseData.date!==businessDate()&&<p className="or-error">快照属于旧业务日。仅可查看，连接后才能执行新任务。</p>}
    {editor!==null&&<OrbitTools mode="editor" data={data?{...data,workspace:editorBaseline}:undefined} taskId={editor==='new'?null:editor} busy={busy} onClose={()=>setEditor(null)} onSave={draft=>{if(demo){setSample(s=>({...s,actions:[...s.actions,{id:'demo-'+crypto.randomUUID(),title:draft.title,domain:draft.domain,period:draft.mode==='weekly'?'weekly':'daily',required:!draft.optional&&draft.mode!=='weekly',optional:draft.optional,done:false}]}));setEditor(null);setNotice('演示任务已添加')}else editing.mutate({draft,id:editor==='new'?null:editor})}}/>}
    <main className="or-main">
    {page==='orbit'&&data&&confirmed&&<>
     <section className="or-hero or-command-hero">
      <div className="or-command-hero-head"><small>ORBIT / 指挥台</small><button aria-label={compact?'展开星环':'收起星环'} onClick={()=>setCompact(!compact)}>{compact?'展开星环':'收起星环'}</button></div>
      {compact?<div className="or-command-core"><svg viewBox="0 0 192 138" role="img" aria-label={'核心完成 '+coreDone+'/'+core.length}>
       <defs><radialGradient id="cmd-core"><stop stopColor="#365370"/><stop offset="1" stopColor="#102035"/></radialGradient><linearGradient id="cmd-gold"><stop stopColor="#9e7944"/><stop offset=".5" stopColor="#ffe2a1"/><stop offset="1" stopColor="#b89155"/></linearGradient></defs>
       {Array.from({length:38},(_,i)=><circle key={i} cx={(i*37.41+4)%192} cy={(i*i*13.51+2)%138} r={i%9===0?1:.45} fill="#c8dded" opacity={.15+i%5*.1}/>)}
       <ellipse cx="96" cy="69" rx="91" ry="27" transform="rotate(-22 96 69)" stroke="#6384a8" strokeDasharray="2 5" fill="none"/><ellipse cx="96" cy="69" rx="80" ry="21" transform="rotate(-22 96 69)" stroke="#a88a57" fill="none"/>
       <circle cx="96" cy="69" r="49" fill="url(#cmd-core)" stroke="#59708a"/><circle cx="96" cy="69" r="43" stroke="#344b64" strokeWidth="4" fill="none"/>
       {corePercent>0&&<circle cx="96" cy="69" r="43" stroke="url(#cmd-gold)" strokeWidth="4" strokeLinecap="round" fill="none" strokeDasharray={corePercent/100*270.18+' 270.18'} transform="rotate(-90 96 69)"/>}
       <path d="M16 69A80 21 0 0 0 176 69" transform="rotate(-22 96 69)" stroke="url(#cmd-gold)" strokeWidth="2" fill="none"/>
       <text x="96" y="53" fontSize="10" fill="#b9cde1" textAnchor="middle">今日核心</text><text x="96" y="80" fontSize="27" fontWeight="750" fill="#ffe5b0" textAnchor="middle">{core.length?corePercent+'%':'—'}</text><text x="96" y="95" fontSize="10" fill="#bed2e6" textAnchor="middle">{coreDone}/{core.length} 已确认</text>
      </svg><div className="or-command-core-side"><button onClick={()=>openToday('全部')}><small>生活必做剩余</small><b>{todayActions.filter(a=>!a.optional&&!a.done).length}</b></button><button onClick={()=>openToday('全部')}><small>生活可选剩余</small><b>{todayActions.filter(a=>a.optional&&!a.done).length}</b></button><button onClick={()=>urgent.length?openGame(urgent[0]):quickFleet(1,'limited')} className="or-command-urgent"><small>游戏临期</small><b>{urgent.length}</b></button></div></div>:<Starcore data={confirmed}/>}
      {pending.length>0&&<small className="or-pending-text">{pending.length} 项待同步，未计入云端完成度</small>}
      {urgent.length>0&&<details className="or-command-alerts"><summary>{urgent.length} 项活动将在48小时内截止</summary>{urgent.map(a=><button key={a.id} onClick={()=>openGame(a)}><span>{a.title}<small>{data.games.find(g=>g.game_key===a.game)?.game_name} · {a.note}</small></span><b>›</b></button>)}</details>}
     </section>
     <div className="or-queue or-dashboard-stack"><Dashboard data={confirmed} today={todayActions} onToday={openToday} onGame={quickFleet} onPlan={()=>move('plan',true)} onTime={()=>move('time',true)} onDomains={()=>move('domains',true)}/>{!demo&&<TodayPage localized userId={userId} online={online} planningTimeZone="Asia/Tokyo" offlineRepository={nativeSync.offlineRepository} syncNow={nativeSync.syncNow} compact summaryOnly onOpenPlan={()=>move('todayPlan',true)}/>}</div>
    </>}
    {page==='today'&&data&&confirmed&&<section className="or-queue or-today-v2"><button className="or-section-back" onClick={()=>goBack('orbit')}>‹ 返回总览</button><div className="or-section-head"><h2>今日行动 <small className="or-count">{todayActions.filter(a=>!a.done).length} 循环待完成</small></h2><label><input type="checkbox" checked={showDone} onChange={e=>setShowDone(e.target.checked)}/> 显示已完成</label></div>
     <div className="or-filters">{(['全部','事务','成长','生活'] as const).map(f=><button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f}</button>)}</div>
     {domains.filter(f=>f!=='游戏'&&(filter==='全部'||filter===f)).map(f=>{
      const group=todayActions.filter(a=>a.domain===f),ids=new Set(group.map(a=>a.id)),shown=visible(data.actions.filter(a=>ids.has(a.id))),r=executionStats(group),primary=shown.filter(a=>!a.optional).sort((a,b)=>Number(a.done)-Number(b.done)||Number(!!b.core)-Number(!!a.core)||Number(!!b.important)-Number(!!a.important)),optional=shown.filter(a=>a.optional)
      return <section className="or-panel or-compact-group" key={f}><GroupWindow title={f} items={primary} secondaryCount={optional.length} header={<h3 className="or-domain-head" style={{color:colors[domains.indexOf(f)]}}>{f}<small>{r.done}/{r.total}</small></h3>} renderItems={rows} secondary={optional.length>0?<details className="or-optional-group"><summary>可选任务 <span>{optional.filter(a=>!a.done).length} 待办 / {optional.length} 项</span></summary>{rows(optional)}</details>:undefined}/>{!shown.length&&<p className="or-muted">{group.length?'暂无未完成任务':'暂无任务'}</p>}</section>
     })}
     {filter==='游戏'&&<p className="or-muted">游戏任务已归入独立作战区。</p>}
     {!demo&&(filter==='全部'||filter==='事务')&&<TodayPage localized userId={userId} online={online} planningTimeZone="Asia/Tokyo" offlineRepository={nativeSync.offlineRepository} syncNow={nativeSync.syncNow} compact showCompleted={showDone} onOpenPlan={()=>move('todayPlan',true)}/>}
     </section>}
    {page==='games'&&data&&confirmed&&<GameOpsPanel data={data} confirmed={confirmed} tier={tier} game={game} period={period} search={search} showDone={showDone} onTier={setTier} onGame={setGame} onPeriod={setPeriod} onSearch={setSearch} onShowDone={setShowDone} onConfig={()=>move('gameConfig')} matches={matchesSearch} visible={visible} canAct={canAct} apply={apply} rows={rows}/>}
    {page==='create'&&<section className="or-queue"><button onClick={()=>goBack('orbit')}>‹ 返回</button><div className="or-panel or-create-menu"><h2>选择新增类型</h2><button disabled={busy||!demo&&(!data?.workspace||!online)} onClick={()=>openEditor('new')}><strong>循环任务</strong><small>每日、指定星期、每周 · 与 Classic 共用</small></button><button disabled={!demo&&!online} onClick={()=>move('newTask',true)}><strong>单次任务</strong><small>期限、优先级、预计耗时 · 手动计划</small></button><button disabled={!demo&&!online} onClick={()=>move('newProject',true)}><strong>项目</strong><small>目标日期、关联任务、阶段管理</small></button><button onClick={()=>move('time',true)}><strong>时间记录</strong><small>开始计时或手动补记</small></button></div></section>}
    {page==='plan'&&<section className="or-queue"><div className="or-plan-shortcuts"><button onClick={()=>move('create',true)}>＋ 新增行动</button><button onClick={()=>move('todayPlan')}>今日计划</button><button onClick={()=>move('projects')}>任务与项目</button></div><div className="or-section-head"><h2>本周行动</h2></div>{data&&data.actions.filter(a=>a.domain!=='游戏'&&a.period==='weekly').map(a=><div className="or-panel" key={a.id}>{rows([a])}<button aria-pressed={!!a.planned} disabled={busy||!demo&&!online||pendingIds.has(a.id)} onClick={()=>{if(demo)setSample(s=>({...s,actions:s.actions.map(x=>x.id===a.id?{...x,planned:!x.planned}:x)}));else planning.mutate({a,value:!a.planned})}}>{a.planned?'已安排今日 · 取消':'安排到今日'}</button></div>)}<div className="or-links"><a href={legacy('inbox')}>收件箱 →</a><button onClick={()=>move('projects')}>任务与项目 →</button><button onClick={()=>move('todayPlan')}>手动每日计划 →</button><button onClick={()=>move('history')}>执行历史 →</button></div><p className="or-muted">项目管理已接入星环；收件箱与每日手动计划沿用原管理引擎。AI 自动规划不在 ORBIT 中启用。</p></section>}
    {page==='domains'&&<section className="or-queue"><h2 className="or-group-heading">生活领域</h2><div className="or-domains">{(['事务','成长','生活'] as Domain[]).map(d=><button key={d} onClick={()=>openToday(d)}>✧ {d}<small>今日行动</small></button>)}<button onClick={()=>move('resources')}>▧ 资料库</button></div><h2 className="or-group-heading">管理工具</h2><div className="or-domains"><button onClick={()=>move('manage')}>▤ 循环任务管理</button><button onClick={()=>move('gameConfig')}>◉ 游戏配置与备份<small>分级 / 常规任务 / 导出</small></button><button onClick={()=>move('config')}>⚙ 配置工作台<small>资料编辑 / JSON 增量</small></button><button onClick={()=>move('projects')}>▤ 项目管理</button><button onClick={()=>move('history')}>◷ 执行历史</button><button onClick={()=>move('settings')}>⚙ 系统设置</button><a href="https://inertia77.github.io/task-ring/">↗ Classic 备用端</a></div><p className="or-muted">完整备份恢复仍可在 Classic 使用。</p></section>}
    {(page==='resources'||page==='time'||page==='manage')&&<section className={'or-queue'+(page==='time'?' or-time-deck':'')}><button className="or-section-back" onClick={()=>goBack('domains')}>‹ 返回</button>{(page==='resources'||page==='manage')&&<button onClick={()=>move('config')}>打开配置工作台 →</button>}{page==='time'&&<LedgerControls uid={userId} data={data} demo={demo} online={demo||online} busy={busy} onSave={async draft=>{if(demo){const log=buildTimeLog(draft);setSample(s=>({...s,logs:[...(s.logs||[]).filter(l=>l.id!==log.id),log]}));return true}try{await timeSaving.mutateAsync(draft);return true}catch{return false}}}/>}<OrbitTools key={page} mode={page} data={data} busy={busy} onEdit={openEditor} canEditTime={demo||online&&!!query.data&&!query.isError} onChangeLog={async change=>{if(demo){planTimeChange({revision:sample.revision,time_logs:sample.logs},change);setSample(s=>({...s,logs:[...(s.logs||[]).filter(l=>l.id!==change.original.id),...(change.replacement?[change.replacement]:[])]}));setNotice('演示账本已更新');return}if(!online||!query.data||query.isError)throw new Error('请联网刷新后重试');await timeChanging.mutateAsync(change)}}/></section>}
    {page==='gameConfig'&&<section className="or-queue"><button onClick={()=>goBack('domains')}>‹ 返回</button><GameConfigPanel uid={userId} online={online} demo={demo} busy={busy}/></section>}
    {page==='config'&&<section className="or-queue"><button onClick={()=>goBack('domains')}>‹ 返回</button><ConfigWorkbench workspace={data?.workspace} busy={busy} online={!demo&&online} onSave={async(baseline,patch)=>{await configSaving.mutateAsync({baseline,patch})}}/></section>}
    {(page==='projects'||page==='newTask'||page==='newProject')&&<section className="or-queue or-native"><button onClick={()=>goBack(page==='projects'?'plan':'create')}>‹ 返回</button>{demo?<p className="or-muted">真实账号中可创建单次任务、设定期限及维护项目。演示模式不连接生产数据库。</p>:<TasksPage localized key={page} userId={userId} online={online} initialCreate={page==='newTask'?'task':page==='newProject'?'project':undefined}/>}<button onClick={()=>move('todayPlan')}>手动每日计划与执行 →</button><p className="or-muted">项目任务使用原有手动任务引擎，当前与 Classic 循环任务独立统计；没有 AI 自动规划。</p></section>}
    {page==='todayPlan'&&<section className="or-queue or-native"><button onClick={()=>goBack('plan')}>‹ 返回</button>{demo?<p className="or-muted">登录后可手动安排原生单次任务；不会调用 AI 自动规划。</p>:<TodayPage localized userId={userId} online={online} planningTimeZone="Asia/Tokyo" offlineRepository={nativeSync.offlineRepository} syncNow={nativeSync.syncNow}/>}</section>}
    {page==='history'&&<section className="or-queue or-native"><button onClick={()=>goBack('plan')}>‹ 返回</button>{demo?<p className="or-muted">登录后查看实际执行历史。</p>:<HistoryPage userId={userId} online={online} offlineRepository={nativeSync.offlineRepository} syncNow={nativeSync.syncNow} showCalibration={false}/>}</section>}
    {page==='settings'&&<section className="or-queue or-native"><button onClick={()=>goBack('domains')}>‹ 返回</button><div className="or-panel"><h2>TaskRing ORBIT</h2><p>AI 智能规划默认停用。原管理引擎与代码保留。</p><a href={legacy('today')}>原管理终端（兼容入口） →</a><a href="https://inertia77.github.io/task-ring/">Classic 备用端 →</a><a href={legacy('?orbit=demo')}>演示模式 →</a></div>{!demo&&onSignOut&&<SettingsPage userId={userId} online={online} supabaseHealth={online?'online':'offline'} busy={busy} authErrorMessage={null} offlineRepository={nativeSync.offlineRepository} syncNow={nativeSync.syncNow} onSignOut={()=>{try{clearSnapshot(userId)}catch{/* storage unavailable */}onSignOut()}}/>}</section>}
    </main><nav className="or-nav" aria-label="主导航">{([{p:'orbit',t:'星环',i:'◉'},{p:'games',t:'作战',i:'✧'},{p:'plan',t:'计划',i:'◇'},{p:'time',t:'时间',i:'◷'},{p:'domains',t:'领域',i:'▦'}] as const).map(n=><button key={n.p} aria-label={n.t} aria-current={page===n.p||page==='today'&&n.p==='orbit'||(page==='todayPlan'||page==='history'||page==='projects'||page==='newTask'||page==='newProject')&&n.p==='plan'||['resources','manage','config','settings'].includes(page)&&n.p==='domains'||page==='gameConfig'&&n.p==='games'?'page':undefined} onClick={()=>move(n.p)}><b aria-hidden="true">{n.i}</b>{n.t}</button>)}</nav></div>
}
