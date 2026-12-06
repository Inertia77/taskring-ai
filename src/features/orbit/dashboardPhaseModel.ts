import type {Action,OrbitData} from './orbitData'
import {actionableLimited,executionStats,dueSoonActions} from './orbitStats'
import {isSettled} from './limitedOutcome'
export const inDashboard=(a:Action)=>a.domain!=='游戏'||(a.tier!==undefined&&a.tier>=1&&a.tier<=4)
export function phaseProgress(rows:Action[],optional:boolean,now:number){
 const scope=rows.filter(a=>inDashboard(a)&&a.optional===optional)
 const regular=scope.filter(a=>a.period!=='limited')
 const daily=executionStats(regular.filter(a=>a.period==='daily'||a.period==='sequence'))
 const weekly=executionStats(regular.filter(a=>a.period==='weekly'))
 const pending=scope.filter(a=>a.period==='limited'&&!isSettled(a))
 const ready=pending.filter(a=>actionableLimited(a,now))
 return {daily,weekly,limited:{ready:ready.length,waiting:pending.length-ready.length},dueSoon:dueSoonActions(pending,now)}
}
export function dashboardDecision(data:OrbitData,now:number){
 const required=data.actions.filter(a=>a.required&&!a.optional&&inDashboard(a))
 const personal=required.filter(a=>a.domain!=='游戏'&&!a.done).length
 const games=required.filter(a=>a.domain==='游戏'&&!a.done).length
 const necessary=phaseProgress(data.actions,false,now)
 const urgent=necessary.dueSoon.find(a=>a.deadlineMs!-now<24*3600000)
 const weekClosing=new Date(data.date+'T00:00:00Z').getUTCDay()===0
 const personalWeekly=phaseProgress(data.actions.filter(a=>a.domain!=='游戏'),false,now).weekly
 const gameWeekly=phaseProgress(data.actions.filter(a=>a.domain==='游戏'),false,now).weekly
 const kind=urgent?'urgent':personal?'personal':games?'games':weekClosing&&personalWeekly.done<personalWeekly.total?'weekly-personal':weekClosing&&gameWeekly.done<gameWeekly.total?'weekly-games':'clear'
 return {personal,games,necessary,urgent,weekClosing,kind} as const
}
