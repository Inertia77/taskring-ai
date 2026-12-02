import type {Action} from './orbitData'
export function gameProgress(actions:Action[],now=Date.now()){
 const regular=actions.filter(a=>!a.optional&&(a.period==='daily'||a.period==='weekly'))
 const daily=regular.filter(a=>a.period==='daily'),weekly=regular.filter(a=>a.period==='weekly')
 const pendingLimited=actions.filter(a=>a.period==='limited'&&!a.done)
 const limited=pendingLimited.filter(a=>!a.disabled)
 const urgent=limited.filter(a=>!a.disabled&&a.deadlineMs!==undefined&&a.deadlineMs>=now&&a.deadlineMs-now<=48*3600000).sort((a,b)=>a.deadlineMs!-b.deadlineMs!)
 const measure=(rows:Action[])=>({done:rows.filter(a=>a.done).length,total:rows.length})
 return {daily:measure(daily),weekly:measure(weekly),regular:measure(regular),all:measure(actions),limited:limited.length,blockedLimited:pendingLimited.length-limited.length,urgent}
}
export function executionStats(actions:Action[]){const done=actions.filter(a=>a.done).length;return {done,total:actions.length}}
