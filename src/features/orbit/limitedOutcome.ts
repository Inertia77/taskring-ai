import type {Action} from './orbitData'
import {resolveOpsTiming} from './opsTiming'
export type LimitedOutcome='NONE'|'DONE'|'SKIP'
export function limitedOutcome(a:Action):LimitedOutcome{return a.skipped?'SKIP':a.done?'DONE':'NONE'}
export function isSettled(a:Action){return a.done||!!a.skipped}
export function limitedState(a:Action){return a.skipped?'skipped':a.done?'done':a.opsReadyState||a.opsState||(a.disabled?'verify':'ready')}
export function withLimitedOutcome(a:Action,outcome:LimitedOutcome):Action{
 const ready=a.opsReadyState||(a.opsState==='done'||a.opsState==='skipped'?undefined:a.opsState)||(a.disabled?'verify':'ready')
 return {...a,done:outcome==='DONE',skipped:outcome==='SKIP',disabled:outcome==='NONE'&&ready!=='ready',opsReadyState:ready,opsState:outcome==='DONE'?'done':outcome==='SKIP'?'skipped':ready}
}
export function limitedOutcomePatch(a:Action,outcome:LimitedOutcome,now:number){
 if(!a.ops)throw new Error('限时任务记录不存在')
 if(outcome!=='NONE')return {user_action:outcome,archive_reason:outcome,lifecycle_status:'ARCHIVED',archived_at:null}
 const timing=resolveOpsTiming({...a.ops,lifecycle_status:'ACTIVE'},now)
 const startDay=a.ops.open_date||(a.ops.open_at&&Number.isFinite(Date.parse(a.ops.open_at))?new Date(Date.parse(a.ops.open_at)+9*3600000).toISOString().slice(0,10):'')
 const future=timing.state==='upcoming'||startDay>new Date(now+9*3600000).toISOString().slice(0,10)
 return {user_action:'NONE',archive_reason:null,archived_at:null,lifecycle_status:future?'UPCOMING':'ACTIVE'}
}

/** Weekly optional routines have a cycle-scoped outcome, independent of event lifecycle. */
export function canSkipWeekly(a:Action){return a.period==='weekly'&&a.optional&&!a.ops&&!a.aiCollab}
export function weeklySkipKey(key:string){
 const match=/^taskring_github_v2_gqv4_weekly_(\d{4}-\d{2}-\d{2})_(.+)$/.exec(key)
 if(match)return 'taskring_github_v2_'+match[1]+'_orbit_skip_gqv4_weekly_'+match[2]
 const personal=/^taskring_github_v2_(\d{4}-\d{2}-\d{2})_(.+)_next_week_done$/.exec(key)
 if(personal)return 'taskring_github_v2_'+personal[1]+'_orbit_skip_personal_'+personal[2]
 throw new Error('无效的周常执行键')
}
export function withActionOutcome(a:Action,outcome:LimitedOutcome):Action{
 if(canSkipWeekly(a))return {...a,done:outcome==='DONE',skipped:outcome==='SKIP'}
 return withLimitedOutcome(a,outcome)
}
