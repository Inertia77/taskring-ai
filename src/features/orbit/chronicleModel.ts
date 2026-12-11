import {weightedPercent,type WeightedPrimary} from './primaryWeightModel'
import {ascensionProgress,type OrbitRank} from './ascensionModel'
import {inDashboard} from './dashboardPhaseModel'
import {executionStats} from './orbitStats'
import {businessDate,type OrbitData} from './orbitData'
import {captureWeeklyDevelopment,type WeeklyDevelopment} from './weeklyChronicleModel'
type Count={done:number;total:number}
export type ChronicleScope={id:string;title:string;domain:string;period:string;done:boolean;optional:boolean}
export type ChronicleSnapshot={version:1;rank:OrbitRank;primary:Count;free:Count;starlight:number;domains:{label:string;primary:Count;free:Count}[];scope:ChronicleScope[];development?:WeeklyDevelopment;weightedPrimary?:WeightedPrimary}
export type ChronicleDay={date:string;observedAt:string;configRevision:number;stateRevision:number;snapshot:ChronicleSnapshot}
export function captureSnapshot(data:OrbitData):ChronicleSnapshot{
 const {rank,primary,free,starlight,weightedPrimary}=ascensionProgress(data)
 const daily=data.actions.filter(a=>inDashboard(a)&&(a.period==='daily'||a.period==='sequence'))
 const domains=[{label:'生命维护',rows:daily.filter(a=>a.domain==='生活')},{label:'双轨学习',rows:daily.filter(a=>a.domain==='成长')},{label:'游戏星域',rows:daily.filter(a=>a.domain==='游戏')},{label:'事业推进',rows:daily.filter(a=>a.domain==='事业')},{label:'其他历史领域',rows:daily.filter(a=>a.domain==='事务')}].filter(d=>d.rows.length).map(d=>({label:d.label,primary:executionStats(d.rows.filter(a=>a.required&&!a.optional)),free:executionStats(d.rows.filter(a=>a.optional))}))
 const eventRows=data.actions.filter(a=>inDashboard(a)&&a.domain==='游戏'&&a.period==='limited'&&a.done&&!a.skipped&&a.ops?.user_action==='DONE'&&!!a.ops.archived_at&&Number.isFinite(Date.parse(a.ops.archived_at))&&businessDate(Date.parse(a.ops.archived_at))===data.date)
 const scope=[...daily,...eventRows].map(a=>({id:a.id,title:a.title,domain:a.domain,period:a.period,done:a.done&&!a.skipped,optional:a.optional})).sort((a,b)=>a.id.localeCompare(b.id))
 const development=captureWeeklyDevelopment(data.date,data.development)
 return {version:1,rank,primary,free,starlight,domains,scope,...(development?{development}:{}),...(weightedPrimary?{weightedPrimary}:{})}
}
export const percent=(c:Count)=>c.total?Math.round(c.done/c.total*100):null
export const primaryPercent=(s:ChronicleSnapshot)=>s.weightedPrimary?weightedPercent(s.weightedPrimary):percent(s.primary)
export function monthDays(month:string){
 const start=new Date(month+'-01T00:00:00Z'),end=new Date(start);end.setUTCMonth(end.getUTCMonth()+1)
 return {offset:(start.getUTCDay()+6)%7,days:Array.from({length:(end.getTime()-start.getTime())/86400000},(_,i)=>month+'-'+String(i+1).padStart(2,'0'))}
}
export function shiftMonth(month:string,amount:number){const d=new Date(month+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+amount);return d.toISOString().slice(0,7)}
export function dateAgo(date:string,days:number){const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-days);return d.toISOString().slice(0,10)}
export function chronicleSummary(rows:ChronicleDay[]){
 return {observed:rows.length,aligned:rows.filter(r=>r.snapshot.rank!=='voyaging').length,explored:rows.filter(r=>r.snapshot.rank==='S'||r.snapshot.rank==='S+').length,crowned:rows.filter(r=>r.snapshot.rank==='S+').length,starlight:rows.reduce((s,r)=>s+r.snapshot.starlight,0)}
}
