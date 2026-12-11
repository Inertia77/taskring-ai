import type {Action,Domain} from './orbitData'
import {isSettled} from './limitedOutcome'
import {executionStats} from './orbitStats'
export type PersonalPeriod='daily'|'weekly'
export type WeeklyLane='sprint'|'steady'|'wait'|'optional'
export type LaneFilter='all'|WeeklyLane
export const weeklyLanes=[['sprint','速攻'],['steady','中速'],['wait','等待'],['optional','可选']] as const
export const personalDomains=['事务','成长','生活','事业'] as const
export function weeklyLane(a:Action):WeeklyLane{
 if(a.optional)return 'optional'
 return a.lane==='sprint'||a.lane==='steady'||a.lane==='wait'?a.lane:a.domain==='游戏'?'sprint':'steady'
}
export function personalActions(actions:Action[],period:PersonalPeriod,domain:Domain|'全部'='全部'){
 return actions.filter(a=>!a.aiCollab&&a.domain!=='游戏'&&(domain==='全部'||a.domain===domain)&&(period==='weekly'?a.period==='weekly':a.period==='daily'||a.period==='sequence'))
}
export function personalProgress(actions:Action[]){return executionStats(actions.filter(a=>!a.aiCollab&&!a.optional))}
export function laneMatches(a:Action,lane:LaneFilter){return lane==='all'||weeklyLane(a)===lane}
export function laneCounts(actions:Action[]){
 const pending=actions.filter(a=>a.period==='weekly'&&!isSettled(a))
 return {all:pending.length,sprint:pending.filter(a=>weeklyLane(a)==='sprint').length,steady:pending.filter(a=>weeklyLane(a)==='steady').length,wait:pending.filter(a=>weeklyLane(a)==='wait').length,optional:pending.filter(a=>weeklyLane(a)==='optional').length}
}
