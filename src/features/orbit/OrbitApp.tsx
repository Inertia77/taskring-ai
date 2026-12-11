import {OrbitGlyph} from './OrbitGlyph'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { demoOrbit, businessDate, loadOrbit, writeOrbit, writeOrbitStep, stepChanges, saveOrbitTask, appendOrbitTime, changeOrbitTime, planTimeChange, buildTimeLog, setExerciseRecovery, saveOrbitConfigPatch, type Workspace, type TimeDraft, type TimeChange, type TaskDraft, type Action, type Domain, type OrbitData } from './orbitData'
import {Dashboard} from './Dashboard'
import {workspaceVisible} from './WorkspaceCompleted'
import {DevelopmentConfig} from './DevelopmentConfig'
import {VentureProgress} from './DevelopmentPanel'
import {CommandOverview} from './CommandOverview'
import {SectorNav} from './SectorNav'
import {AcademyPage,CreativePage,TerminalHome} from './WorkspaceLaunchers'
import {PersonalOrbit} from './PersonalOrbit'
import {EconomyPage} from './EconomyPage'
import './personalOrbit.css'
import {dashboardDecision} from './dashboardPhaseModel'
import {StarDial} from './StarDial'
import {OrbitIntelligence} from './OrbitIntelligence'
import {dialProgress} from './starDialModel'
import {DeadlineRadar} from './DeadlineRadar'
import {DailyRingMoment} from './DailyRingMoment'
import {RankMoment} from './RankMoment'
import {ChroniclePage} from './ChroniclePage'
import {useChronicleCapture} from './useChronicleCapture'
import {ascensionProgress} from './ascensionModel'
import {PersonalOpsPanel} from './PersonalOpsPanel'
import type {PersonalPeriod} from './personalOpsModel'
import {TaskDetails} from './TaskDetails'
import {GuardedCheck} from './GuardedCheck'
import {addReceipt,makeReceipt,readReceipts,saveReceipts,restoreReceipt,type Receipt} from './actionReceipts'
import {limitedOutcome,isSettled,withActionOutcome,canSkipWeekly,type LimitedOutcome} from './limitedOutcome'
import {actionPriority,priorityLabel} from './taskDetailsModel'
import { OrbitTools } from './OrbitTools'
import {StellarFeedback,starPoint,type StellarPulse,type StarPoint} from './StellarFeedback'
import { ConfigWorkbench } from './ConfigWorkbench'
import { LedgerControls } from './LedgerControls'
import { LedgerIndicator } from './LedgerIndicator'
import { TasksPage } from '../tasks/TasksPage'
import { canQueue,createPending,readPending,enqueuePending,removePending,snapshotOrbit,readSnapshot,clearSnapshot,projectPending,syncPending,readRecovery,enqueueRecovery,removeRecovery,type PendingAction } from './orbitOffline'
import { dueSoonActions,isDueSoon,remainingLabel,deadlineBand,limitedDisplayState } from './orbitStats'
import { TodayPage } from '../today/TodayPage'
import { useNativePlanSync } from '../../app/useNativePlanSync'
import { HistoryPage } from '../history/HistoryPage'
import { appRelease, subscribeAppUpdate, appUpdateAvailable } from '../../app/appRelease'
import { SettingsPage } from '../settings/SettingsPage'
import { GameConfigPanel } from './GameConfigPanel'
import {ChatLinkControl,resolveChatTarget} from './ChatLinkControl'
import {MasonryGrid} from './MasonryGrid'
import {GameOpsPanel} from './GameOpsPanel'
import type {GamePhase} from './gameConfigModel'
import {readDeckPrefs,saveDeckPrefs,type DeckPeriod} from './deckPrefs'
import {parseOrbitPage,orbitHash,routeKey,type OrbitPage} from './orbitNavigation'
import './orbit.css'
import './orbitDesignD.css'
import './controlTerminal.css'
import './strategy.css'
import './orbitUx.css'
import {StrategyCenter,StrategyBrief,useStrategy} from './StrategyCenter'
import type {StrategyTab} from './strategyModel'
import {UnifiedTaskView,initialUnifiedFilters,type UnifiedFilters} from './UnifiedTaskView'
import type {UnifiedEntry} from './unifiedTaskModel'
import {ControlHome,ControlNav,StudyConfig,isControlPage} from './ControlTerminal'
import {GovernancePanel} from './GovernancePanel'

type QuickWrite={id:string;actions:Action[];value:boolean;date:string;stepKey?:string;outcome?:LimitedOutcome;journal?:PendingAction}
function workspaceError(error:unknown){if(error instanceof Error)return error.message;if(typeof error==='string')return error;if(error&&typeof error==='object'){const e=error as Record<string,unknown>;const parts=[e.code,e.message,e.details,e.hint].filter((v):v is string=>typeof v==='string'&&v.trim().length>0);if(parts.length)return [...new Set(parts)].join(' · ')}return '读取请求失败，未返回可识别的错误详情。'}
const periodLabel={daily:'日常',weekly:'周常',limited:'限时周期',sequence:'学习序列'}
export function OrbitApp({userId='',demo=false,online=true,onSignOut}:{userId?:string;demo?:boolean;online?:boolean;onSignOut?:()=>void}){
  const appUpdate=useSyncExternalStore(subscribeAppUpdate,appUpdateAvailable,()=>false)
  const [page,setPage]=useState<OrbitPage>(()=>typeof window==='undefined'?'orbit':parseOrbitPage(window.location.hash))
  const [detailMode,setDetailMode]=useState(false)
  const [healthPeriod,setHealthPeriod]=useState<PersonalPeriod>('daily')
  const [studyPeriod,setStudyPeriod]=useState<PersonalPeriod>('daily')
  const [trainingSeed,setTrainingSeed]=useState('')
  const [ledgerCategory,setLedgerCategory]=useState('body')
  const [ledgerManual,setLedgerManual]=useState(false)
  const [strategyTab,setStrategyTab]=useState<StrategyTab>('overview')
  const [nativeTarget,setNativeTarget]=useState<{id:string;origin:StrategyTab}|null>(null)
  const selectStrategyTab=(t:StrategyTab)=>{setNativeTarget(null);setStrategyTab(t)}
  const openNativeTarget=(kind:'task'|'project',id:string,origin:StrategyTab)=>{setNativeTarget({id,origin});setStrategyTab(kind==='task'?'tasks':'projects');requestAnimationFrame(()=>window.scrollTo({top:0,behavior:'instant'}))}
  const [unifiedFilters,setUnifiedFilters]=useState<UnifiedFilters>(initialUnifiedFilters)
  const controlOrigin=useRef<OrbitPage>('orbit')
  const [filter,setFilter]=useState<Domain|'全部'>('全部')
  const [personalOptionalOnly,setPersonalOptionalOnly]=useState(false)
  const [prefs]=useState(()=>readDeckPrefs(userId,demo))
  const [tier,setTier]=useState(demo?prefs.tier:0)
  const [gamePhase,setGamePhase]=useState<GamePhase>(demo?'tier':prefs.period==='limited'?'limited':'required')
  const [gameByTier,setGameByTier]=useState<Record<number,string>>(prefs.gameByTier)
  const game=gameByTier[tier]||''
  const setGame=(value:string)=>setGameByTier(old=>({...old,[tier]:value}))
  const [period,setPeriod]=useState<DeckPeriod>(prefs.period)
  const [doneVisibility,setDoneVisibility]=useState(prefs.doneVisibility)
  const doneSurface=page==='games'?'games':'orbit'
  const showDone=doneVisibility[doneSurface]
  const setShowDone=(value:boolean)=>setDoneVisibility(old=>({...old,[doneSurface]:value}))
  const [compact,setCompact]=useState(()=>{if(demo)return prefs.compact;try{const key='taskring-orbit-design-d:'+userId;if(!localStorage.getItem(key)){localStorage.setItem(key,'1');return false}}catch{/* storage unavailable */}return prefs.compact})
  useEffect(()=>{if(!demo)saveDeckPrefs(userId,{tier,gameByTier,period,doneVisibility,compact})},[userId,demo,tier,gameByTier,period,doneVisibility,compact])
  const [sample,setSample]=useState(demoOrbit)
  const [radarNow,setRadarNow]=useState(()=>Date.now())
  useEffect(()=>{const refresh=()=>setRadarNow(Date.now());const timer=window.setInterval(refresh,60000);window.addEventListener('focus',refresh);window.addEventListener('pageshow',refresh);document.addEventListener('visibilitychange',refresh);return()=>{window.clearInterval(timer);window.removeEventListener('focus',refresh);window.removeEventListener('pageshow',refresh);document.removeEventListener('visibilitychange',refresh)}},[])
  const strategy=useStrategy(userId,online,demo,radarNow,page==='orbit'||page==='strategy')
  const [toastCollapsed,setToastCollapsed]=useState(false)
  const [stellar,setStellar]=useState<StellarPulse|null>(null)
  const stellarId=stellar?.id
  useEffect(()=>{if(!stellarId)return;const timer=window.setTimeout(()=>setStellar(p=>p?.id===stellarId?null:p),1600);return()=>window.clearTimeout(timer)},[stellarId])
  const emitStellar=(id:string,actions:Action[],status:StellarPulse['status'],point?:StarPoint,title?:string)=>setStellar({id,title:title??(actions.length===1?actions[0].title:actions.length+' 项任务'),count:actions.length,status,point})
  const [recent,setRecent]=useState<{owner:string;rows:Receipt[]}>(()=>({owner:userId,rows:demo?[]:readReceipts(userId)}))
  const receipts=recent.owner===userId?recent.rows:[]
  const [receiptId,setReceiptId]=useState<string|null>(null)
  const [receiptHover,setReceiptHover]=useState(false)
  const [receiptFocus,setReceiptFocus]=useState(false)
  const recordReceipt=(r:Receipt)=>{setRecent(old=>({owner:userId,rows:addReceipt(old.owner===userId?old.rows:demo?[]:readReceipts(userId),r)}));setReceiptId(r.id);setReceiptHover(false);setReceiptFocus(false)}
  useEffect(()=>{if(!demo&&recent.owner===userId)saveReceipts(userId,recent.rows)},[demo,userId,recent])
  const [undo,setUndo]=useState<{actions:Action[];value:boolean;date:string;outcome?:LimitedOutcome}|null>(null)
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
  const data=projected?quickWrites.reduce((state,w)=>w.date!==state.date?state:{...state,actions:state.actions.map(a=>{if(!w.actions.some(x=>x.id===a.id))return a;if(w.outcome)return withActionOutcome(a,w.outcome);if(w.stepKey){const original=w.actions.find(x=>x.id===a.id)!;if(a.disabled||!a.steps?.some(s=>s.key===w.stepKey))return a;const changes=stepChanges(original,w.stepKey,w.value);return {...a,done:changes[a.id]??a.done,steps:a.steps.map(s=>({...s,done:changes[s.key]??s.done}))}}return {...a,done:w.value,steps:a.period==='daily'?a.steps?.map(s=>({...s,done:w.value})):a.steps}})},projected):undefined
  const confirmed=baseData
  const pendingIds=new Set(pending.map(p=>p.actionId))
  const quickIds=new Set(quickWrites.flatMap(w=>w.actions.map(a=>a.id)))
  const quickKeys=new Set(quickWrites.flatMap(w=>w.actions.flatMap(a=>a.keys||[])))
  const mutation=useMutation({scope:{id:'orbit-execution-'+userId},mutationFn:({actions,value,date,stepKey,outcome}:QuickWrite)=>stepKey?writeOrbitStep(userId,actions[0],stepKey,value,date):outcome?writeOrbit(userId,actions,value,date,outcome):writeOrbit(userId,actions,value,date),onSuccess:async(result,vars)=>{
    await qc.cancelQueries({queryKey:['orbit-preview',userId]})
    qc.setQueryData(['orbit-preview',userId],result)
    if(vars.journal){try{setRecovery(removeRecovery(userId,vars.journal))}catch{setNotice('云端已确认，本地恢复记录待清理')}}
    setStellar(p=>p?.id===vars.id?{...p,status:'confirmed'}:p)
    recordReceipt(makeReceipt(vars.id,vars.date,vars.actions,result,vars.value,vars.outcome,vars.stepKey))
    setUndo(vars.stepKey||vars.actions.some(a=>(a.keys?.length||0)>1)?null:{actions:result.actions.filter(a=>vars.actions.some(old=>old.id===a.id)),value:!vars.value,date:vars.date,outcome:vars.outcome?limitedOutcome(vars.actions[0]):undefined})
  },onError:async(_error,vars)=>{setStellar(p=>p?.id===vars.id?null:p);setUndo(null);setNotice('同步未确认，请刷新核对');await query.refetch()},onSettled:(_result,_error,vars)=>setQuickWrites(old=>old.filter(w=>w.id!==vars.id))})
  const editing=useMutation({mutationFn:({draft,id}:{draft:TaskDraft;id:string|null})=>{if(!editorBaseline)throw new Error('配置未读取');return saveOrbitTask(userId,editorBaseline,draft,id)},onSuccess:result=>{qc.setQueryData(['orbit-preview',userId],result);setEditor(null);setNotice('配置已保存并回读确认');setUndo(null)},onError:()=>setNotice('保存未确认，请刷新核对')})
  const timeSaving=useMutation({mutationFn:(draft:TimeDraft)=>appendOrbitTime(userId,draft),onSuccess:result=>{qc.setQueryData(['orbit-preview',userId],result);setNotice('时间记录已同步');setUndo(null)}})
  const recoverySaving=useMutation({mutationFn:({date,rest}:{date:string;rest:boolean})=>setExerciseRecovery(userId,date,rest),onSuccess:result=>{qc.setQueryData(['orbit-preview',userId],result);setNotice('恢复日设置已同步');setUndo(null)},onError:()=>setNotice('恢复日未确认，请刷新核对')})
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
  const otherBusy=recoverySaving.isPending||editing.isPending||timeSaving.isPending||timeChanging.isPending||configSaving.isPending||reconciliation.isPending||recoverMutation.isPending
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
  const canAct=(a:Action)=>(!a.disabled||a.period==='limited')&&!otherBusy&&!pendingIds.has(a.id)&&!recoveryIds.has(a.id)&&!quickIds.has(a.id)&&!(a.keys||[]).some(k=>quickKeys.has(k))&&(demo||!!baseData&&baseData.date===businessDate()&&(online?!!query.data&&!query.isError:canQueue(a,baseData.date)))
  const quickWrite=(actions:Action[],value:boolean,date:string,stepKey?:string,point?:StarPoint,title?:string,outcome?:LimitedOutcome)=>{const w:QuickWrite={id:crypto.randomUUID(),actions,value,date,stepKey,outcome};if(!outcome&&!stepKey&&actions.length===1&&canQueue(actions[0],date)&&actions[0].done!==value){
    try{w.journal=createPending(actions[0],value,date);setRecovery(enqueueRecovery(userId,w.journal))}catch{setNotice('恢复记录无法安全保存，本次未提交；请检查待同步记录或本地存储');return}
  }if(value)emitStellar(w.id,actions,'pending',point,title);else setStellar(null);setUndo(null);setQuickWrites(old=>[...old,w]);mutation.mutate(w)}
  const openEditor=(id:string)=>{setEditorBaseline(data?.workspace);setEditor(id)}
  const setLimited=(a:Action,outcome:LimitedOutcome,point?:StarPoint)=>{if(!data||(a.period!=='limited'&&!canSkipWeekly(a))||!canAct(a)||(!demo&&!online)||limitedOutcome(a)===outcome)return
    if(demo){const next=withActionOutcome(a,outcome);setSample(s=>({...s,actions:s.actions.map(x=>x.id===a.id?next:x)}));recordReceipt(makeReceipt(crypto.randomUUID(),data.date,[a],{...data,actions:data.actions.map(x=>x.id===a.id?next:x)},outcome==='DONE',outcome));setUndo({actions:[next],value:a.done,date:data.date,outcome:limitedOutcome(a)});setNotice('');if(outcome==='DONE')emitStellar(crypto.randomUUID(),[a],'demo',point);else setStellar(null)}
    else quickWrite([a],outcome==='DONE',data.date,undefined,point,undefined,outcome)
  }
  const restoreUndo=()=>{if(!undo)return;if(undo.outcome&&undo.actions[0])setLimited(undo.actions[0],undo.outcome);else apply(undo.actions,undo.value)}
  const restoreTarget=(r:Receipt)=>restoreReceipt(r,receipts,confirmed)
  const restoreRecent=(r:Receipt)=>{const target=restoreTarget(r);if(!target||busy||!target.actions.every(canAct)||(!demo&&!online))return;if(typeof target.before==='string')setLimited(target.actions[0],target.before);else apply(target.actions,target.before)}
  const apply=(actions:Action[],value:boolean,point?:StarPoint)=>{if(!data||!actions.length||!actions.every(canAct))return;if(actions.some(a=>a.period==='limited'||canSkipWeekly(a)&&a.skipped)){if(actions.length===1)setLimited(actions[0],value?'DONE':'NONE',point);return}if(demo){const ids=new Set(actions.map(a=>a.id));const next=data.actions.map(a=>ids.has(a.id)?{...a,done:value,steps:a.period==='daily'?a.steps?.map(step=>({...step,done:value})):a.steps}:a);setSample(s=>({...s,actions:next}));recordReceipt(makeReceipt(crypto.randomUUID(),data.date,actions,{...data,actions:next},value));setUndo({actions:actions.map(a=>({...a,done:value})),value:!value,date:data.date});setNotice('');if(value)emitStellar(crypto.randomUUID(),actions,'demo',point);else setStellar(null)}else if(!online){try{setPending(enqueuePending(userId,actions.map(a=>createPending(a,value,data.date))));setUndo(null);setNotice('已保存到本地待同步队列，尚未写入云端');if(value)emitStellar(crypto.randomUUID(),actions,'offline',point);else setStellar(null)}catch{try{setPending(readPending(userId))}catch{/* storage unavailable */}setNotice('本地保存未确认，请检查存储空间')}}else quickWrite(actions,value,data.date,undefined,point)}
  const applyStep=(a:Action,key:string,value:boolean,point?:StarPoint)=>{if(!data||!canAct(a)||(!demo&&!online))return;const title=a.steps?.find(s=>s.key===key)?.title??a.title;if(demo){const changes=stepChanges(a,key,value);const next=data.actions.map(x=>x.id===a.id?{...x,done:changes[x.id]??x.done,steps:x.steps?.map(y=>({...y,done:changes[y.key]??y.done}))}:x);setSample(s=>({...s,actions:next}));recordReceipt(makeReceipt(crypto.randomUUID(),data.date,[a],{...data,actions:next},value,undefined,key));setUndo(null);setNotice('');if(value)emitStellar(crypto.randomUUID(),[a],'demo',point,title);else setStellar(null)}else quickWrite([a],value,data.date,key,point,title)}
  const rows=(items:Action[])=>items.length?<MasonryGrid className="or-task-list">{items.slice().sort((x,y)=>Number(x.optional)-Number(y.optional)) .map(a=>a.development?<div className="or-task-wrap or-development-row" key={a.id}><button className="or-development-action" onClick={()=>openDomain(a.domain,a.period==='weekly'?'weekly':'daily')}><span>{a.done?'✓':'○'} {a.title}</span><small>{a.done?'已达成':'自动统计 · 前往记录'} ›</small></button></div>:<div className="or-task-wrap" data-priority={actionPriority(a)} data-uniform={true} data-limited={a.period==='limited'||undefined} data-deadline-alert={isDueSoon(a,radarNow)||undefined} data-deadline-band={isDueSoon(a,radarNow)?deadlineBand(a.deadlineMs!-radarNow):undefined} key={a.id}><div className={'or-task'+(a.done?' done':'')+(pendingIds.has(a.id)?' or-local-pending':'')}><GuardedCheck label={a.title} checked={a.done} disabled={!canAct(a)} onChange={(v,el)=>apply([a],v,starPoint(el))}/><span className="or-task-copy"><strong title={a.title} id={a.period==='limited'||canSkipWeekly(a)?'or-limited-title-'+a.id:undefined}>{a.title}</strong><small className="or-task-meta"><b className="or-priority-label">{a.period==='limited'?(data?.games.find(g=>g.game_key===a.game)?.game_name||a.game||'游戏'):priorityLabel(a)}</b>{' · '}{periodLabel[a.period]}{a.period==='limited'&&<span className="or-event-state" data-state={limitedDisplayState(a,radarNow)}>{({ready:'可执行',upcoming:'未开放',verify:'待核验',expired:'已过期',done:'已完成',skipped:'不做'})[limitedDisplayState(a,radarNow)]}</span>}{pendingIds.has(a.id)?' · 待同步':quickIds.has(a.id)?' · 同步中':''}</small>{isDueSoon(a,radarNow)&&<span className="or-deadline-task-tag">临期 · {remainingLabel(a.deadlineMs!-radarNow)}</span>}{!!a.steps?.length&&<small className="or-step-summary">子任务 {a.steps.filter(s=>s.done).length}/{a.steps.length}{a.period==='weekly'?' · 独立勾选':' · 随父任务联动'}</small>}</span>{!!a.steps?.length&&<button className="or-step-toggle" aria-expanded={!!expandedSteps[a.id]} aria-label={'展开子任务：'+a.title} onClick={()=>setExpandedSteps(old=>({...old,[a.id]:!old[a.id]}))}>{expandedSteps[a.id]?'−':'＋'}</button>}<TaskDetails action={a} compact managedChat={!!data?.workspace&&!!resolveChatTarget(a,data.workspace)}/>{(a.period==='limited'||canSkipWeekly(a)&&(page==='games'&&gamePhase==='free'||page==='plan'))&&<div className="or-limited-footer or-inline-skip" title={canSkipWeekly(a)?'本周不做，下周自动恢复':undefined}><GuardedCheck label={canSkipWeekly(a)?'本周不做':'不做'} describedBy={'or-limited-title-'+a.id} caption="不做" checked={!!a.skipped} disabled={!canAct(a)||!demo&&!online} onChange={v=>setLimited(a,v?'SKIP':'NONE')}/></div>}{a.domain!=='游戏'&&data?.workspace&&<ChatLinkControl key={a.sequence?.itemId||a.id} action={a} workspace={data.workspace} disabled={busy||demo||!online||!!query.isError} onSave={async(baseline,patch)=>{await configSaving.mutateAsync({baseline,patch})}}/>}</div>{expandedSteps[a.id]&&a.steps?.map(s=><div className="or-child-wrap" key={s.key}><div className="or-child"><GuardedCheck label={s.title} checked={s.done} disabled={!!a.skipped||!canAct(a)||!demo&&!online} onChange={(v,el)=>applyStep(a,s.key,v,starPoint(el))}/><span title={s.title}>{s.title}</span><TaskDetails action={{...a,title:s.title,note:s.note,url:s.url,links:s.links,period:a.period}} compact/></div></div>)}</div>)}</MasonryGrid>:<p className="or-muted">暂无任务</p>
  const visible=(items:Action[])=>items.filter(a=>(showDone||!isSettled(a)||pendingIds.has(a.id))&&matchesSearch(a))
  const scrollPositions=useRef<Partial<Record<typeof page,number>>>({})
  const searchPositions=useRef<Partial<Record<typeof page,string>>>({})
  const move=(next:OrbitPage,reset=false)=>{
    if(next!=='time'){setTrainingSeed('');setLedgerCategory('body');setLedgerManual(false)}
    if(next==='domains')next='strategy'
    if(isControlPage(next)&&!isControlPage(page))controlOrigin.current=page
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
  // Normal management navigation shares the canonical planning surfaces. Legacy hashes remain readable.
  const openControlRoute=(next:OrbitPage)=>{
    if(next==='projects'||next==='todayPlan'){selectStrategyTab(next==='projects'?'projects':'daily');move('strategy',true);return}
    move(next,true)
  }
  const goBack=(fallback:OrbitPage)=>{
    if(window.history.state?.[routeKey])window.history.back()
    else move(fallback==='domains'?'control':fallback,true)
  }
  const legacy=(path:string)=>import.meta.env.BASE_URL+path
  const radarItems=dueSoonActions(confirmed?.actions.filter(a=>a.domain==='游戏'&&a.tier!==undefined&&a.tier>=1&&a.tier<=4)||[],radarNow)
  const urgent=radarItems
  const openRadar=()=>{if(!detailMode){setDetailMode(true);requestAnimationFrame(()=>requestAnimationFrame(()=>document.getElementById('or-deadline-radar')?.scrollIntoView({block:'start'})));return;}const el=document.getElementById('or-deadline-radar');el?.focus({preventScroll:true});el?.scrollIntoView({block:'start',behavior:'instant'})}
  const fullRingEligible=!demo&&online&&query.isSuccess&&!query.isError&&!query.isFetching&&!busy&&!interrupted.length&&!!confirmed&&confirmed.date===businessDate()&&dialProgress(confirmed).complete&&!!data&&dialProgress(data).complete
  const chronicleStatus=useChronicleCapture(userId,confirmed,!demo&&online&&query.isSuccess&&!query.isError&&!query.isFetching&&!busy&&!pending.length&&!quickWrites.length&&!interrupted.length,query.dataUpdatedAt)
  const openGame=(a:Action)=>{setGamePhase('limited');setTier(a.tier||1);setGameByTier(old=>({...old,[a.tier||1]:a.game||''}));setPeriod('limited');move('games',true)}
  const openDeadline=(a:Action)=>{openGame(a);setSearch(a.title)}
  const quickFleet=(t:number,period:DeckPeriod='daily')=>{setGamePhase(period==='limited'?'limited':'required');setTier(t);setGameByTier(old=>({...old,[t]:''}));setPeriod(period);move('games',true)}
  const openToday=(domain:Domain|'全部',p:PersonalPeriod='daily',optionalOnly=false)=>{setPersonalOptionalOnly(optionalOnly);setFilter(domain);move(p==='weekly'?'plan':'today',true)}
  const openDomain=(domain:Domain|'全部',p:PersonalPeriod='daily',optionalOnly=false)=>{if(!optionalOnly&&domain==='生活'){setHealthPeriod(p);move('personal',true)}else if(!optionalOnly&&domain==='成长'){setStudyPeriod(p);move('study',true)}else if(!optionalOnly&&domain==='事业'){move(confirmed?.development?.recommended==='economy'?'economy':'creative',true)}else openToday(domain,p,optionalOnly)}
  const openPhaseGame=(phase:'required'|'free'|'limited',period:DeckPeriod,t=0,game='')=>{setGamePhase(period==='limited'?'limited':phase);setTier(t);setGameByTier(old=>({...old,[t]:game}));setPeriod(period);move('games',true)}
  const openVentureRecord=(kind:'creator'|'economy',result:boolean)=>{setTrainingSeed((kind==='creator'?'创作':'经济')+(result?'成果｜':'推进｜'));setLedgerCategory(kind);setLedgerManual(result);move('time',true)}
  const openUnified=(row:UnifiedEntry)=>{
    const a=row.action
    if(!a){if(row.nativeId)openNativeTarget('task',row.nativeId,'all');return}
    if(a.aiCollab){move('orbit',true);requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelector('[data-dashboard-ai]')?.scrollIntoView({block:'center'})));return}
    const settled=a.done||a.skipped
    if(a.domain==='游戏'){openPhaseGame(a.period==='limited'?'limited':a.optional?'free':'required',a.period==='weekly'?'weekly':a.period==='limited'?'limited':'daily',a.tier||0,a.game||'');if(settled)setDoneVisibility(old=>({...old,games:true}))}
    else{openDomain(a.domain,a.period==='weekly'?'weekly':'daily',a.optional);if(settled)setDoneVisibility(old=>({...old,orbit:true}))}
    setSearch(a.title)
  }

  const matchesSearch=(a:Action)=>!search.trim()||[a.title,a.note,...(a.links||[]).flatMap(l=>[l.label,l.url]),data?.games.find(g=>g.game_key===a.game)?.game_name,...(a.steps||[]).map(s=>s.title)].join(' ').toLowerCase().includes(search.trim().toLowerCase())
  const decision=confirmed?dashboardDecision(confirmed,radarNow):null
  const receipt=receipts.find(r=>r.id===receiptId)
  const pendingReceipt=quickWrites[quickWrites.length-1]
  const showReceipt=!notice&&(!!pendingReceipt||!!receipt)&&page!=='history'&&editor===null
  const receiptRestore=receipt&&restoreTarget(receipt)
  const receiptPending=!!pendingReceipt
  // Only confirmed action feedback expires; pending sync/errors and the persisted history remain intact.
  useEffect(()=>{
    if(!receiptId||!showReceipt||receiptPending||receiptHover||receiptFocus)return
    const id=receiptId
    const timer=window.setTimeout(()=>{setReceiptId(current=>current===id?null:current);setUndo(null)},3000)
    return()=>window.clearTimeout(timer)
  },[receiptId,showReceipt,receiptPending,receiptHover,receiptFocus])

  return <div className="or-app" data-orbit-surface={page}><header className="or-header"><div className="or-celestial-brand"><span className="or-brand-symbol" aria-hidden="true"><OrbitGlyph name="orbit"/></span><div><small title={'应用版本 '+appRelease}>TASKRING // ORBIT 07</small><h1>{page==='orbit'?'星环指挥中心':page==='economy'?'经济战略':page==='personal'?'个人星域':page==='creative'?'创作事业':page==='study'?'双轨学习':page==='terminal'?'工具终端':page==='today'||page==='plan'?'个人行动':page==='games'?'游戏星域':page==='resources'?'资料库':page==='time'?'时间星环':page==='strategy'?'计划':page==='control'?'管理终端':page==='aiConfig'?'AI 协作管理':page==='studyConfig'?'双轨学习管理':page==='developmentConfig'?'发展轨道配置':page==='manage'?'任务管理':page==='projects'?'项目与单次任务':page==='config'?'配置工作台':page==='todayPlan'?'手动每日计划':page==='chronicle'?'星轨档案':page==='history'?'执行历史':page==='governance'?'数据治理':page==='settings'?'系统设置':page==='gameConfig'?'游戏配置与备份':page==='create'?'新增行动':page==='newTask'?'新增单次任务':page==='newProject'?'新增项目':'领域空间'}</h1></div></div><div className="or-head-actions"><button onClick={()=>move('create',true)} disabled={busy||!demo&&!online}>＋ 新增</button>{!demo&&<button onClick={()=>void query.refetch()} disabled={query.isFetching||!online||busy}>刷新</button>}{demo?<a href={legacy('?orbit=1')}>连接账户</a>:<button onClick={()=>move(appUpdate?'settings':'control',true)} aria-label={appUpdate?'系统设置':'管理终端'} title={appUpdate?'有新版本，进入设置更新':'打开管理终端'}>{appUpdate?'更新':'管理'}</button>}</div></header>
    <div className="or-status" role="status">{demo?'演示模式 · 不连接数据库':!online?'离线 · '+(baseData?'本地快照':'无可用快照'):query.isError?'读取失败 · 请刷新':quickWrites.length?'同步中 · '+quickWrites.length+' 项':query.isFetching?'读取中':data?'已读取共享工作区':'连接工作区中'}<span className="or-status-tail">{data?.date||''} · JST</span></div>
    {page!=='time'&&<LedgerIndicator key={userId} uid={userId} demo={demo} onOpen={()=>move('time',true)}/>}
    {!demo&&query.isError&&<p className="or-error">无法读取工作区。{query.data?'当前显示上次读取的快照，写入已禁用。':''} {workspaceError(query.error)}</p>}
    <DailyRingMoment uid={userId} date={confirmed?.date||''} eligible={fullRingEligible&&!pending.length&&!quickWrites.length&&chronicleStatus==='saved'}/>
    {confirmed&&<RankMoment uid={userId} date={confirmed.date} rank={ascensionProgress(confirmed).rank} eligible={fullRingEligible&&!pending.length&&!quickWrites.length&&chronicleStatus==='saved'}/>}
    {stellar&&<StellarFeedback key={stellar.id} pulse={stellar}/>}
    {notice&&<div className={'or-toast'+(toastCollapsed&&undo?' or-toast-minimized':'')} role="status"><span>{toastCollapsed&&undo?'可撤销上次操作':notice}</span>{undo&&<button onClick={restoreUndo} disabled={undo.date!==data?.date||!undo.actions.length||!undo.actions.every(canAct)}>撤销</button>}<button aria-label="关闭提示" onClick={()=>{setNotice('');setUndo(null)}}>×</button></div>}
    {interrupted.length>0&&<section className="or-pending" aria-label="在线操作恢复"><div className="or-section-head"><h2>未确认操作 · {interrupted.length}</h2><button disabled={!online||busy} onClick={()=>recoverMutation.mutate()}>{recoverMutation.isPending?'核对中…':'核对并恢复'}</button></div><p className="or-muted">先核对云端状态；跨业务日或发生冲突时不会覆盖。无需重复勾选。</p>{interrupted.map(p=><div key={p.id} className="or-pending-row"><span><strong>{p.title}</strong><small>{p.date} · {p.value?'完成':'撤销完成'} · {recoveryBlocked[p.id]||'结果未确认'}</small></span><button disabled={busy} onClick={()=>dismissRecovery(p)}>移除记录</button></div>)}</section>}
    {pending.length>0&&<section className="or-pending" aria-label="待同步操作"><div className="or-section-head"><h2>待同步 · {pending.length}</h2><button disabled={!online||busy} onClick={()=>syncNow()}>{reconciliation.isPending?'同步中…':'同步并核对'}</button></div><p className="or-muted">离线勾选仅代表本地状态；跨日或云端冲突不会自动覆盖。</p>{pending.map(p=><div key={p.id} className="or-pending-row"><span><strong>{p.title}</strong><small>{p.date} · {p.value?'完成':'撤销完成'} · {blocked[p.id]||'尚未同步'}</small></span><button disabled={busy} onClick={()=>cancelPending(p)}>撤回本地</button></div>)}</section>}
    {!demo&&!online&&baseData&&baseData.date!==businessDate()&&<p className="or-error">快照属于旧业务日。仅可查看，连接后才能执行新任务。</p>}
    {editor!==null&&<OrbitTools mode="editor" data={data?{...data,workspace:editorBaseline}:undefined} taskId={editor==='new'||editor==='new-ai'?null:editor} createAi={editor==='new-ai'} busy={busy} onClose={()=>setEditor(null)} onSave={draft=>{if(demo){setSample(s=>({...s,actions:[...s.actions,{id:'demo-'+crypto.randomUUID(),title:draft.title,domain:draft.domain,period:draft.mode==='weekly'?'weekly':'daily',required:!draft.ai&&!draft.optional&&draft.mode!=='weekly',aiCollab:!!draft.ai,optional:draft.optional,done:false}]}));setEditor(null);setNotice('演示任务已添加')}else editing.mutate({draft,id:editor==='new'||editor==='new-ai'?null:editor})}}/>}
    {showReceipt&&<aside className="or-action-receipt" role="status" aria-label="最近任务操作" onPointerEnter={e=>{if(e.pointerType==='mouse')setReceiptHover(true)}} onPointerLeave={()=>setReceiptHover(false)} onFocusCapture={()=>setReceiptFocus(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setReceiptFocus(false)}}><div className="or-receipt-copy"><small>{pendingReceipt?'正在同步':receipt?.verb}</small><strong>{pendingReceipt?(pendingReceipt.actions.length===1?(pendingReceipt.stepKey?pendingReceipt.actions[0].steps?.find(s=>s.key===pendingReceipt.stepKey)?.title||pendingReceipt.actions[0].title:pendingReceipt.actions[0].title):pendingReceipt.actions.length+' 项任务'):receipt?.title}</strong></div>{receiptRestore&&<button disabled={busy||!receiptRestore.actions.every(canAct)||!demo&&!online} onClick={()=>restoreRecent(receipt!)}>撤销</button>}<button aria-label="最近操作历史" onClick={()=>move('history')}>记录</button><button aria-label="关闭操作提示" onClick={()=>{setReceiptId(null);setUndo(null)}}>×</button></aside>}
    <main className={"or-main"+(page==='orbit'?(detailMode?' or-command-center':' or-overview-main'):isControlPage(page)&&page!=='time'?' or-control-layout':'')} data-orbit-expanded={page==='orbit'&&detailMode&&!compact||undefined}>
    {isControlPage(page)&&page!=='time'&&<ControlNav page={page} open={openControlRoute} exit={()=>move(controlOrigin.current)}/>}
    {page==='control'&&<ControlHome data={data} demo={demo} online={online} failed={!!query.isError} open={openControlRoute} newTask={()=>openEditor('new')}/>}
    {page==='developmentConfig'&&<DevelopmentConfig demo={demo} workspace={data?.workspace} disabled={!online||busy||!!query.isError} onSave={async(baseline,patch)=>{await configSaving.mutateAsync({baseline,patch})}}/>}
    {page==='studyConfig'&&<StudyConfig demo={demo} workspace={data?.workspace} disabled={demo||!online||busy||!!query.isError} onSave={async(baseline,patch)=>{await configSaving.mutateAsync({baseline,patch})}}/>}
    {page==='orbit'&&data&&confirmed&&!detailMode&&<CommandOverview data={confirmed} now={radarNow} pending={pending.length} dial={<StarDial data={confirmed} compact uid={userId} demo={demo} pending={pending.length+quickWrites.length+interrupted.length} urgent={urgent.length} onDeadline={openRadar} onToday={openDomain} onGame={quickFleet} onTime={()=>move('time',true)}/>} ai={<Dashboard aiOnly now={radarNow} data={confirmed} onToday={openDomain} onGame={quickFleet} onPhaseGame={openPhaseGame} canAiAct={canAct} onAiToggle={(a,v,el)=>apply([a],v,starPoint(el))}/>} urgent={radarItems} onOpen={p=>move(p,true)} onToday={openDomain} onGame={openPhaseGame} onDeadline={openDeadline} onDetails={()=>setDetailMode(true)} chronicleStatus={chronicleStatus}/>}
    {page==='orbit'&&data&&confirmed&&detailMode&&<>
     <section className="or-hero or-command-hero">
      <div className="or-command-hero-head"><button className="or-overview-return" onClick={()=>setDetailMode(false)}>‹ 今日总览</button><button aria-label={compact?'展开星环':'收起星环'} onClick={()=>setCompact(!compact)}>{compact?'展开星环':'收起星环'}</button></div>
      <div className={'or-command-core or-hud-console'+(compact?'':' or-hud-console-expanded')}>
       <StarDial data={confirmed} compact={compact} uid={userId} demo={demo} pending={pending.length+quickWrites.length+interrupted.length} urgent={urgent.length} onDeadline={openRadar} onToday={openDomain} onGame={quickFleet} onTime={()=>move('time',true)}/>
       {compact&&decision&&<div className="or-daily-decision" data-clear={decision.kind==='clear'||undefined}><small>今日执行建议</small><strong>{decision.kind==='clear'?'今日必要日常完成':decision.kind.startsWith('weekly')?'本周必要周常待收尾':'继续主轨行动'}</strong><p>{decision.kind==='clear'?'周常独立安排；限时活动按截止时间自主选择。':decision.kind.startsWith('weekly')?'本周循环即将刷新，先检查未完成的必要周常。':'优先完成必要日常；周常按周期安排。'}</p><button onClick={()=>decision.kind==='personal'?openToday('全部'):decision.kind==='games'?openPhaseGame('required','daily'):decision.kind==='weekly-personal'?openToday('全部','weekly'):decision.kind==='weekly-games'?openPhaseGame('required','weekly'):openPhaseGame('free','daily')}>{decision.kind==='personal'?'查看个人行动':decision.kind==='games'?'进入主轨行动':decision.kind.startsWith('weekly')?'查看必要周常':'进入自由航行'} ›</button></div>}
      </div>
     {!compact&&<div className="or-command-intel-panel or-panel"><OrbitIntelligence data={confirmed} now={radarNow} pending={pending.length+quickWrites.length+interrupted.length} onToday={openDomain} onPhaseGame={openPhaseGame}/></div>}
      {pending.length>0&&<small className="or-pending-text">{pending.length} 项待同步，未计入云端完成度</small>}

     </section>
     <div className="or-queue or-dashboard-stack"><Dashboard radar={<DeadlineRadar data={confirmed} items={radarItems} now={radarNow} onOpen={openDeadline}/>} now={radarNow} data={confirmed} onToday={openDomain} onGame={quickFleet} onPhaseGame={openPhaseGame} canAiAct={canAct} onAiToggle={(a,v,el)=>apply([a],v,starPoint(el))}/><StrategyBrief summary={strategy.summary} open={()=>{selectStrategyTab('overview');move('strategy',true)}}/><button className="or-strategy-brief" onClick={()=>{selectStrategyTab('all');move('strategy',true)}}><OrbitGlyph name="task"/><span><strong>统一任务总览</strong><small>全部当前任务 · 按来源与状态筛选</small></span><span>›</span></button></div>
    </>}
    {(['personal','economy','creative'] as OrbitPage[]).includes(page)&&<SectorNav page={page} open={p=>move(p,true)}/>}
    {page==='terminal'&&<TerminalHome open={p=>{if(p==='strategy')selectStrategyTab('overview');move(p,true)}}/>}
    {page==='study'&&data&&confirmed&&<AcademyPage data={data} confirmed={confirmed} rows={rows} showDone={showDone} onShowDone={setShowDone} visible={items=>workspaceVisible(items,showDone,pendingIds)} period={studyPeriod} onPeriod={setStudyPeriod} onConfig={()=>move('studyConfig',true)}/>}
    {page==='creative'&&<><VentureProgress progress={confirmed?.development} kind="creator" onRecord={openVentureRecord}/><CreativePage data={confirmed}/></>}
    {page==='economy'&&<><VentureProgress progress={confirmed?.development} kind="economy" onRecord={openVentureRecord}/><EconomyPage uid={userId} data={confirmed} demo={demo} online={online} onProject={id=>{openNativeTarget('project',id,'projects');move('strategy',true)}} onBack={()=>move('personal',true)}/></>}
    {page==='personal'&&data&&confirmed&&<PersonalOrbit data={data} confirmed={confirmed} rows={rows} showDone={showDone} onShowDone={setShowDone} visible={items=>workspaceVisible(items,showDone,pendingIds)} period={healthPeriod} onPeriod={setHealthPeriod} onStartTraining={title=>{setTrainingSeed(title);setLedgerCategory('body');setLedgerManual(false);move('time',true)}} onRecovery={rest=>{if(!demo&&confirmed.date===businessDate()&&online&&!busy)recoverySaving.mutate({date:confirmed.date,rest})}} canRecord={!busy&&(demo||online&&!query.isError)} onRecord={async draft=>{if(demo){const log=buildTimeLog(draft);setSample(s=>({...s,logs:[...(s.logs||[]).filter(l=>l.id!==log.id),log]}));return true}try{await timeSaving.mutateAsync(draft);return true}catch{return false}}} onTime={()=>move('time',true)}/>}
    {(page==='today'||page==='plan')&&data&&confirmed&&<PersonalOpsPanel onPersonal={()=>move('personal',true)} key={page} optionalOnly={personalOptionalOnly} onOptionalOnly={setPersonalOptionalOnly} data={data} confirmed={confirmed} period={page==='plan'?'weekly':'daily'} domain={filter} onPeriod={p=>move(p==='weekly'?'plan':'today',true)} onDomain={setFilter} showDone={showDone} onShowDone={setShowDone} search={search} onSearch={setSearch} matches={matchesSearch} visible={visible} rows={rows}/>}
    {page==='games'&&data&&confirmed&&<GameOpsPanel phase={gamePhase} onPhase={v=>{setGamePhase(v);setGameByTier(old=>({...old,0:''}))}} now={radarNow} data={data} confirmed={confirmed} tier={tier} game={game} period={period} search={search} showDone={showDone} onTier={setTier} onGame={setGame} onPeriod={setPeriod} onSearch={setSearch} onShowDone={setShowDone} onConfig={()=>move('gameConfig')} matches={matchesSearch} visible={visible} canAct={canAct} apply={apply} rows={rows}/>}
    {page==='create'&&<section className="or-queue"><button onClick={()=>goBack('orbit')}>‹ 返回</button><div className="or-panel or-create-menu"><h2>选择新增类型</h2><button disabled={busy||!demo&&(!data?.workspace||!online)} onClick={()=>openEditor('new')}><strong>循环任务</strong><small>每日、指定星期、每周 · 与 Classic 共用</small></button><button disabled={!demo&&!online} onClick={()=>move('newTask',true)}><strong>单次任务</strong><small>期限、优先级、预计耗时 · 手动计划</small></button><button disabled={!demo&&!online} onClick={()=>move('newProject',true)}><strong>项目</strong><small>目标日期、关联任务、阶段管理</small></button><button onClick={()=>move('time',true)}><strong>时间记录</strong><small>开始计时或手动补记</small></button></div></section>}
    {page==='strategy'&&<StrategyCenter tab={strategyTab} setTab={selectStrategyTab} openTarget={(kind,id)=>openNativeTarget(kind,id,strategyTab)} summary={strategy.summary} failed={strategy.failed} online={online} demo={demo} day={strategy.day} refresh={strategy.refresh} openControl={()=>move('control',true)} newItem={()=>move('create',true)} content={strategyTab==='all'?<UnifiedTaskView data={data} summary={strategy.summary} now={radarNow} open={openUnified} filters={unifiedFilters} onFilters={setUnifiedFilters}/>:demo?<p className="or-muted">真实账号中可创建、编辑项目和任务。</p>:strategyTab==='daily'?<section className="or-native"><TodayPage localized userId={userId} online={online} planningTimeZone="Asia/Tokyo" offlineRepository={nativeSync.offlineRepository} syncNow={nativeSync.syncNow}/></section>:<section className="or-native">{nativeTarget&&<button className="or-section-back" onClick={()=>selectStrategyTab(nativeTarget.origin)}>‹ 返回原视图</button>}<TasksPage localized fixedSurface key={strategyTab+'-'+(nativeTarget?.id||'')} initialTargetId={nativeTarget?.id} initialSurface={strategyTab==='projects'?'projects':'tasks'} userId={userId} online={online}/></section>}/>}
    {page==='resources'&&<section className="or-queue or-resource-deck"><div className="or-resource-toolbar"><button onClick={()=>move('config')}>⚙ 配置资料</button></div><OrbitTools key="resources" mode="resources" data={data} busy={busy}/></section>}
    {(page==='time'||page==='manage'||page==='aiConfig')&&<section className={'or-queue'+(page==='time'?' or-time-deck':'')}><button className="or-section-back" onClick={()=>goBack('domains')}>‹ 返回</button>{(page==='manage'||page==='aiConfig')&&<button onClick={()=>move('config')}>打开配置工作台 →</button>}{page==='time'&&<LedgerControls initialTitle={trainingSeed} initialCategory={trainingSeed?ledgerCategory:'life'} initialManual={ledgerManual} uid={userId} data={data} demo={demo} online={demo||online} busy={busy} onSave={async draft=>{if(demo){const log=buildTimeLog(draft);setSample(s=>({...s,logs:[...(s.logs||[]).filter(l=>l.id!==log.id),log]}));return true}try{await timeSaving.mutateAsync(draft);return true}catch{return false}}}/>}<OrbitTools key={page} mode={page==='time'?'time':'manage'} initialAiOnly={page==='aiConfig'} data={data} busy={busy} onEdit={openEditor} onCreateTask={ai=>openEditor(ai?'new-ai':'new')} canEditTasks={demo||online&&!!query.data&&!query.isError} onToggleTask={!demo?async(id,enabled)=>{if(!data?.workspace||!online||query.isError)throw new Error('请联网刷新后重试');await configSaving.mutateAsync({baseline:data.workspace,patch:{version:1,operations:[{type:'task',id,set:{enabled}}]}})}:undefined} canEditTime={demo||online&&!!query.data&&!query.isError} onChangeLog={async change=>{if(demo){planTimeChange({revision:sample.revision,time_logs:sample.logs},change);setSample(s=>({...s,logs:[...(s.logs||[]).filter(l=>l.id!==change.original.id),...(change.replacement?[change.replacement]:[])]}));setNotice('演示账本已更新');return}if(!online||!query.data||query.isError)throw new Error('请联网刷新后重试');await timeChanging.mutateAsync(change)}}/></section>}
    {page==='gameConfig'&&<section className="or-queue"><button onClick={()=>goBack('domains')}>‹ 返回</button><GameConfigPanel uid={userId} online={online} demo={demo} busy={busy} phaseSettings={data?.workspace?.configuration.settings} onGovernance={()=>move('governance',true)}/></section>}
    {page==='config'&&<section className="or-queue"><button onClick={()=>goBack('domains')}>‹ 返回</button><ConfigWorkbench workspace={data?.workspace} busy={busy} online={!demo&&online} onSave={async(baseline,patch)=>{await configSaving.mutateAsync({baseline,patch})}}/></section>}
    {(page==='projects'||page==='newTask'||page==='newProject')&&<section className="or-queue or-native"><button onClick={()=>goBack(page==='projects'?'domains':'create')}>‹ 返回</button>{demo?<p className="or-muted">真实账号中可创建单次任务、设定期限及维护项目。演示模式不连接生产数据库。</p>:<TasksPage localized key={page} userId={userId} online={online} initialCreate={page==='newTask'?'task':page==='newProject'?'project':undefined}/>}<button onClick={()=>openControlRoute('todayPlan')}>手动每日计划与执行 →</button><p className="or-muted">项目任务使用原有手动任务引擎，当前与 Classic 循环任务独立统计；没有 AI 自动规划。</p></section>}
    {page==='todayPlan'&&<section className="or-queue or-native"><button onClick={()=>goBack('domains')}>‹ 返回</button>{demo?<p className="or-muted">登录后可手动安排原生单次任务；不会调用 AI 自动规划。</p>:<TodayPage localized userId={userId} online={online} planningTimeZone="Asia/Tokyo" offlineRepository={nativeSync.offlineRepository} syncNow={nativeSync.syncNow}/>}</section>}
    {page==='chronicle'&&<ChroniclePage uid={userId} data={confirmed} demo={demo} online={online} onBack={()=>move('orbit',true)}/>}
    {page==='history'&&<section className="or-queue or-native"><button onClick={()=>goBack('domains')}>‹ 返回</button><section className="or-panel or-recent-actions" aria-label="最近任务操作记录"><div className="or-section-head"><h2>最近任务操作</h2><small>本机 · 最近40条</small></div>{!receipts.length&&<p className="or-muted">暂无操作记录。</p>}{receipts.map(r=>{const target=restoreTarget(r);return <div className="or-recent-row" key={r.id}><div><strong>{r.title}</strong><small>{r.verb} · {new Date(r.at).toLocaleString('zh-CN',{timeZone:'Asia/Tokyo',hour12:false})} JST</small></div>{target?<button disabled={busy||!target.actions.every(canAct)||!demo&&!online} onClick={()=>restoreRecent(r)}>恢复</button>:<small>仅记录</small>}</div>})}<p className="or-muted">只恢复本业务日内、状态未被后续操作改变且可安全反向执行的记录。</p></section>{demo?<p className="or-muted">登录后查看实际执行历史。</p>:<HistoryPage userId={userId} online={online} offlineRepository={nativeSync.offlineRepository} syncNow={nativeSync.syncNow} showCalibration={false}/>}</section>}
    {page==='governance'&&<GovernancePanel uid={userId} data={data} online={online&&!query.isError} demo={demo} busy={busy}/>}
    {page==='settings'&&<section className="or-queue or-native"><button onClick={()=>goBack('domains')}>‹ 返回</button><div className="or-panel"><h2>TaskRing ORBIT</h2><p>AI 智能规划默认停用。原管理引擎与代码保留。</p><a href={legacy('inbox')}>收件箱（兼容入口） →</a><a href={legacy('today')}>原管理终端（兼容入口） →</a><a href="https://inertia77.github.io/task-ring/">Classic 备用端 →</a><a href={legacy('?orbit=demo')}>演示模式 →</a></div>{!demo&&onSignOut&&<SettingsPage userId={userId} online={online} supabaseHealth={online?'online':'offline'} busy={busy||pending.length>0||interrupted.length>0} authErrorMessage={null} offlineRepository={nativeSync.offlineRepository} syncNow={nativeSync.syncNow} onSignOut={()=>{try{clearSnapshot(userId)}catch{/* storage unavailable */}onSignOut()}}/>}</section>}
    </main><nav className="or-nav" aria-label="主导航">{([{p:'orbit',t:'星环',i:'orbit'},{p:'personal',t:'个人',i:'life'},{p:'study',t:'学习',i:'study'},{p:'games',t:'游戏',i:'games'},{p:'terminal',t:'终端',i:'domains'}] as const).map(n=><button key={n.p} aria-label={n.t} aria-current={page===n.p||n.p==='personal'&&['today','plan','economy','creative'].includes(page)||n.p==='study'&&page==='studyConfig'||n.p==='orbit'&&page==='chronicle'||n.p==='terminal'&&!['orbit','chronicle','personal','economy','creative','today','plan','study','studyConfig','games'].includes(page)?'page':undefined} onClick={()=>{if(n.p==='orbit'&&page==='orbit')setDetailMode(false);move(n.p,true)}}><OrbitGlyph name={n.i}/><span>{n.t}</span></button>)}</nav></div>
}

// Only the current learning subject gets a compact editor; all its nodes share one registry entry.
