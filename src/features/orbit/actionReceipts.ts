import type {Action,OrbitData} from './orbitData'
import {limitedOutcome,canSkipWeekly,type LimitedOutcome} from './limitedOutcome'
export type ReceiptEntry={id:string;before:boolean|LimitedOutcome;after:string}
export type Receipt={id:string;date:string;at:string;title:string;verb:string;entries:ReceiptEntry[];touched:string[]}
const storeKey=(uid:string)=>'taskring-orbit-recent-v1:'+encodeURIComponent(uid)
const maxRecords=40
export function fingerprint(a:Action){return JSON.stringify([a.done,!!a.skipped,a.ops?.updated_at,a.stateStamp,a.configRevision,a.stepStamp,a.keys,a.sequence,a.steps?.map(s=>[s.key,s.done])])}
export function makeReceipt(id:string,date:string,actions:Action[],result:OrbitData,value:boolean,outcome?:LimitedOutcome,stepKey?:string):Receipt{
 const title=actions.length===1?(stepKey?actions[0].steps?.find(s=>s.key===stepKey)?.title||actions[0].title:actions[0].title):actions.length+' 项任务'
 const verb=outcome==='SKIP'?'已标记不做':outcome==='NONE'||!value?'已取消勾选':'已标记完成'
 const entries=stepKey?[]:actions.flatMap(a=>{const current=result.actions.find(x=>x.id===a.id);return current&&(a.period==='limited'||a.period!=='sequence'&&!a.sequence&&(a.keys?.length||0)<=1)?[{id:a.id,before:a.period==='limited'||canSkipWeekly(a)&&outcome?limitedOutcome(a):a.done,after:fingerprint(current)}]:[]})
 return {id,date,at:new Date().toISOString(),title,verb,entries:entries.length===actions.length?entries:[],touched:actions.map(a=>a.id)}
}
export function readReceipts(uid:string):Receipt[]{try{const data:unknown=JSON.parse(localStorage.getItem(storeKey(uid))||'[]');if(!Array.isArray(data))return [];return data.filter((r):r is Receipt=>!!r&&typeof r.id==='string'&&typeof r.date==='string'&&typeof r.at==='string'&&typeof r.title==='string'&&typeof r.verb==='string'&&Array.isArray(r.touched)&&r.touched.every((id:unknown)=>typeof id==='string')&&Array.isArray(r.entries)&&r.entries.every((e:ReceiptEntry)=>e&&typeof e.id==='string'&&typeof e.after==='string'&&[true,false,'NONE','DONE','SKIP'].includes(e.before))).slice(0,maxRecords)}catch{return []}}
export function saveReceipts(uid:string,rows:Receipt[]){try{localStorage.setItem(storeKey(uid),JSON.stringify(rows.slice(0,maxRecords)))}catch{/* history is best-effort local only */}}
export function addReceipt(rows:Receipt[],r:Receipt){return [r,...rows.filter(x=>x.id!==r.id)].slice(0,maxRecords)}
export function restoreReceipt(r:Receipt,rows:Receipt[],data:OrbitData|undefined){
 if(!data||r.date!==data.date||!r.entries.length)return null
 const index=rows.findIndex(x=>x.id===r.id)
 if(index<0||rows.slice(0,index).some(x=>x.touched.some(id=>r.touched.includes(id))))return null
 const actions=r.entries.map(e=>data.actions.find(a=>a.id===e.id&&fingerprint(a)===e.after))
 if(actions.some(a=>!a)||new Set(r.entries.map(e=>e.before)).size!==1)return null
 if(actions.some(a=>a&&(typeof r.entries[0].before==='string'?a.period!=='limited'&&!canSkipWeekly(a):a.period==='limited')))return null
 return {actions:actions as Action[],before:r.entries[0].before}
}
