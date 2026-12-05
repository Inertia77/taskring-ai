import {OrbitGlyph} from './OrbitGlyph'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { demoOrbit, businessDate, loadOrbit, writeOrbit, writeOrbitStep, stepChanges, saveOrbitTask, setWeeklyPlan, appendOrbitTime, changeOrbitTime, planTimeChange, buildTimeLog, saveOrbitConfigPatch, type Workspace, type TimeDraft, type TimeChange, type TaskDraft, type Action, type Domain, type OrbitData } from './orbitData'
import {Dashboard} from './Dashboard'
import {StarDial} from './StarDial'
import {dialProgress} from './starDialModel'
import {DeadlineRadar} from './DeadlineRadar'
import {DailyRingMoment} from './DailyRingMoment'
import {GroupWindow} from './GroupWindow'
import {TaskDetails} from './TaskDetails'
import {actionPriority,priorityLabel} from './taskDetailsModel'
import { OrbitTools } from './OrbitTools'
import {StellarFeedback,starPoint,type StellarPulse,type StarPoint} from './StellarFeedback'
import { ConfigWorkbench } from './ConfigWorkbench'
import { LedgerControls } from './LedgerControls'
import { LedgerIndicator } from './LedgerIndicator'
import { TasksPage } from '../tasks/TasksPage'
import { canQueue,createPending,readPending,enqueuePending,removePending,snapshotOrbit,readSnapshot,clearSnapshot,projectPending,syncPending,readRecovery,enqueueRecovery,removeRecovery,type PendingAction } from './orbitOffline'
import { dueSoonActions,executionStats,isDueSoon,remainingLabel,deadlineBand } from './orbitStats'
import { TodayPage } from '../today/TodayPage'
import { useNativePlanSync } from '../../app/useNativePlanSync'
import { HistoryPage } from '../history/HistoryPage'
import { appRelease, subscribeAppUpdate, appUpdateAvailable } from '../../app/appRelease'
import { SettingsPage } from '../settings/SettingsPage'
import { GameConfigPanel } from './GameConfigPanel'
import {GameOpsPanel} from './GameOpsPanel'
import {readDeckPrefs,saveDeckPrefs,type DeckPeriod} from './deckPrefs'
import {parseOrbitPage,orbitHash,routeKey,type OrbitPage} from './orbitNavigation'
import './orbit.css'

const domains:Domain[]=['事务','成长','游戏','生活']
const colors=['#efcb8a','#70dbc9','#b4a0f6','#84bce9']
type QuickWrite={id:string;actions:Action[];value:boolean;date:string;stepKey?:string;journal?:PendingAction}
const periodLabel={daily:'日常',weekly:'周常',limited:'限时周期',sequence:'学习序列'}
export function OrbitApp({userId='',demo=false,online=true,onSignOut}:{userId?:string;demo?:boolean;online?:boolean;onSignOut?:()=>void}){
  const appUpdate=useSyncExternalStore(subscribeAppUpdate,appUpdateAvailable,()=>false)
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
  const [radarNow,setRadarNow]=useState(()=>Date.now())
  useEffect(()=>{const refresh=()=>setRadarNow(Date.now());const timer=window.setInterval(refresh,60000);window.addEventListener('focus',refresh);window.addEventListener('pageshow',refresh);document.addEventListener('visibilitychange',refresh);return()=>{window.clearInterval(timer);window.removeEventListener('focus',refresh);window.removeEventListener('pageshow',refresh);document.removeEventListener('visibilitychange',refresh)}},[])
  const [toastCollapsed,setToastCollapsed]=useState(false)
  const [stellar,setStellar]=useState<StellarPulse|null>(null)
  const stellarId=stellar?.id
  useEffect(()=>{if(!stellarId)return;const timer=window.setTimeout(()=>setStellar(p=>p?.id===stellarId?null:p),1600);return()=>window.clearTimeout(timer)},[stellarId])
  const emitStellar=(id:string,actions:Action[],status:StellarPulse['status'],point?:StarPoint,title?:string)=>setStellar({id,title:title??(actions.length===1?actions[0].title:actions.length+' 项任务'),count:actions.length,status,point})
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
  const [recovery,setRecovery]=useState<PendingAction[]>(()=>{try{return demo?[]:readRecovery(userId)}catch{return []}})
  const [recoveryBlocked,setRecoveryBlocked]=useState<Record<string,string>>({})
  const [cached]=useState<OrbitData|undefined>(()=>{try{return demo?undefined:readSnapshot(userId)}catch{return undefined}})
  const [blocked,setBlocked]=useState<Record<string,string>>({})
  const autoAttempt=useRef(false)
  useEffect(()=>{if(demo||!query.data)return;try{snapshotOrbit(userId,query.data)}catch{/* online remains usable */}},[demo,userId,query.data])
  useEffect(()=>{if(demo)return;const update=()=>{try{setPending(readPending(userId));setRecovery(readRecovery(userId))}catch{/* storage unavailable */}};window.addEventListener('storage',update);return()=>window.removeEventListener('storage',update)},[demo,userId])
  const [quickWrites,setQuickWrites]=useState<QuickWrite[]>([])
  const interrupted=recovery.filter(row=>!quickWrites.some(w=>w.journal?.id===row.id))
  const recoveryIds=new Set(recovery.map(row=>row.actionId))
  const baseData=demo?sample:query.data??(!online?cached:undefined)
  const projected=baseData?projectPending(baseData,pending):undefined
  const data=projected?quickWrites.reduce((state,w)=>w.date!==state.date?state:{...state,actions:state.actions.map(a=>{if(!w.actions.some(x=>x.id===a.id))return a;if(w.stepKey){const original=w.actions.find(x=>x.id===a.id)!;if(a.disabled||!a.steps?.some(s=>s.key===w.stepKey))return a;const changes=stepChanges(original,w.stepKey,w.value);return {...a,done:changes[a.id]??a.done,steps:a.steps.map(s=>({...s,done:changes[s.key]??s.done}))}}return {...a,done:w.value,steps:a.period==='daily'?a.steps?.map(s=>({...s,done:w.value})):a.steps}})},projected):undefined
  const confirmed=baseData
  const pendingIds=new Set(pending.map(p=>p.actionId))
  const quickIds=new Set(quickWrites.flatMap(w=>w.actions.map(a=>a.id)))
  const quickKeys=new Set(quickWrites.flatMap(w=>w.actions.flatMap(a=>a.keys||[])))
  const mutation=useMutation({scope:{id:'orbit-execution-'+userId},mutationFn:({actions,value,date,stepKey}:QuickWrite)=>stepKey?writeOrbitStep(userId,actions[0],stepKey,value,date):writeOrbit(userId,actions,value,date),onSuccess:async(result,vars)=>{
    await qc.cancelQueries({queryKey:['orbit-preview',userId]})
    qc.setQueryData(['orbit-preview',userId],result)
    if(vars.journal){try{setRecovery(removeRecovery(userId,vars.journal))}catch{setNotice('云端已确认，本地恢复记录待清理')}}
    setStellar(p=>p?.id===vars.id?{...p,status:'confirmed'}:p)
    setUndo(vars.stepKey||vars.actions.some(a=>(a.keys?.length||0)>1)?null:{actions:result.actions.filter(a=>vars.actions.some(old=>old.id===a.id)),value:!vars.value,date:vars.date})
  },onError:async(_error,vars)=>{setStellar(p=>p?.id===vars.id?null:p);setUndo(null);setNotice('同步未确认，请刷新核对');await query.refetch()},onSettled:(_result,_error,vars)=>setQuickWrites(old=>old.filter(w=>w.id!==vars.id))})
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
  const recoverMutation=useMutation({mutationFn:()=>syncPending(userId,readRecovery(userId)),onSuccess:result=>{
    if(result.data)qc.setQueryData(['orbit-preview',userId],result.data)
    try{for(const row of result.acknowledged)removeRecovery(userId,row);setRecovery(readRecovery(userId))}catch{setNotice('云端已回读，但恢复记录清理失败');return}
    setRecoveryBlocked(Object.fromEntries(result.blocked.map(x=>[x.row.id,x.reason])))
    setUndo(null);setNotice('恢复确认 '+result.acknowledged.length+' 项'+(result.blocked.length?' · 有待核对操作':''))
  },onError:()=>setNotice('恢复未确认，请稍后重试')})
  const dismissRecovery=(row:PendingAction)=>{try{setRecovery(removeRecovery(userId,row));setNotice('已移除恢复记录，不改变云端状态')}catch{setNotice('恢复记录未能移除')}}
  const otherBusy=editing.isPending||planning.isPending||timeSaving.isPending||timeChanging.isPending||configSaving.isPending||reconciliation.isPending||recoverMutation.isPending
  const busy=otherBusy||quickWrites.length>0||mutation.isPending
  // Do not silently discard in-memory writes during ordinary navigation/reload.
  useEffect(()=>{
    if(demo||!busy)return
    const protect=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=''}
    window.addEventListener('beforeunload',protect)
    return()=>window.removeEventListener('beforeunload',protect)
  },[demo,busy])
  const syncNow=reconciliation.mutate
  useEffect(()=>{if(!online){autoAttempt.current=false;return}if(!demo&&pending.length&&query.isSuccess&&!busy&&!autoAttempt.current){autoAttempt.current=true;syncNow()}},[online,demo,pending.length,query.isSuccess,busy,syncNow])
  const cancelPending=(row:PendingAction)=>{try{setPending(removePending(userId,row));setNotice('已清除本地待同步操作；不会撤销已发生的云端写入')}catch{setNotice('本地撤回未确认')}}
  const canAct=(a:Action)=>!a.disabled&&!otherBusy&&!pendingIds.has(a.id)&&!recoveryIds.has(a.id)&&!quickIds.has(a.id)&&!(a.keys||[]).some(k=>quickKeys.has(k))&&(demo||!!baseData&&baseData.date===businessDate()&&(online?!!query.data&&!query.isError:canQueue(a,baseData.date)))
  const quickWrite=(actions:Action[],value:boolean,date:string,stepKey?:string,point?:StarPoint,title?:string)=>{const w:QuickWrite={id:crypto.randomUUID(),actions,value,date,stepKey};if(!stepKey&&actions.length===1&&canQueue(actions[0],date)&&actions[0].done!==value){
    try{w.journal=createPending(actions[0],value,date);setRecovery(enqueueRecovery(userId,w.journal))}catch{setNotice('恢复记录无法安全保存，本次未提交；请检查待同步记录或本地存储');return}
  }if(value)emitStellar(w.id,actions,'pending',point,title);else setStellar(null);setUndo(null);setQuickWrites(old=>[...old,w]);mutation.mutate(w)}
  const openEditor=(id:string)=>{setEditorBaseline(data?.workspace);setEditor(id)}
  const apply=(actions:Action[],value:boolean,point?:StarPoint)=>{if(!data||!actions.length||!actions.every(canAct))return;if(demo){const ids=new Set(actions.map(a=>a.id));setSample(s=>({...s,actions:s.actions.map(a=>ids.has(a.id)?{...a,done:value,steps:a.period==='daily'?a.steps?.map(step=>({...step,done:value})):a.steps}:a)}));setUndo({actions:actions.map(a=>({...a,done:value})),value:!value,date:data.date});setNotice('');if(value)emitStellar(crypto.randomUUID(),actions,'demo',point);else setStellar(null)}else if(!online){try{setPending(enqueuePending(userId,actions.map(a=>createPending(a,value,data.date))));setUndo(null);setNotice('已保存到本地待同步队列，尚未写入云端');if(value)emitStellar(crypto.randomUUID(),actions,'offline',point);else setStellar(null)}catch{try{setPending(readPending(userId))}catch{/* storage unavailable */}setNotice('本地保存未确认，请检查存储空间')}}else quickWrite(actions,value,data.date,undefined,point)}
  const applyStep=(a:Action,key:string,value:boolean,point?:StarPoint)=>{if(!data||!canAct(a)||(!demo&&!online))return;const title=a.steps?.find(s=>s.key===key)?.title??a.title;if(demo){const changes=stepChanges(a,key,value);setSample(s=>({...s,actions:s.actions.map(x=>x.id===a.id?{...x,done:changes[x.id]??x.done,steps:x.steps?.map(y=>({...y,done:changes[y.key]??y.done}))}:x)}));setUndo(null);setNotice('');if(value)emitStellar(crypto.randomUUID(),[a],'demo',point,title);else setStellar(null)}else quickWrite([a],value,data.date,key,point,title)}
  const rows=(items:Action[])=>items.length?<div className="or-task-list">{items.slice().sort((x,y)=>Number(x.optional)-Number(y.optional)||Number(!!y.core)-Number(!!x.core)||Number(!!y.important)-Number(!!x.important)).map(a=><div className="or-task-wrap" data-priority={actionPriority(a)} data-deadline-alert={isDueSoon(a,radarNow)||undefined} data-deadline-band={isDueSoon(a,radarNow)?deadlineBand(a.deadlineMs!-radarNow):undefined} key={a.id}><div className={'or-task'+(a.done?' done':'')+(pendingIds.has(a.id)?' or-local-pending':'')}><label><input type="checkbox" checked={a.done} disabled={!canAct(a)} onChange={e=>apply([a],!a.done,starPoint(e.currentTarget))}/><span><strong>{a.title}</strong>{isDueSoon(a,radarNow)&&<span className="or-deadline-task-tag">临期 · {remainingLabel(a.deadlineMs!-radarNow)}</span>}<small className="or-task-meta"><b className="or-priority-label">{priorityLabel(a)}</b>{a.important&&!a.done&&' · 重要'}{' · '}{periodLabel[a.period]}{a.lane&&a.period==='weekly'?' · '+({sprint:'速攻',steady:'中速',wait:'等待'}[a.lane]||'可选'):''}{a.period==='limited'&&a.note?' · '+a.note:''}{pendingIds.has(a.id)?' · 待同步':quickIds.has(a.id)?' · 同步中':''}</small>{!!a.steps?.length&&<small className="or-step-summary">子任务 {a.steps.filter(s=>s.done).length}/{a.steps.length}{a.period==='weekly'?' · 独立勾选':' · 随父任务联动'}</small>}</span></label>{!!a.steps?.length&&<button className="or-step-toggle" aria-expanded={!!expandedSteps[a.id]} aria-label={'展开子任务：'+a.title} onClick={()=>setExpandedSteps(old=>({...old,[a.id]:!old[a.id]}))}>{expandedSteps[a.id]?'−':'＋'}</button>}</div><TaskDetails action={a}/>{expandedSteps[a.id]&&a.steps?.map(s=><div className="or-child-wrap" key={s.key}><label className="or-child"><input type="checkbox" checked={s.done} disabled={!canAct(a)||!demo&&!online} onChange={e=>applyStep(a,s.key,!s.done,starPoint(e.currentTarget))}/><span>{s.title}</span></label><TaskDetails action={{...a,note:s.note,url:s.url,links:s.links,period:a.period}}/></div>)}</div>)}</div>:<p className="or-muted">暂无任务</p>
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
  const radarItems=dueSoonActions(confirmed?.actions.filter(a=>a.domain==='游戏'&&a.tier!==undefined&&a.tier>=1&&a.tier<=4)||[],radarNow)
  const urgent=radarItems.filter(a=>a.tier===1||a.tier===2)
  const openRadar=()=>{const el=document.getElementById('or-deadline-radar');el?.focus({preventScroll:true});el?.scrollIntoView({block:'start',behavior:'instant'})}
  const fullRingEligible=!demo&&online&&query.isSuccess&&!query.isError&&!query.isFetching&&!busy&&!interrupted.length&&!!confirmed&&confirmed.date===businessDate()&&dialProgress(confirmed).complete&&!!data&&dialProgress(data).complete
  const openGame=(a:Action)=>{setTier(a.tier||1);setGameByTier(old=>({...old,[a.tier||1]:a.game||''}));setPeriod('limited');move('games',true)}
  const openDeadline=(a:Action)=>{openGame(a);setSearch(a.title)}
  const quickFleet=(t:number,period:DeckPeriod='daily')=>{setTier(t);setGameByTier(old=>({...old,[t]:''}));setPeriod(period);move('games',true)}
  const openToday=(domain:Domain|'全部')=>{setFilter(domain);move('today',true)}
  const matchesSearch=(a:Action)=>!search.trim()||[a.title,a.note,...(a.links||[]).flatMap(l=>[l.label,l.url]),data?.games.find(g=>g.game_key===a.game)?.game_name,...(a.steps||[]).map(s=>s.title)].join(' ').toLowerCase().includes(search.trim().toLowerCase())
  const todayActions=confirmed?.actions.filter(a=>a.domain!=='游戏'&&(a.required||a.planned||a.period==='daily'&&a.tier===undefined||a.period==='sequence'))||[]
  return <div className="or-app" data-orbit-surface={page}><header className="or-header"><div><small title={'应用版本 '+appRelease}>TASKRING // ORBIT 05</small><h1>{page==='orbit'?'星环指挥中心':page==='today'?'今日行动':page==='games'?'游戏作战':page==='plan'?'计划轨道':page==='resources'?'资料库':page==='time'?'时间星环':page==='manage'?'任务管理':page==='projects'?'项目与单次任务':page==='config'?'配置工作台':page==='todayPlan'?'手动每日计划':page==='history'?'执行历史':page==='settings'?'系统设置':page==='gameConfig'?'游戏配置与备份':page==='create'?'新增行动':page==='newTask'?'新增单次任务':page==='newProject'?'新增项目':'领域空间'}</h1></div><div className="or-head-actions"><button onClick={()=>move('create',true)} disabled={busy||!demo&&!online}>＋ 新增</button>{!demo&&<button onClick={()=>void query.refetch()} disabled={query.isFetching||!online||busy}>刷新</button>}{demo?<a href={legacy('?orbit=1')}>连接账户</a>:<button onClick={()=>move('settings')} aria-label="系统设置" title={appUpdate?'有新版本，进入设置更新':'系统设置'}>{appUpdate?'更新':'设置'}</button>}</div></header>
    <div className="or-status" role="status">{demo?'演示模式 · 不连接数据库':!online?'离线 · '+(baseData?'本地快照':'无可用快照'):query.isError?'读取失败 · 请刷新':quickWrites.length?'同步中 · '+quickWrites.length+' 项':query.isFetching?'读取中':data?'已读取共享工作区':'连接工作区中'}<span className="or-status-tail">{!notice&&undo&&<button className="or-quiet-undo" onClick={()=>apply(undo.actions,undo.value)} disabled={busy||undo.date!==data?.date||!undo.actions.length||!undo.actions.every(canAct)}>撤销</button>}{data?.date||''} · JST</span></div>
    {page!=='time'&&<LedgerIndicator key={userId} uid={userId} demo={demo} onOpen={()=>move('time',true)}/>}
    {!demo&&query.isError&&<p className="or-error">无法读取工作区。确认与 Classic 使用同一账户；{query.error instanceof Error?query.error.message:String(query.error)}</p>}
    <DailyRingMoment uid={userId} date={confirmed?.date||''} eligible={fullRingEligible}/>
    {stellar&&<StellarFeedback key={stellar.id} pulse={stellar}/>}
    {notice&&<div className={'or-toast'+(toastCollapsed&&undo?' or-toast-minimized':'')} role="status"><span>{toastCollapsed&&undo?'可撤销上次操作':notice}</span>{undo&&<button onClick={()=>apply(undo.actions,undo.value)} disabled={undo.date!==data?.date||!undo.actions.length||!undo.actions.every(canAct)}>撤销</button>}<button aria-label="关闭提示" onClick={()=>{setNotice('');setUndo(null)}}>×</button></div>}
    {interrupted.length>0&&<section className="or-pending" aria-label="在线操作恢复"><div className="or-section-head"><h2>未确认操作 · {interrupted.length}</h2><button disabled={!online||busy} onClick={()=>recoverMutation.mutate()}>{recoverMutation.isPending?'核对中…':'核对并恢复'}</button></div><p className="or-muted">先核对云端状态；跨业务日或发生冲突时不会覆盖。无需重复勾选。</p>{interrupted.map(p=><div key={p.id} className="or-pending-row"><span><strong>{p.title}</strong><small>{p.date} · {p.value?'完成':'撤销完成'} · {recoveryBlocked[p.id]||'结果未确认'}</small></span><button disabled={busy} onClick={()=>dismissRecovery(p)}>移除记录</button></div>)}</section>}
    {pending.length>0&&<section className="or-pending" aria-label="待同步操作"><div className="or-section-head"><h2>待同步 · {pending.length}</h2><button disabled={!online||busy} onClick={()=>syncNow()}>{reconciliation.isPending?'同步中…':'同步并核对'}</button></div><p className="or-muted">离线勾选仅代表本地状态；跨日或云端冲突不会自动覆盖。</p>{pending.map(p=><div key={p.id} className="or-pending-row"><span><strong>{p.title}</strong><small>{p.date} · {p.value?'完成':'撤销完成'} · {blocked[p.id]||'尚未同步'}</small></span><button disabled={busy} onClick={()=>cancelPending(p)}>撤回本地</button></div>)}</section>}
    {!demo&&!online&&baseData&&baseData.date!==businessDate()&&<p className="or-error">快照属于旧业务日。仅可查看，连接后才能执行新任务。</p>}
    {editor!==null&&<OrbitTools mode="editor" data={data?{...data,workspace:editorBaseline}:undefined} taskId={editor==='new'?null:editor} busy={busy} onClose={()=>setEditor(null)} onSave={draft=>{if(demo){setSample(s=>({...s,actions:[...s.actions,{id:'demo-'+crypto.randomUUID(),title:draft.title,domain:draft.domain,period:draft.mode==='weekly'?'weekly':'daily',required:!draft.optional&&draft.mode!=='weekly',optional:draft.optional,done:false}]}));setEditor(null);setNotice('演示任务已添加')}else editing.mutate({draft,id:editor==='new'?null:editor})}}/>}
    <main className="or-main">
    {page==='orbit'&&data&&confirmed&&<>
     <section className="or-hero or-command-hero">
      <div className="or-command-hero-head"><small>ORBIT / 指挥台</small><button aria-label={compact?'展开星环':'收起星环'} onClick={()=>setCompact(!compact)}>{compact?'展开星环':'收起星环'}</button></div>
      <div className={'or-command-core or-hud-console'+(compact?'':' or-hud-console-expanded')}>
       <StarDial data={confirmed} compact={compact} uid={userId} demo={demo} pending={pending.length+quickWrites.length+interrupted.length} urgent={urgent.length} onDeadline={openRadar} onToday={openToday} onGame={quickFleet} onTime={()=>move('time',true)}/>
       <div className="or-command-core-side"><button onClick={()=>openToday('全部')}><small>生活必做剩余</small><b>{todayActions.filter(a=>!a.optional&&!a.done).length}</b></button><button onClick={()=>openToday('全部')}><small>生活可选剩余</small><b>{todayActions.filter(a=>a.optional&&!a.done).length}</b></button><button onClick={openRadar} className="or-command-urgent"><small>7日临期</small><b>{urgent.length}</b></button></div>
      </div>
      {pending.length>0&&<small className="or-pending-text">{pending.length} 项待同步，未计入云端完成度</small>}

     </section>
     <div className="or-queue or-dashboard-stack"><DeadlineRadar data={confirmed} items={radarItems} now={radarNow} onOpen={openDeadline}/><Dashboard now={radarNow} data={confirmed} today={todayActions} onToday={openToday} onGame={quickFleet} onPlan={()=>move('plan',true)} onTime={()=>move('time',true)} onDomains={()=>move('domains',true)}/>{!demo&&<TodayPage localized userId={userId} online={online} planningTimeZone="Asia/Tokyo" offlineRepository={nativeSync.offlineRepository} syncNow={nativeSync.syncNow} compact summaryOnly onOpenPlan={()=>move('todayPlan',true)}/>}</div>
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
    {page==='games'&&data&&confirmed&&<GameOpsPanel now={radarNow} data={data} confirmed={confirmed} tier={tier} game={game} period={period} search={search} showDone={showDone} onTier={setTier} onGame={setGame} onPeriod={setPeriod} onSearch={setSearch} onShowDone={setShowDone} onConfig={()=>move('gameConfig')} matches={matchesSearch} visible={visible} canAct={canAct} apply={apply} rows={rows}/>}
    {page==='create'&&<section className="or-queue"><button onClick={()=>goBack('orbit')}>‹ 返回</button><div className="or-panel or-create-menu"><h2>选择新增类型</h2><button disabled={busy||!demo&&(!data?.workspace||!online)} onClick={()=>openEditor('new')}><strong>循环任务</strong><small>每日、指定星期、每周 · 与 Classic 共用</small></button><button disabled={!demo&&!online} onClick={()=>move('newTask',true)}><strong>单次任务</strong><small>期限、优先级、预计耗时 · 手动计划</small></button><button disabled={!demo&&!online} onClick={()=>move('newProject',true)}><strong>项目</strong><small>目标日期、关联任务、阶段管理</small></button><button onClick={()=>move('time',true)}><strong>时间记录</strong><small>开始计时或手动补记</small></button></div></section>}
    {page==='plan'&&<section className="or-queue"><div className="or-plan-shortcuts"><button onClick={()=>move('create',true)}>＋ 新增行动</button><button onClick={()=>move('todayPlan')}>今日计划</button><button onClick={()=>move('projects')}>任务与项目</button></div><div className="or-section-head"><h2>本周行动</h2></div>{data&&data.actions.filter(a=>a.domain!=='游戏'&&a.period==='weekly').map(a=><div className="or-panel" key={a.id}>{rows([a])}<button aria-pressed={!!a.planned} disabled={busy||!demo&&!online||pendingIds.has(a.id)} onClick={()=>{if(demo)setSample(s=>({...s,actions:s.actions.map(x=>x.id===a.id?{...x,planned:!x.planned}:x)}));else planning.mutate({a,value:!a.planned})}}>{a.planned?'已安排今日 · 取消':'安排到今日'}</button></div>)}<div className="or-links"><a href={legacy('inbox')}>收件箱 →</a><button onClick={()=>move('projects')}>任务与项目 →</button><button onClick={()=>move('todayPlan')}>手动每日计划 →</button><button onClick={()=>move('history')}>执行历史 →</button></div><p className="or-muted">项目管理已接入星环；收件箱与每日手动计划沿用原管理引擎。AI 自动规划不在 ORBIT 中启用。</p></section>}
    {page==='domains'&&<section className="or-queue or-domain-deck">
      <section className="or-panel or-domain-module" aria-label="生活领域"><div className="or-module-heading"><small>DAILY SECTORS</small><h2>生活领域</h2></div><div className="or-domain-grid">{([{d:'事务',icon:'task'},{d:'成长',icon:'study'},{d:'生活',icon:'life'}] as const).map(({d,icon})=><button key={d} className="or-module-tile" onClick={()=>openToday(d)}><OrbitGlyph name={icon}/><span><strong>{d}</strong><small>今日行动</small></span><span aria-hidden="true">›</span></button>)}<button className="or-module-tile" onClick={()=>move('resources')}><OrbitGlyph name="library"/><span><strong>资料库</strong><small>链接与资料</small></span><span aria-hidden="true">›</span></button></div></section>
      <section className="or-panel or-domain-module" aria-label="管理工具"><div className="or-module-heading"><small>CONTROL CENTER</small><h2>管理工具</h2></div><div className="or-domain-grid">{([{page:'manage',icon:'task',title:'循环任务管理',desc:'日常 / 周常'},{page:'gameConfig',icon:'games',title:'游戏配置与备份',desc:'分级 / 常规任务 / 导出'},{page:'config',icon:'config',title:'配置工作台',desc:'资料编辑 / JSON 增量'},{page:'projects',icon:'project',title:'项目管理',desc:'项目与单次任务'},{page:'history',icon:'history',title:'执行历史',desc:'历史记录'},{page:'settings',icon:'settings',title:'系统设置',desc:'账户 / 同步 / 更新'}] as const).map(item=><button className="or-module-tile" key={item.page} onClick={()=>move(item.page)}><OrbitGlyph name={item.icon}/><span><strong>{item.title}</strong><small>{item.desc}</small></span><span aria-hidden="true">›</span></button>)}</div><a className="or-module-classic" href="https://inertia77.github.io/task-ring/"><OrbitGlyph name="external"/><span>Classic 备用端</span><small>完整备份 / 恢复</small></a></section>
    </section>}
    {page==='resources'&&<section className="or-queue or-resource-deck"><div className="or-resource-toolbar"><button className="or-section-back" onClick={()=>goBack('domains')}>‹ 返回</button><button onClick={()=>move('config')}>⚙ 配置资料</button></div><OrbitTools key="resources" mode="resources" data={data} busy={busy}/></section>}
    {(page==='time'||page==='manage')&&<section className={'or-queue'+(page==='time'?' or-time-deck':'')}><button className="or-section-back" onClick={()=>goBack('domains')}>‹ 返回</button>{page==='manage'&&<button onClick={()=>move('config')}>打开配置工作台 →</button>}{page==='time'&&<LedgerControls uid={userId} data={data} demo={demo} online={demo||online} busy={busy} onSave={async draft=>{if(demo){const log=buildTimeLog(draft);setSample(s=>({...s,logs:[...(s.logs||[]).filter(l=>l.id!==log.id),log]}));return true}try{await timeSaving.mutateAsync(draft);return true}catch{return false}}}/>}<OrbitTools key={page} mode={page} data={data} busy={busy} onEdit={openEditor} canEditTime={demo||online&&!!query.data&&!query.isError} onChangeLog={async change=>{if(demo){planTimeChange({revision:sample.revision,time_logs:sample.logs},change);setSample(s=>({...s,logs:[...(s.logs||[]).filter(l=>l.id!==change.original.id),...(change.replacement?[change.replacement]:[])]}));setNotice('演示账本已更新');return}if(!online||!query.data||query.isError)throw new Error('请联网刷新后重试');await timeChanging.mutateAsync(change)}}/></section>}
    {page==='gameConfig'&&<section className="or-queue"><button onClick={()=>goBack('domains')}>‹ 返回</button><GameConfigPanel uid={userId} online={online} demo={demo} busy={busy}/></section>}
    {page==='config'&&<section className="or-queue"><button onClick={()=>goBack('domains')}>‹ 返回</button><ConfigWorkbench workspace={data?.workspace} busy={busy} online={!demo&&online} onSave={async(baseline,patch)=>{await configSaving.mutateAsync({baseline,patch})}}/></section>}
    {(page==='projects'||page==='newTask'||page==='newProject')&&<section className="or-queue or-native"><button onClick={()=>goBack(page==='projects'?'plan':'create')}>‹ 返回</button>{demo?<p className="or-muted">真实账号中可创建单次任务、设定期限及维护项目。演示模式不连接生产数据库。</p>:<TasksPage localized key={page} userId={userId} online={online} initialCreate={page==='newTask'?'task':page==='newProject'?'project':undefined}/>}<button onClick={()=>move('todayPlan')}>手动每日计划与执行 →</button><p className="or-muted">项目任务使用原有手动任务引擎，当前与 Classic 循环任务独立统计；没有 AI 自动规划。</p></section>}
    {page==='todayPlan'&&<section className="or-queue or-native"><button onClick={()=>goBack('plan')}>‹ 返回</button>{demo?<p className="or-muted">登录后可手动安排原生单次任务；不会调用 AI 自动规划。</p>:<TodayPage localized userId={userId} online={online} planningTimeZone="Asia/Tokyo" offlineRepository={nativeSync.offlineRepository} syncNow={nativeSync.syncNow}/>}</section>}
    {page==='history'&&<section className="or-queue or-native"><button onClick={()=>goBack('plan')}>‹ 返回</button>{demo?<p className="or-muted">登录后查看实际执行历史。</p>:<HistoryPage userId={userId} online={online} offlineRepository={nativeSync.offlineRepository} syncNow={nativeSync.syncNow} showCalibration={false}/>}</section>}
    {page==='settings'&&<section className="or-queue or-native"><button onClick={()=>goBack('domains')}>‹ 返回</button><div className="or-panel"><h2>TaskRing ORBIT</h2><p>AI 智能规划默认停用。原管理引擎与代码保留。</p><a href={legacy('today')}>原管理终端（兼容入口） →</a><a href="https://inertia77.github.io/task-ring/">Classic 备用端 →</a><a href={legacy('?orbit=demo')}>演示模式 →</a></div>{!demo&&onSignOut&&<SettingsPage userId={userId} online={online} supabaseHealth={online?'online':'offline'} busy={busy||pending.length>0||interrupted.length>0} authErrorMessage={null} offlineRepository={nativeSync.offlineRepository} syncNow={nativeSync.syncNow} onSignOut={()=>{try{clearSnapshot(userId)}catch{/* storage unavailable */}onSignOut()}}/>}</section>}
    </main><nav className="or-nav" aria-label="主导航">{([{p:'orbit',t:'星环'},{p:'games',t:'作战'},{p:'plan',t:'计划'},{p:'time',t:'时间'},{p:'domains',t:'领域'}] as const).map(n=><button key={n.p} aria-label={n.t} aria-current={page===n.p||page==='today'&&n.p==='orbit'||(page==='todayPlan'||page==='history'||page==='projects'||page==='newTask'||page==='newProject')&&n.p==='plan'||['resources','manage','config','settings'].includes(page)&&n.p==='domains'||page==='gameConfig'&&n.p==='games'?'page':undefined} onClick={()=>move(n.p)}><OrbitGlyph name={n.p}/><span>{n.t}</span></button>)}</nav></div>
}
