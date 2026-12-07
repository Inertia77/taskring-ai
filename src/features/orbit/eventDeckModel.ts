import type {Action,OrbitData} from './orbitData'
import {actionableLimited,deadlineBand,dueSoonActions,limitedGroup} from './orbitStats'
export const eventBands=[{key:'critical',label:'24小时内',en:'CRITICAL'},{key:'soon',label:'1–3天',en:'WARNING'},{key:'week',label:'3–7天',en:'APPROACHING'},{key:'later',label:'7天以上',en:'OPEN WINDOW'},{key:'unknown',label:'期限待核实',en:'UNKNOWN DEADLINE'},{key:'blocked',label:'未就绪',en:'STANDBY'},{key:'processed',label:'已处理',en:'ARCHIVE'}] as const
export type EventBand=typeof eventBands[number]['key']
export const isEvent=(a:Action)=>a.domain==='游戏'&&a.period==='limited'&&a.tier!==undefined&&a.tier>=1&&a.tier<=4
export function eventBand(a:Action,now:number):EventBand{
 const state=limitedGroup(a,now)
 if(state!=='ready')return state
 if(a.deadlineMs===undefined||!Number.isFinite(a.deadlineMs))return 'unknown'
 return a.deadlineMs-now>=7*24*3600000?'later':deadlineBand(a.deadlineMs-now)
}
export function sortEvents(rows:Action[],now:number){return rows.slice().sort((a,b)=>eventBands.findIndex(x=>x.key===eventBand(a,now))-eventBands.findIndex(x=>x.key===eventBand(b,now))||(a.deadlineMs??Infinity)-(b.deadlineMs??Infinity)||a.id.localeCompare(b.id))}
export function eventSummary(rows:Action[],now:number){const events=rows.filter(isEvent),ready=events.filter(a=>actionableLimited(a,now)),blocked=events.filter(a=>limitedGroup(a,now)==='blocked');return {ready:ready.length,blocked:blocked.length,total:ready.length+blocked.length,urgent:dueSoonActions(events,now).length}}
export function eventGameName(data:OrbitData,a:Action){return data.games.find(g=>g.game_key===a.game)?.game_name??a.game??'游戏'}
