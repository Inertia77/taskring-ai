import {isSettled} from './limitedOutcome'
import type {Action} from './orbitData'
export const HOUR=3600000
// A board checkbox can be available throughout its JST day. The radar only
// counts events currently actionable within their actual official window.
export function actionableLimited(a:Action,now:number){
 return a.period==='limited'&&!isSettled(a)&&!a.disabled&&(!a.opsState||a.opsState==='ready')&&(a.openMs===undefined||a.openMs<=now)&&(a.deadlineMs===undefined||a.deadlineMs>=now)
}
export function isDueSoon(a:Action,now:number){
 return actionableLimited(a,now)&&typeof a.deadlineMs==='number'&&Number.isFinite(a.deadlineMs)&&a.deadlineMs>=now&&a.deadlineMs-now<7*24*HOUR
}
export function dueSoonActions(actions:Action[],now=Date.now()){
 return actions.filter(a=>isDueSoon(a,now)).sort((a,b)=>a.deadlineMs!-b.deadlineMs!||a.id.localeCompare(b.id))
}
export function deadlineBand(ms:number){return ms<24*HOUR?'critical':ms<72*HOUR?'soon':'week'}
export function remainingLabel(ms:number){const h=Math.max(0,Math.floor(ms/HOUR));return h>=24?Math.floor(h/24)+' 天'+(h%24?' '+h%24+' 小时':''):h>0?h+' 小时': '不足 1 小时'}
export function gameProgress(actions:Action[],now=Date.now()){
 const regular=actions.filter(a=>!a.optional&&(a.period==='daily'||a.period==='weekly'))
 const daily=regular.filter(a=>a.period==='daily'),weekly=regular.filter(a=>a.period==='weekly')
 const pendingLimited=actions.filter(a=>a.period==='limited'&&!isSettled(a))
 const limited=pendingLimited.filter(a=>actionableLimited(a,now))
 const urgent=limited.filter(a=>!a.disabled&&a.deadlineMs!==undefined&&a.deadlineMs>=now&&a.deadlineMs-now<=48*3600000).sort((a,b)=>a.deadlineMs!-b.deadlineMs!)
 const measure=(rows:Action[])=>({done:rows.filter(a=>a.done).length,total:rows.length})
 return {daily:measure(daily),weekly:measure(weekly),regular:measure(regular),all:measure(actions.filter(a=>!a.skipped)),limited:limited.length,blockedLimited:pendingLimited.length-limited.length,urgent,dueSoon:dueSoonActions(actions,now)}
}
export function executionStats(actions:Action[]){const done=actions.filter(a=>a.done).length;return {done,total:actions.length}}
