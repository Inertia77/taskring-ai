import {primaryWeightsForDate,type PrimaryWeightPolicy} from './primaryWeightModel'
import type {DevelopmentPolicy} from './developmentPolicy'
import {developmentProgress,developmentActions,recoveryKey,type DevelopmentProgress} from './developmentModel'
import {opsChange,opsReadback,opsRow,newOpsChange,opsGameCode,isDuplicateOps,type NewOpsIdentity,type OpsRow,type OpsDraft} from './opsConfigModel'
import type { SupabaseClient } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabaseClient'
import {resolveOpsTiming,formatOpsDeadline} from './opsTiming'
import {limitedOutcome,limitedOutcomePatch,canSkipWeekly,weeklySkipKey,type LimitedOutcome} from './limitedOutcome'
import {safeTaskUrl,taskLinks,type TaskLink} from './taskDetailsModel'
import {chatLinkChange,validAiChatUrl,type ChatTarget,type ChatHistory} from './chatLinkModel'
export {validAiChatUrl} from './chatLinkModel'
import { applyConfigPatch,canonicalConfig } from './configPatch'
import {isRequiredRoutineTier,routineRequired,routinePhaseKey,seatError,phaseMembership,type PhaseSettings,policyChange,routineChange,routineEqual,newPolicyChange,newRoutineChange,type NewGame,type GameConfig,type GamePolicy,type GameRoutine,type RoutineEdit} from './gameConfigModel'

export type Domain = '事务' | '成长' | '游戏' | '生活' | '事业'
type Meta = {value: string; updatedAt?: string; deviceId?: string; sequence?: {itemId: string; date: string}}
type Execution = {time_logs?:TimeLog[];time_logs_deleted?:Record<string,string>;revision: number; state_meta: Record<string, Meta>; states?: Record<string,string>}
export type LegacyTask = {id:string; code:string; title:string; note?:string; ai_chat_url?:string; ai_archive_url?:string; ai_chat_history?:{url:string;replaced_at:string}[]; ai_enabled?:boolean; core?:boolean; important?:boolean; enabled?:boolean; optional?:boolean; days?:number[]; plan_mode?:string; weekly_lane?:string; steps?:{id:string;code:string;title?:string;enabled?:boolean;url?:string;note?:string}[]; time_category?:string; nextSchedule?:unknown; url?:string}
type Track = {items:{id:string;title:string;enabled?:boolean;url?:string;subjectCode?:string}[]; paused?:boolean; end?:string}
export type TimeLog = {id:string;title:string;category:string;started_at:string;ended_at:string;duration_minutes:number;duration_seconds?:number;kind?:string;task_id?:string;task_code?:string;cycle?:string;day_id?:number;source?:string;status?:string}
type RefGroup={id:string;title:string;enabled?:boolean;items?:{id:string;title:string;url?:string;note?:string;enabled?:boolean;ai_chat_history?:ChatHistory}[]}
type FitnessItem={active_from?:string;ai_chat_url?:string;ai_chat_history?:ChatHistory;id:string;title:string;enabled?:boolean;optional?:boolean;kindOfContent?:string;note?:string;url?:string}
export type Config = {primaryWeightPolicies?:PrimaryWeightPolicy[];developmentPolicies?:DevelopmentPolicy[];settings?:PhaseSettings;tasks?:LegacyTask[]; sequences?:Record<string,Track>;fitness?:{sections?:{id:string;name:string;enabled?:boolean}[];days?:Record<string,Record<string,FitnessItem[]>>};refs?:RefGroup[];retired_task_codes?:string[];updatedAt?:string}
export type Workspace = {configuration:Config;config_revision:number}
type Routine = {note?:string|null;game_key:string; board:string; task_key:string; title:string; enabled:boolean; lane:string; active_from:string|null; active_until:string|null; archived_at:string|null; sort_order:number; url:string|null}
type Policy = {game_key:string;game_name:string;play_tier:number;sort_order:number}
type Ops = {id:string;game:string;task_name:string;user_action:string;archived_at:string|null;updated_at:string;open_at:string|null;open_date:string|null;deadline_at:string|null;deadline_date:string|null;claim_end_at:string|null;gameplay_end_at:string|null;lifecycle_status:string;verification:string;source_url:string|null}
export type Action = {development?:boolean;chatTarget?:ChatTarget;id:string;title:string;aiCollab?:boolean;domain:Domain;period:'daily'|'weekly'|'limited'|'sequence';required:boolean;optional:boolean;phaseKey?:string;phaseKind?:'routine'|'limited';core?:boolean;important?:boolean;links?:TaskLink[];done:boolean;skipped?:boolean;game?:string;tier?:number;lane?:string;note?:string;url?:string;keys?:string[];sequence?:{itemId:string;date:string};ops?:Ops;planned?:boolean;planKey?:string;definitionId?:string;disabled?:boolean;stateStamp?:string;configRevision?:number;openMs?:number;deadlineMs?:number;deadlineDateOnly?:boolean;opsState?:'ready'|'upcoming'|'verify'|'expired'|'done'|'skipped';opsReadyState?:'ready'|'upcoming'|'verify'|'expired';steps?:{key:string;title:string;done:boolean;note?:string;url?:string;links?:TaskLink[]}[];stepStamp?:string}
export type OrbitData = {primaryWeightPolicy?:PrimaryWeightPolicy;development?:DevelopmentProgress;actions:Action[];games:Policy[];date:string;revision:number;workspace?:Workspace;logs?:TimeLog[];refs?:RefGroup[]}
const PREFIX='taskring_github_v2_'
const aliases:Record<string,string>={ZZZ:'zzz',WUWA:'wuwa',NTE:'nte',HSR:'hsr',ONMYOJI:'onmyoji',ENF:'endfield',WWM:'wwm'}
export function businessDate(now=Date.now()){return new Date(now+5*3600000).toISOString().slice(0,10)}
export function weekDate(day:string){const d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10)}
export function routineKey(board:string,game:string,key:string,date:string){return PREFIX+'gqv4_'+board+'_'+(board==='weekly'?weekDate(date):date)+'_'+game+'_'+key}
// Academy links are maintained once per subject in the editable reference registry.
// Keep the sequence URL as a compatibility fallback for existing clients/configurations.
function academyLinks(config:Config,item:Track['items'][number]):TaskLink[]{
  const refs=(config.refs||[]).filter(g=>g.id.startsWith('ref-group-academy-')).flatMap(g=>g.items||[]).filter(r=>r.enabled!==false)
  const code=item.subjectCode||refs.find(r=>r.id.endsWith('-notion')&&r.url===item.url)?.id.match(/^academy-([A-Z]+)-notion$/)?.[1]
  if(!code)return []
  return ([['chat','授课 Chat'],['notion','知识档案'],['drive','课程大纲']] as const).flatMap(([kind,label])=>{
    const raw=refs.find(r=>r.id==='academy-'+code+'-'+kind)?.url
    const url=raw?safeTaskUrl(raw):null
    return url?[{label,url}]:[]
  })
}
export function projectOrbit(config:Config, execution:Execution, routines:Routine[], games:Policy[], ops:Ops[], now=Date.now()):OrbitData {
  const date=businessDate(now),week=weekDate(date),day=new Date(date+'T00:00:00Z').getUTCDay()
  const meta=execution.state_meta||{},done=(key:string)=>meta[key]?meta[key].value==='1':execution.states?.[key]==='1'
  const actions:Action[]=[]
  for(const t of config.tasks||[]){
    if(t.enabled===false||!t.code||t.nextSchedule)continue
    const weekly=t.plan_mode==='weekly', key=PREFIX+week+'_'+t.code+(weekly?'_next_week_done':'_d'+day)
    if(!weekly&&(!t.days?.includes(day)||done(PREFIX+week+'_'+t.code+'_x'+day)))continue
    const domain:Domain=t.time_category==='body'||t.time_category==='life'?'生活':['language','science','creator','it_ai'].includes(t.time_category||'')?'成长':'事务'
    const steps=(t.steps||[]).filter(s=>s.enabled!==false).map(s=>{const key=PREFIX+week+'_'+t.code+'_'+(s.code||s.id)+(weekly?'_w':'_d'+day);return {key,title:s.title||s.id,done:done(key),note:s.note,url:s.url,links:taskLinks(s)}})
    actions.push({id:key,title:t.title,domain,period:weekly?'weekly':'daily',lane:weekly?(t.optional?'optional':['sprint','steady','wait'].includes(t.weekly_lane||'')?t.weekly_lane:'steady'):undefined,...(t.ai_enabled===true?{aiCollab:true}:{}),required:!weekly&&!t.optional&&t.ai_enabled!==true,optional:!!t.optional,done:done(key),...(weekly&&t.optional&&t.ai_enabled!==true?{skipped:!done(key)&&done(weeklySkipKey(key))}:{}),keys:weekly?[key]:[key,...steps.map(s=>s.key)],steps,url:t.url,note:t.note,links:taskLinks(t),core:t.core,important:t.important,definitionId:t.id,chatTarget:{kind:'task',id:t.id},planKey:weekly?PREFIX+week+'_'+t.code+'_next_plan_'+date:undefined,planned:weekly&&done(PREFIX+week+'_'+t.code+'_next_plan_'+date)})
  }
  for(const section of config.fitness?.sections||[]){
    if(section.enabled===false)continue
    for(const item of config.fitness?.days?.[String(day)]?.[section.id]||[]){
      if(item.enabled===false||!item.id||(item.active_from&&item.active_from>date)||['indicator','reference','record'].includes(item.kindOfContent||''))continue
      const key=PREFIX+week+'_fitness_d'+day+'_'+section.id+'_'+item.id
      actions.push({id:key,title:item.title,domain:'生活',period:'daily',required:!item.optional,optional:!!item.optional,done:done(key),keys:[key],note:section.name+(item.note?' · '+item.note:''),url:item.url,links:taskLinks(item),chatTarget:{kind:'fitness',id:item.id,day,section:section.id}})
    }
  }
  for(const [track,definition] of Object.entries(config.sequences||{})){
    if(!['LANGUAGE','KNOWLEDGE'].includes(track)||!definition?.items)continue
    const prefix=PREFIX+'next_sequence_'+track+'_'
    const events=Object.entries(meta).flatMap(([key,r])=>key.startsWith(prefix)&&r.value==='1'&&r.sequence&&/^\d+$/.test(key.slice(prefix.length))&&r.sequence.date<=date?[{ordinal:Number(key.slice(prefix.length)),...r.sequence}]:[]).sort((a,b)=>a.ordinal-b.ordinal||a.date.localeCompare(b.date)||a.itemId.localeCompare(b.itemId))
    const accepted:typeof events=[]
    for(const e of events)if(e.ordinal===accepted.length&&(!accepted.length||e.date>accepted[accepted.length-1].date))accepted.push(e)
    const last=accepted[accepted.length-1],today=last?.date===date,items=definition.items.filter(i=>i.enabled!==false),used=new Set(accepted.map(e=>e.itemId))
    const index=last?definition.items.findIndex(i=>i.id===last.itemId):-1
    const item=today?(definition.items.find(i=>i.id===last.itemId)||{id:last.itemId,title:'已移除的学习项',url:undefined}):definition.paused?null:definition.items.slice(index+1).find(i=>i.enabled!==false&&(definition.end==='loop'||!used.has(i.id)))||(definition.end==='loop'?items[0]:items.find(i=>!used.has(i.id)))
    if(!item)continue
    const key=prefix+(today?last.ordinal:accepted.length)
    actions.push({id:key,title:(track==='LANGUAGE'?'语言':'知识')+' · '+item.title,domain:'成长',period:'sequence',required:true,optional:false,done:today,keys:[key],sequence:{itemId:item.id,date},url:item.url,links:academyLinks(config,item)})
  }
  for(const r of routines){
    const game=games.find(g=>g.game_key===r.game_key)
    if(!game||game.play_tier>3||!r.enabled||r.archived_at||!['daily','weekly'].includes(r.board)||(r.active_from&&r.active_from>date)||(r.active_until&&r.active_until<date))continue
    const key=routineKey(r.board,r.game_key,r.task_key,date),optional=!routineRequired(game.play_tier,r.lane,routinePhaseKey(r.game_key,r.board,r.task_key),config.settings)
    actions.push({id:key,title:r.title,domain:'游戏',period:r.board==='daily'?'daily':'weekly',required:r.board==='daily'&&!optional,optional,phaseKey:game.play_tier===3&&r.lane!=='optional'?routinePhaseKey(r.game_key,r.board,r.task_key):undefined,phaseKind:game.play_tier===3&&r.lane!=='optional'?'routine':undefined,done:done(key),...(r.board==='weekly'&&optional?{skipped:!done(key)&&done(weeklySkipKey(key))}:{}),game:r.game_key,tier:game.play_tier,lane:r.lane,keys:[key],url:r.url||undefined,note:r.note||undefined,links:taskLinks(r)})
  }
  const jst=businessDate(now)
  for(const o of ops){
    const game=games.find(g=>g.game_key===(aliases[o.game.toUpperCase()]||o.game.toLowerCase()))
    if(!game||game.play_tier===5)continue
    const completed=o.user_action==='DONE',skipped=o.user_action==='SKIP',fresh=(completed||skipped)&&!!o.archived_at&&Date.parse(o.archived_at)>=Date.parse(jst+'T00:00:00+09:00')
    if(o.archived_at&&!fresh)continue
    const timing=resolveOpsTiming(o,now,false),ready=timing.state as NonNullable<Action['opsReadyState']>,opsState=completed?'done':skipped?'skipped':ready
    actions.push({id:o.id,title:o.task_name,domain:'游戏',period:'limited',required:false,optional:true,done:completed,skipped,game:game.game_key,tier:game.play_tier,note:({ready:'',done:'已完成 · ',skipped:'不做 · ',upcoming:'未开放 · ',verify:'待核验 · ',expired:'已过期 · '}[opsState])+formatOpsDeadline(timing.deadlineMs,timing.dateOnly)+timing.timeHint,url:o.source_url||undefined,openMs:timing.openMs,deadlineMs:timing.deadlineMs,deadlineDateOnly:timing.dateOnly,ops:o,opsState,opsReadyState:ready,disabled:!completed&&!skipped&&ready!=='ready'})
  }
  for(const a of actions)if(a.keys?.length){const stamp=(keys:string[])=>canonicalConfig(keys.map(key=>({key,value:done(key),meta:meta[key]??null})));a.stateStamp=stamp(canSkipWeekly(a)?[...a.keys,weeklySkipKey(a.id)]:a.keys);if(a.steps?.length)a.stepStamp=stamp([a.id,...a.steps.map(s=>s.key)])}
  return {actions,logs:(execution.time_logs||[]).filter(l=>!execution.time_logs_deleted?.[l.id]),refs:(config.refs||[]).filter(g=>g.enabled!==false&&!g.id.startsWith('ref-group-academy-')),games:games.slice().sort((a,b)=>a.play_tier-b.play_tier||a.sort_order-b.sort_order),date,revision:execution.revision}
}
function client(){if(!supabase)throw new Error('Supabase 尚未配置');return supabase as unknown as SupabaseClient}
async function owner(uid:string){const {data,error}=await client().auth.getUser();if(error||data.user?.id!==uid)throw new Error('账号已变化，请重新登录')}
async function rpc<T>(name:string,args:Record<string,unknown>={}):Promise<T>{const {data,error}=await client().rpc(name,args);if(error)throw error;return data as T}
async function readActiveOps(uid:string,now=Date.now()):Promise<Ops[]>{
  const c=client(),since=businessDate(now)+'T00:00:00+09:00',rows=new Map<string,Ops>()
  const columns='id,game,task_name,user_action,archived_at,updated_at,open_at,open_date,deadline_at,deadline_date,claim_end_at,gameplay_end_at,lifecycle_status,verification,source_url'
  for(const recent of [false,true])for(let offset=0;;offset+=200){
    const base=c.from('game_ops_tasks').select(columns).eq('user_id',uid)
    const query=recent?base.in('user_action',['DONE','SKIP']).gte('archived_at',since):base.is('archived_at',null)
    const {data,error}=await query.order('id').range(offset,offset+199)
    if(error)throw error
    for(const row of data as Ops[])rows.set(row.id,row)
    if(data.length<200)break
  }
  return [...rows.values()]
}
export async function loadOrbit(uid:string):Promise<OrbitData>{
  await owner(uid)
  const c=client()
  const [head,state,routine,pol,ops]=await Promise.all([
    rpc<Workspace|null>('get_taskring_workspace_head'),
    rpc<Execution>('get_taskring_execution_delta',{p_since:null}),
    rpc<{rows:Routine[]}|null>('get_game_routine_catalog'),
    c.from('game_play_policies').select('game_key,game_name,play_tier,sort_order').eq('user_id',uid),
    readActiveOps(uid),
  ])
  if(pol.error)throw pol.error
  if(!head||!routine||!state||!Number.isSafeInteger(state.revision))throw new Error('旧版工作区未建立或读取不完整')
  await owner(uid)
  const result=projectOrbit(head.configuration,state,routine.rows,pol.data as Policy[],ops)
  const restDates=Object.entries(state.state_meta||{}).filter(([k,v])=>k.includes('_orbit_recovery_')&&v.value==='1').map(([k])=>k.slice(-10))
  result.primaryWeightPolicy=primaryWeightsForDate(result.date,head.configuration.primaryWeightPolicies)
  result.development=developmentProgress(result.logs||[],result.date,restDates,head.configuration.developmentPolicies)
  result.actions.push(...developmentActions(result.development,result.date))
  for(const a of result.actions)a.configRevision=head.config_revision
  return {...result,workspace:head}
}
export async function saveOrbitPhase(uid:string,baseline:Action,required:boolean){
 if(baseline.phaseKind!=='routine'||!baseline.phaseKey||baseline.configRevision===undefined)throw new Error('该任务不支持阶段调整')
 const latest=await loadOrbit(uid),workspace=latest.workspace,current=latest.actions.find(a=>a.id===baseline.id)
 if(!workspace||workspace.config_revision!==baseline.configRevision||!current||current.phaseKind!==baseline.phaseKind||current.phaseKey!==baseline.phaseKey||current.optional!==baseline.optional||current.done||current.skipped)throw new Error('任务或配置已变化，请刷新后重试')
 const configuration={...workspace.configuration,settings:phaseMembership(workspace.configuration.settings,baseline.phaseKind,baseline.phaseKey,required)}
 await owner(uid)
 await rpc('save_taskring_workspace_config_compact',{p_expected_revision:workspace.config_revision,p_configuration:configuration,p_routine_revision:null,p_routine_changes:[],p_policy_changes:[],p_ops_changes:[]})
 const verified=await loadOrbit(uid),saved=verified.actions.find(a=>a.id===baseline.id)
 if(!saved||saved.optional===required)throw new Error('阶段写入未回读确认，请刷新')
 return verified
}
export async function writeOrbit(uid:string,selected:Action[],value:boolean,date:string,outcome?:LimitedOutcome){
  await owner(uid)
  if(businessDate()!==date)throw new Error('已进入新业务日，请刷新后操作')
  const latest=await loadOrbit(uid)
  const current=selected.map(a=>{const r=latest.actions.find(x=>x.id===a.id);if(!r||r.disabled&&!r.ops||r.done!==a.done||!!r.skipped!==!!a.skipped||JSON.stringify(r.keys)!==JSON.stringify(a.keys)||JSON.stringify(r.sequence)!==JSON.stringify(a.sequence)||r.ops?.updated_at!==a.ops?.updated_at||a.stateStamp!==undefined&&r.stateStamp!==a.stateStamp||a.configRevision!==undefined&&r.configRevision!==a.configRevision)throw new Error('任务已在其他终端变化，请刷新后重试');return r})
  if(current.some(x=>x.ops)){
    if(current.length!==1)throw new Error('限时任务仅支持单项操作')
    const o=current[0].ops!
    const patch=limitedOutcomePatch(current[0],outcome??(value?'DONE':'NONE'),Date.now())
    const {error}=await client().from('game_ops_tasks').update(patch).eq('user_id',uid).eq('id',o.id).eq('updated_at',o.updated_at).select('id').single()
    if(error)throw error
  }else{
    const state=await rpc<Execution>('get_taskring_execution_delta',{p_since:null})
    if(state.revision!==latest.revision)throw new Error('其他设备正在同步，请刷新重试')
    if(outcome&&(current.length!==1||!canSkipWeekly(current[0])))throw new Error('仅可选周常支持本周不做')
    const meta:Record<string,Meta>={}
    const put=(key:string,checked:boolean,a:Action)=>{
      const previous=state.state_meta?.[key]
      meta[key]={value:checked?'1':'0',updatedAt:new Date(Math.max(Date.now(),(Date.parse(previous?.updatedAt||'')||0)+1)).toISOString(),deviceId:'orbit-web',...(a.sequence?{sequence:a.sequence}:{})}
    }
    for(const a of current){
      if(outcome&&canSkipWeekly(a)){
        // Both states are saved in the same revision; skip never counts as completed.
        if(a.done!==(outcome==='DONE'))put(a.id,outcome==='DONE',a)
        put(weeklySkipKey(a.id),outcome==='SKIP',a)
      }else{
        for(const key of a.keys||[])put(key,value,a)
        if(canSkipWeekly(a)&&state.state_meta?.[weeklySkipKey(a.id)]?.value==='1')put(weeklySkipKey(a.id),false,a)
      }
    }
    if(!Object.keys(meta).length)throw new Error('无可写入的任务')
    await owner(uid)
    await rpc('save_taskring_execution_delta',{p_expected_revision:state.revision,p_state_meta:meta,p_time_logs:null,p_time_logs_deleted:null})
  }
  const confirmed=await loadOrbit(uid)
  if(current.some(a=>{const result=confirmed.actions.find(x=>x.id===a.id);return !result||(a.ops||outcome?limitedOutcome(result)!==(outcome??(value?'DONE':'NONE')):result.done!==value||canSkipWeekly(a)&&!!result.skipped)}))throw new Error('服务器状态尚未确认，请刷新核对')
  return confirmed
}
export function demoOrbit():OrbitData{
  const games=[{game_key:'zzz',game_name:'绝区零',play_tier:1,sort_order:1},{game_key:'wuwa',game_name:'鸣潮',play_tier:1,sort_order:2},{game_key:'nte',game_name:'异环',play_tier:1,sort_order:3},{game_key:'hsr',game_name:'崩坏：星穹铁道',play_tier:2,sort_order:4},{game_key:'endfield',game_name:'明日方舟：终末地',play_tier:2,sort_order:5},{game_key:'onmyoji',game_name:'阴阳师',play_tier:2,sort_order:6},{game_key:'azur_promilia',game_name:'蓝色星原：旅谣',play_tier:2,sort_order:7}]
  const actions:Action[]=[{id:'a1',title:'确认今日安排',domain:'事务',period:'daily',required:true,optional:false,done:true},{id:'a2',title:'处理重要事务',note:'第一段说明：执行前阅读完整资料。\n第二段说明：保留原有链接。https://example.com/guide\n第三段说明：https://example.com/reference',links:[{label:'对话入口',url:'https://example.com/chat'},{label:'归档入口',url:'https://example.com/archive'}],domain:'事务',period:'daily',required:true,optional:false,done:false},{id:'l1',title:'语言学习',domain:'成长',period:'sequence',required:true,optional:false,done:false,url:'https://example.com/language'},{id:'l2',title:'知识学习',domain:'成长',period:'sequence',required:true,optional:false,done:false},{id:'f1',title:'生活改善',domain:'生活',period:'daily',required:true,optional:false,done:true}]
  for(const g of games)for(const [i,title] of ['每日签到与体力','每日常规挑战','本周挑战','当前限时活动'].entries())actions.push({id:g.game_key+i,title,domain:'游戏',period:i<2?'daily':i===2?'weekly':'limited',required:isRequiredRoutineTier(g.play_tier)&&i<2,optional:i===3,done:i===0,game:g.game_key,tier:g.play_tier,lane:i<2?'must':i===2?'sprint':undefined,note:i===3?'示例活动 · 剩余 3 天':undefined})
  actions.push({id:'demo-optional',title:'示例可选任务',domain:'事务',period:'daily',required:false,optional:true,done:false},{id:'zzz-opt',title:'可选额外挑战',domain:'游戏',period:'daily',required:false,optional:true,done:false,game:'zzz',tier:1,lane:'optional'})
  for(let i=1;i<=7;i++)actions.push({id:'zzz-week-preview-'+i,title:'周常示例 '+i,domain:'游戏',period:'weekly',required:false,optional:false,done:false,game:'zzz',tier:1,lane:'sprint'})
  actions.push({id:'demo-personal-week',title:'示例个人周常',domain:'事务',period:'weekly',required:false,optional:false,done:false,planned:true,lane:'steady'},{id:'demo-personal-week-wait',title:'示例等待周常',domain:'成长',period:'weekly',required:false,optional:false,done:false,lane:'wait'},{id:'demo-personal-week-opt',title:'示例可选周常',domain:'生活',period:'weekly',required:false,optional:true,done:false,lane:'optional'},{id:'demo-game-steady',title:'示例中速周常',domain:'游戏',period:'weekly',required:false,optional:false,done:false,game:'wuwa',tier:1,lane:'steady'})
  // Synthetic overflow fleet reproduces the wide selector's six-game case without any live data.
  for(let i=1;i<=6;i++)games.push({game_key:'demo-observe-'+i,game_name:i===1?'示例长标题：探索与冒险':('示例游戏 '+i),play_tier:3,sort_order:7+i})
  for(let i=1;i<=3;i++)actions.push({id:'demo-observe-'+i+'-limited',title:'示例限时任务 '+i,domain:'游戏',period:'limited',required:false,optional:true,done:false,game:'demo-observe-'+i,tier:3,opsState:'ready'})
  actions.push({id:'demo-limited-upcoming',title:'示例未开放活动',domain:'游戏',period:'limited',required:false,optional:true,done:false,game:'zzz',tier:1,opsState:'upcoming',disabled:true,url:'https://example.com/upcoming'},{id:'demo-limited-verify',title:'示例待核验活动',domain:'游戏',period:'limited',required:false,optional:true,done:false,game:'zzz',tier:1,opsState:'verify',disabled:true,url:'https://example.com/verify'})
  actions.push({id:'demo-ai-pending',title:'示例 AI 协作 · 待执行',domain:'事务',period:'daily',required:false,optional:false,done:false,aiCollab:true,note:'示例完整 Prompt：仅用于演示测试。',links:[{label:'对话入口',url:'https://example.com/chat'},{label:'归档入口',url:'https://example.com/archive'}]},{id:'demo-ai-done',title:'示例 AI 协作 · 已完成',domain:'事务',period:'daily',required:false,optional:false,done:true,aiCollab:true,note:'示例已完成 Prompt',links:[{label:'对话入口',url:'https://example.com/chat'},{label:'归档入口',url:'https://example.com/archive'}]})
  actions.push({id:'demo-free-weekly-skip',title:'示例自由周常 · 本周不做',domain:'游戏',period:'weekly',required:false,optional:true,done:false,game:'zzz',tier:1,lane:'optional'})
  const demoDeadlineNow=Date.now()
  for(const a of actions){if(a.period==='limited'&&a.game==='zzz')a.deadlineMs=demoDeadlineNow+18*3600000;else if(a.period==='limited'&&a.game==='hsr')a.deadlineMs=demoDeadlineNow+60*3600000;else if(a.id==='demo-observe-1-limited')a.deadlineMs=demoDeadlineNow+5*3600000}
  const refs:RefGroup[]=[
    {id:'demo-core',title:'核心入口',items:[{id:'demo-ref1',title:'示例管理入口',url:'https://example.com/management'},{id:'demo-ref2',title:'示例研究资料与知识管理中心',url:'https://example.com/research'},{id:'demo-ref3',title:'示例资料',url:'https://example.com/library',note:'示例备注：完整保留'},{id:'demo-ref4',title:'示例未配置链接'}]},
    {id:'demo-life',title:'生活与规划',items:[{id:'demo-ref5',title:'示例生活规划',url:'https://example.com/life'}]},
    {id:'demo-study',title:'学习与成长',items:[{id:'demo-ref6',title:'示例学习资料',url:'https://example.com/study'}]},
  ]
  return {actions,games,date:businessDate(),revision:0,refs}
}

export type TaskDraft={chatUrl?:string;title:string;mode:'daily'|'scheduled'|'weekly';days:number[];optional:boolean;domain:Domain;url:string;ai?:{prompt:string;chatUrl:string;archiveUrl:string}}
function aiTaskPatch(t:LegacyTask,draft:NonNullable<TaskDraft['ai']>){
 if(t.ai_enabled!==true)throw new Error('非 AI 协作任务')
 if(!draft.prompt.trim())throw new Error('请保留完整 Prompt')
 const chat=draft.chatUrl.trim(),archive=draft.archiveUrl.trim(),old=t.ai_chat_url||''
 if(chat!==old&&chat&&!validAiChatUrl(chat))throw new Error('请填写 ChatGPT 对话链接')
 if(archive!==(t.ai_archive_url||'')&&archive&&!safeTaskUrl(archive))throw new Error('归档链接无效')
 const change=chatLinkChange(old,chat,t.ai_chat_history)
 return {...t,note:draft.prompt,ai_chat_url:chat,ai_archive_url:archive,...(change.changed?{ai_chat_history:change.history}: {})}
}
function ordinaryChatPatch(t:LegacyTask,raw:string|undefined){if(raw===undefined)return t;const change=chatLinkChange(t.ai_chat_url||'',raw,t.ai_chat_history);return change.changed?{...t,ai_chat_url:change.url,ai_chat_history:change.history}:t}
export function patchTaskConfig(config:Config,draft:TaskDraft,id:string|null,executionKeys:string[]=[]):Config{
  const title=draft.title.trim(),url=draft.url.trim()
  if(!title||title.length>180||url&&!/^https?:\/\//i.test(url))throw new Error('请检查标题和链接')
  const days=draft.mode==='daily'?[1,2,3,4,5,6,0]:Array.from(new Set(draft.days))
  if(days.some(d=>!Number.isInteger(d)||d<0||d>6))throw new Error('执行星期无效')
  if(draft.mode==='scheduled'&&!days.length)throw new Error('请选择执行日期')
  const tasks=config.tasks||[],existing=tasks.find(t=>t.id===id)
  if(id&&!existing)throw new Error('任务不存在')
  // Changing a task's period would reinterpret old completion keys. Preserve its schedule.
  if(existing)return {...config,updatedAt:new Date().toISOString(),tasks:tasks.map(t=>t.id===id?{...(draft.ai?aiTaskPatch(t,draft.ai):ordinaryChatPatch(t,draft.chatUrl)),title,url,optional:draft.optional}:t)}
  const used=[...tasks.map(t=>t.code),...(Array.isArray(config.retired_task_codes)?config.retired_task_codes:[]),...executionKeys.flatMap(k=>k.match(/(?:^|_)t\d+(?=_|\||$)/g)?.map(x=>x.replace(/^_/,'') )||[])]
  const code='t'+String(Math.max(0,...used.map(x=>/^t\d+$/.test(x)?Number(x.slice(1)):0))+1).padStart(3,'0')
  const category=draft.domain==='成长'?'language':draft.domain==='生活'?'body':'economy'
  const chat=chatLinkChange('',draft.chatUrl||'',[])
  const task:LegacyTask={...(chat.url?{ai_chat_url:chat.url}:{}),id:'orbit-'+crypto.randomUUID(),code,title,enabled:true,optional:draft.optional,days,plan_mode:draft.mode,steps:[],time_category:category,url,...{cat:category,core:!draft.optional,important:false,estimated_minutes:0,weekly_minutes:0}}
  const created=draft.ai?aiTaskPatch({...task,ai_enabled:true,optional:false,core:false,important:false},draft.ai):task
  return {...config,updatedAt:new Date().toISOString(),tasks:[...tasks,created]}
}
export async function saveOrbitTask(uid:string,baseline:Workspace,draft:TaskDraft,id:string|null){
  await owner(uid)
  const current=await rpc<Workspace>('get_taskring_workspace_head')
  if(current.config_revision!==baseline.config_revision)throw new Error('配置已在其他终端改变，请刷新后重试')
  const state=await rpc<Execution>('get_taskring_execution_delta',{p_since:null})
  const candidate=patchTaskConfig(current.configuration,draft,id,Object.keys(state.state_meta||{}))
  const expected=id?candidate.tasks?.find(t=>t.id===id):candidate.tasks?.at(-1)
  await owner(uid)
  await rpc('save_taskring_workspace_config_compact',{p_expected_revision:current.config_revision,p_configuration:candidate,p_routine_revision:null,p_routine_changes:[],p_policy_changes:[],p_ops_changes:[]})
  const verified=await loadOrbit(uid)
  const saved=verified.workspace?.configuration.tasks?.find(t=>t.id===expected?.id)
  if(!saved||!expected||JSON.stringify(saved.code)!==JSON.stringify(expected.code)||canonicalConfig({tasks:[saved]})!==canonicalConfig({tasks:[expected]}))throw new Error('配置回读不一致，请刷新检查')
  return verified
}
export async function setWeeklyPlan(uid:string,action:Action,value:boolean,date:string){
  await owner(uid)
  if(date!==businessDate()||!action.planKey)throw new Error('计划日期已变更')
  const current=await loadOrbit(uid)
  const match=current.actions.find(a=>a.id===action.id)
  if(!match||match.planKey!==action.planKey||!!match.planned!==!!action.planned)throw new Error('计划已改变，请刷新')
  const state=await rpc<Execution>('get_taskring_execution_delta',{p_since:null})
  if(state.revision!==current.revision)throw new Error('其他设备正在同步')
  const old=state.state_meta[action.planKey]
  const record={value:value?'1':'0',updatedAt:new Date(Math.max(Date.now(),(Date.parse(old?.updatedAt||'')||0)+1)).toISOString(),deviceId:'orbit-web'}
  await owner(uid)
  await rpc('save_taskring_execution_delta',{p_expected_revision:state.revision,p_state_meta:{[action.planKey]:record},p_time_logs:null,p_time_logs_deleted:null})
  const result=await loadOrbit(uid)
  if(!!result.actions.find(a=>a.id===action.id)?.planned!==value)throw new Error('计划未确认')
  return result
}

export const TIME_CATEGORIES=['game','language','it_ai','science','creator','body','economy','life'] as const
export type TimeDraft={id:string;title:string;category:string;start:number;end:number;source:'timer'|'manual'}
export function buildTimeLog(d:TimeDraft,now=Date.now()):TimeLog{
  const title=d.title.trim(),seconds=Math.round((d.end-d.start)/1000)
  if(!d.id||!title||title.length>180||!TIME_CATEGORIES.some(c=>c===d.category)||!Number.isFinite(seconds)||seconds<1||seconds>86400||d.end>now+3000)throw new Error('请核对标题、分类和时间（最长24小时，不允许未来记录）')
  const day=businessDate(d.end)
  return {id:d.id,title,category:d.category,started_at:new Date(d.start).toISOString(),ended_at:new Date(d.end).toISOString(),duration_minutes:Math.max(1,Math.round(seconds/60)),duration_seconds:seconds,kind:d.category==='game'?'gamequest':d.category==='body'?'fitness':'task',task_id:d.category==='game'?'gamequest-board':d.category==='body'?'fitness-training':'',task_code:'',cycle:weekDate(day),day_id:new Date(day+'T00:00:00Z').getUTCDay(),source:d.source,status:'completed'}
}
export async function setExerciseRecovery(uid:string,date:string,rest:boolean){
 await owner(uid)
 if(date!==businessDate())throw new Error('业务日已改变，请刷新')
 const state=await rpc<Execution>('get_taskring_execution_delta',{p_since:null})
 const key=recoveryKey(date),previous=state.state_meta?.[key]
 if((previous?.value==='1')!==rest){
  const meta:Record<string,Meta>={[key]:{value:rest?'1':'0',updatedAt:new Date(Math.max(Date.now(),(Date.parse(previous?.updatedAt||'')||0)+1)).toISOString(),deviceId:'orbit-web'}}
  await owner(uid)
  await rpc('save_taskring_execution_delta',{p_expected_revision:state.revision,p_state_meta:meta,p_time_logs:null,p_time_logs_deleted:null})
 }
 const verified=await loadOrbit(uid)
 if(verified.date!==date||verified.development?.exerciseRest!==rest)throw new Error('恢复日设置尚未回读确认')
 return verified
}
export async function appendOrbitTime(uid:string,draft:TimeDraft){
  const log=buildTimeLog(draft)
  await owner(uid)
  const state=await rpc<Execution>('get_taskring_execution_delta',{p_since:null})
  if(state.time_logs_deleted?.[log.id])throw new Error('记录已删除，请重新建立')
  const existing=state.time_logs?.find(l=>l.id===log.id)
  const matches=(l:TimeLog|undefined)=>!!l&&l.title===log.title&&l.category===log.category&&l.started_at===log.started_at&&l.ended_at===log.ended_at&&l.duration_minutes===log.duration_minutes
  if(existing&&!matches(existing))throw new Error('记录 ID 冲突，请刷新核对')
  if(!existing){
    await owner(uid)
    await rpc('save_taskring_execution_delta',{p_expected_revision:state.revision,p_state_meta:{},p_time_logs:[log],p_time_logs_deleted:null})
  }
  const confirmed=await loadOrbit(uid)
  if(!matches(confirmed.logs?.find(l=>l.id===log.id)))throw new Error('时间记录未确认，请保留当前输入重试')
  return confirmed
}


export type TimeChange={original:TimeLog;replacement?:TimeLog;deletedAt:string}
export function correctTimeLog(original:TimeLog,draft:{id:string;title:string;start:number;end:number},now=Date.now()):TimeLog{
  if(!draft.id||draft.id===original.id)throw new Error('更正记录必须使用新 ID')
  const normalized=buildTimeLog({...draft,category:'life',source:'manual'},now)
  // Retain original task, source, category and any legacy metadata; only change time/title and derived fields.
  return {...original,id:draft.id,title:normalized.title,started_at:normalized.started_at,ended_at:normalized.ended_at,duration_minutes:normalized.duration_minutes,duration_seconds:normalized.duration_seconds,cycle:normalized.cycle,day_id:normalized.day_id}
}
export function planTimeChange(state:Pick<Execution,'time_logs'|'time_logs_deleted'|'revision'>,change:TimeChange){
  const {original,replacement,deletedAt}=change
  if(!original.id||!Number.isFinite(Date.parse(deletedAt)))throw new Error('无效的历史操作')
  if(replacement){
    const expected=correctTimeLog(original,{id:replacement.id,title:replacement.title,start:Date.parse(replacement.started_at),end:Date.parse(replacement.ended_at)})
    if(canonicalConfig(expected)!==canonicalConfig(replacement))throw new Error('更正内容不一致')
  }
  const logs=state.time_logs||[],deleted=state.time_logs_deleted||{}
  const current=logs.find(l=>l.id===original.id),next=replacement&&logs.find(l=>l.id===replacement.id)
  if(deleted[original.id]){
    if(current||replacement&&(!next||deleted[replacement.id]||canonicalConfig(next)!==canonicalConfig(replacement)))throw new Error('原记录已被删除或更正，请刷新核对')
    return null
  }
  if(!current||canonicalConfig(current)!==canonicalConfig(original))throw new Error('原记录已在其他终端变化，请刷新后重新编辑')
  if(replacement&&(next||deleted[replacement.id]))throw new Error('更正记录 ID 冲突，请刷新核对')
  return {p_expected_revision:state.revision,p_state_meta:{},p_time_logs:replacement?[replacement]:null,p_time_logs_deleted:{[original.id]:deletedAt}}
}
export async function changeOrbitTime(uid:string,change:TimeChange){
  await owner(uid)
  const state=await rpc<Execution>('get_taskring_execution_delta',{p_since:null})
  const patch=planTimeChange(state,change)
  if(patch){await owner(uid);await rpc('save_taskring_execution_delta',patch)}
  await owner(uid)
  const readback=await rpc<Execution>('get_taskring_execution_delta',{p_since:null})
  if(planTimeChange(readback,change)!==null)throw new Error('历史操作尚未回读确认，请保留当前操作重试')
  const confirmed=await loadOrbit(uid)
  if(confirmed.logs?.some(l=>l.id===change.original.id)||change.replacement&&!confirmed.logs?.some(l=>canonicalConfig(l)===canonicalConfig(change.replacement)))throw new Error('账本已变化，请刷新核对')
  return confirmed
}

export async function saveOrbitConfigPatch(uid:string,baseline:Workspace,input:unknown){
 await owner(uid)
 const current=await rpc<Workspace>('get_taskring_workspace_head')
 if(!current||current.config_revision!==baseline.config_revision||canonicalConfig(current.configuration)!==canonicalConfig(baseline.configuration))throw new Error('配置已被其他终端更新，请重新读取并预览')
 const {configuration,changes}=applyConfigPatch(current.configuration,input,businessDate())
 if(!changes.length)throw new Error('没有实际变更')
 configuration.updatedAt=new Date().toISOString()
 await owner(uid)
 await rpc('save_taskring_workspace_config_compact',{p_expected_revision:current.config_revision,p_configuration:configuration,p_routine_revision:null,p_routine_changes:[],p_policy_changes:[],p_ops_changes:[]})
 const result=await loadOrbit(uid)
 if(!result.workspace||canonicalConfig(result.workspace.configuration)!==canonicalConfig(configuration))throw new Error('配置回读与提交不一致，请刷新核对，不要重复提交')
 return result
}

export function stepChanges(parent:Action,key:string,value:boolean):Record<string,boolean>{
 if(!parent.definitionId||!['daily','weekly'].includes(parent.period)||!parent.steps?.some(s=>s.key===key)||parent.disabled)throw new Error('子任务不可执行')
 const result:Record<string,boolean>={[key]:value}
 if(parent.period==='daily')result[parent.id]=parent.steps.every(s=>s.key===key?value:s.done)
 return result
}
export async function writeOrbitStep(uid:string,parent:Action,key:string,value:boolean,date:string){
 await owner(uid)
 if(date!==businessDate())throw new Error('业务日已变化，请刷新')
 const latest=await loadOrbit(uid)
 const current=latest.actions.find(a=>a.id===parent.id)
 if(!current||current.disabled||current.skipped||current.configRevision!==parent.configRevision||!parent.stepStamp||current.stepStamp!==parent.stepStamp||JSON.stringify(current.steps)!==JSON.stringify(parent.steps))throw new Error('子任务状态已变化，请刷新')
 const changes=stepChanges(current,key,value)
 const state=await rpc<Execution>('get_taskring_execution_delta',{p_since:null})
 if(state.revision!==latest.revision||businessDate()!==date)throw new Error('其他设备正在同步或业务日已变化')
 const meta:Record<string,Meta>={}
 for(const [k,v] of Object.entries(changes)){const previous=state.state_meta?.[k];meta[k]={value:v?'1':'0',updatedAt:new Date(Math.max(Date.now(),(Date.parse(previous?.updatedAt||'')||0)+1)).toISOString(),deviceId:'orbit-web'}}
 await owner(uid)
 await rpc('save_taskring_execution_delta',{p_expected_revision:state.revision,p_state_meta:meta,p_time_logs:null,p_time_logs_deleted:null})
 const result=await loadOrbit(uid),confirmed=result.actions.find(a=>a.id===parent.id)
 if(!confirmed||confirmed.steps?.find(s=>s.key===key)?.done!==value||(current.period==='daily'&&confirmed.done!==changes[parent.id]))throw new Error('子任务回读未确认')
 return result
}

export async function loadGameConfig(uid:string):Promise<GameConfig>{
 await owner(uid)
 const result=await rpc<GameConfig>('get_taskring_game_configuration')
 if(!result||!Array.isArray(result.policies)||!result.routines||!Array.isArray(result.routines.rows)||!Number.isSafeInteger(result.routines.revision))throw new Error('游戏配置读取不完整')
 await owner(uid)
 return result
}
export async function saveGameTier(uid:string,baseline:GamePolicy,tier:number){
 const current=await loadGameConfig(uid)
 const match=current.policies.find(p=>p.game_key===baseline.game_key)
 if(!match||canonicalConfig(match)!==canonicalConfig(baseline))throw new Error('游戏分级已经变化，请重新读取')
 const error=seatError(current.policies,baseline.game_key,tier);if(error)throw new Error(error)
 const change=policyChange(baseline,tier)
 const workspace=await rpc<Workspace>('get_taskring_workspace_head')
 if(!workspace||!Number.isSafeInteger(workspace.config_revision))throw new Error('共享配置不可用')
 await owner(uid)
 await rpc('save_taskring_workspace_config_compact',{p_expected_revision:workspace.config_revision,p_configuration:workspace.configuration,p_routine_revision:null,p_routine_changes:[],p_policy_changes:[change],p_ops_changes:[]})
 const verified=await loadGameConfig(uid),saved=verified.policies.find(p=>p.game_key===baseline.game_key)
 if(!saved||Object.entries(change.next).some(([key,value])=>saved[key as keyof GamePolicy]!==value))throw new Error('分级回读未确认，请重新读取')
 return verified
}
export async function saveGameRoutine(uid:string,revision:number,baseline:GameRoutine,edit:RoutineEdit){
 const current=await loadGameConfig(uid)
 const match=current.routines.rows.find(r=>r.game_key===baseline.game_key&&r.board===baseline.board&&r.task_key===baseline.task_key)
 if(current.routines.revision!==revision||!match||canonicalConfig(match)!==canonicalConfig(baseline))throw new Error('常规任务已变化，请重新读取')
 const change=routineChange(baseline,edit)
 if(routineEqual(match,change))throw new Error('没有实际修改')
 await owner(uid)
 await rpc('save_game_routine_catalog',{expected_revision:revision,changes:[change]})
 const result=await loadGameConfig(uid),saved=result.routines.rows.find(r=>r.game_key===baseline.game_key&&r.board===baseline.board&&r.task_key===baseline.task_key)
 if(!saved||!routineEqual(saved,change))throw new Error('常规任务回读未确认')
 return result
}
export async function exportClassicWorkspace(uid:string){
 await owner(uid)
 const [head,execution,game]=await Promise.all([rpc<Workspace>('get_taskring_workspace_head'),rpc<Execution&{full?:boolean}>('get_taskring_execution_delta',{p_since:null}),loadGameConfig(uid)])
 if(!head||!execution||execution.full!==true||!Number.isSafeInteger(execution.revision)||!execution.state_meta||!Array.isArray(execution.time_logs)||!execution.time_logs_deleted)throw new Error('完整历史未确认，未生成备份')
 const [head2,state2,game2]=await Promise.all([rpc<Workspace>('get_taskring_workspace_head'),rpc<Execution>('get_taskring_execution_delta',{p_since:execution.revision}),loadGameConfig(uid)])
 await owner(uid)
 if(head.config_revision!==head2?.config_revision||state2.revision!==execution.revision||canonicalConfig(game)!==canonicalConfig(game2))throw new Error('导出期间数据发生变化，请重试')
 return {format:'taskring-orbit-classic-workspace-v1',exported_at:new Date().toISOString(),business_date:businessDate(),config_revision:head.config_revision,state_revision:execution.revision,configuration:head.configuration,execution:{version:4,state_meta:execution.state_meta,states:execution.states||Object.fromEntries(Object.entries(execution.state_meta).map(([k,v])=>[k,v.value])),time_logs:execution.time_logs,time_logs_deleted:execution.time_logs_deleted},game_configuration:game}
}

export async function createGamePolicy(uid:string,baseline:GameConfig,draft:NewGame){
 const current=await loadGameConfig(uid)
 if(canonicalConfig(current.policies)!==canonicalConfig(baseline.policies))throw new Error('游戏策略已改变，请刷新')
 const change=newPolicyChange(current.policies,draft,businessDate())
 const workspace=await rpc<Workspace>('get_taskring_workspace_head')
 await owner(uid)
 await rpc('save_taskring_workspace_config_compact',{p_expected_revision:workspace.config_revision,p_configuration:workspace.configuration,p_routine_revision:null,p_routine_changes:[],p_policy_changes:[change],p_ops_changes:[]})
 const result=await loadGameConfig(uid),saved=result.policies.find(p=>p.game_key===change.game_key)
 if(!saved||Object.entries(change.next).some(([k,v])=>saved[k as keyof GamePolicy]!==v))throw new Error('新增游戏回读未确认，请刷新核对')
 return result
}
export async function createGameRoutine(uid:string,baseline:GameConfig,game:string,board:'daily'|'weekly',key:string,edit:RoutineEdit){
 const current=await loadGameConfig(uid)
 if(current.routines.revision!==baseline.routines.revision||canonicalConfig(current.policies)!==canonicalConfig(baseline.policies))throw new Error('游戏配置已改变，请刷新')
 const change=newRoutineChange(current,game,board,key,edit)
 await owner(uid)
 await rpc('save_game_routine_catalog',{expected_revision:current.routines.revision,changes:[change]})
 const result=await loadGameConfig(uid),saved=result.routines.rows.find(r=>r.game_key===game&&r.board===board&&r.task_key===key)
 if(!saved||!routineEqual(saved,change))throw new Error('新增常规任务回读未确认，请刷新核对')
 return result
}

export async function saveGameOpsDates(uid:string,baseline:OpsRow,draft:OpsDraft,attested:boolean){
 const current=await loadGameConfig(uid)
 const match=current.operations.find(r=>opsRow(r)&&r.task_key===baseline.task_key)
 if(!opsRow(match)||canonicalConfig(match)!==canonicalConfig(baseline))throw new Error('活动已在其他设备更新，请刷新重新编辑')
 const change=opsChange(match,draft,Date.now(),attested)
 const head=await rpc<Workspace>('get_taskring_workspace_head')
 await owner(uid)
 await rpc('save_taskring_workspace_config_compact',{p_expected_revision:head.config_revision,p_configuration:head.configuration,p_routine_revision:null,p_routine_changes:[],p_policy_changes:[],p_ops_changes:[change]})
 const result=await loadGameConfig(uid)
 const saved=result.operations.find(r=>opsRow(r)&&r.task_key===baseline.task_key)
 if(!opsRow(saved)||!opsReadback(saved,change.next))throw new Error('活动保存回读未确认，请刷新核对；不要重复提交')
 return result
}

export type ConfigVersion={revision:number;saved_at:string}
export type ConfigSnapshot=ConfigVersion&{configuration:Config}
export async function readConfigVersions(uid:string,offset=0){
 await owner(uid)
 if(!Number.isSafeInteger(offset)||offset<0)throw new Error('无效历史分页')
 const {data,error}=await client().from('taskring_workspace_config_history').select('revision,saved_at').eq('user_id',uid).order('revision',{ascending:false}).range(offset,offset+49)
 if(error)throw error
 await owner(uid)
 return (data||[]) as ConfigVersion[]
}
export async function readConfigSnapshot(uid:string,revision:number){
 await owner(uid)
 if(!Number.isSafeInteger(revision)||revision<0)throw new Error('无效配置版本')
 const {data,error}=await client().from('taskring_workspace_config_history').select('revision,saved_at,configuration').eq('user_id',uid).eq('revision',revision).single()
 if(error)throw error
 if(!data||data.revision!==revision||!data.configuration||typeof data.configuration!=='object'||Array.isArray(data.configuration))throw new Error('历史版本数据不完整')
 await owner(uid)
 return data as ConfigSnapshot
}

export async function createGameOps(uid:string,baseline:GameConfig,identity:NewOpsIdentity,draft:OpsDraft,attested:boolean){
 const current=await loadGameConfig(uid)
 if(canonicalConfig(current.policies)!==canonicalConfig(baseline.policies))throw new Error('游戏配置已变化，请重新读取')
 const code=opsGameCode(identity.gameKey)
 const token=JSON.stringify([uid,code,identity.server,identity.title.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase(),identity.period.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()])
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))
 const key='orbit-ops-'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
 const change=newOpsChange(current,identity,draft,key,Date.now(),attested)
 // Inspect matching server/game history as well as the current active catalog.
 for(let offset=0;;offset+=200){
  const {data,error}=await client().from('game_ops_tasks').select('game,server,task_name,period').eq('user_id',uid).eq('game',code).eq('server',identity.server).order('id').range(offset,offset+199)
  if(error)throw error
  if((data||[]).some(r=>isDuplicateOps(r,identity)))throw new Error('已有同名同期活动（包括历史归档），请核对，不重复创建')
  if(!data||data.length<200)break
 }
 const head=await rpc<Workspace>('get_taskring_workspace_head')
 await owner(uid)
 await rpc('save_taskring_workspace_config_compact',{p_expected_revision:head.config_revision,p_configuration:head.configuration,p_routine_revision:null,p_routine_changes:[],p_policy_changes:[],p_ops_changes:[change]})
 const result=await loadGameConfig(uid),saved=result.operations.find(r=>opsRow(r)&&r.task_key===key)
 if(!opsRow(saved)||!opsReadback(saved,{...change.next,id:saved.id}))throw new Error('新增活动回读未确认，请刷新核对；不要重复提交')
 return result
}
