import type {DevelopmentProgress} from './developmentModel'
import {validateDevelopmentPolicy,type DevelopmentPolicy} from './developmentPolicy'
import type {ChronicleDay} from './chronicleModel'
export const developmentWeek=(date:string)=>{const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10)}
export type WeeklyDevelopment={version:1;week:string;policy:DevelopmentPolicy;exerciseDays:number;exerciseTarget:number;ventureDays:number;creatorDays:number;economyDays:number;ventureCovered:boolean}
export function captureWeeklyDevelopment(date:string,p?:DevelopmentProgress):WeeklyDevelopment|undefined{
 if(!p?.active)return undefined
 return {version:1,week:developmentWeek(date),policy:{...p.policy,exerciseDays:[...p.policy.exerciseDays],ventureDays:[...p.policy.ventureDays]},exerciseDays:p.exerciseDays,exerciseTarget:p.exerciseTarget,ventureDays:p.ventureDays,creatorDays:p.creatorDays,economyDays:p.economyDays,ventureCovered:p.ventureCovered}
}
export function parseWeeklyDevelopment(value:unknown,date:string):WeeklyDevelopment|undefined{
 if(!value||typeof value!=='object'||Array.isArray(value))return undefined
 const w=value as WeeklyDevelopment
 try{
  if(w.version!==1||w.week!==developmentWeek(date)||w.policy.effectiveFrom>w.week)return undefined
  const policy=validateDevelopmentPolicy(w.policy)
  if([w.exerciseDays,w.exerciseTarget,w.ventureDays,w.creatorDays,w.economyDays].some(n=>!Number.isSafeInteger(n)||n<0||n>7)||w.exerciseTarget>policy.exerciseDays.length||w.creatorDays>w.ventureDays||w.economyDays>w.ventureDays||w.ventureDays>w.creatorDays+w.economyDays||typeof w.ventureCovered!=='boolean')return undefined
  const covered=w.creatorDays>=policy.creatorDays&&w.economyDays>=policy.economyDays&&w.ventureDays>=policy.creatorDays+policy.economyDays
  if(w.ventureCovered!==covered)return undefined
  return {...w,policy}
 }catch{return undefined}
}
export const weeklyExerciseEarned=(w:WeeklyDevelopment)=>w.policy.exerciseEnabled&&w.exerciseTarget>0&&w.exerciseDays>=w.exerciseTarget
export const weeklyVentureEarned=(w:WeeklyDevelopment)=>w.policy.ventureEnabled&&w.policy.ventureDays.length>0&&w.ventureCovered&&w.ventureDays>=w.policy.ventureDays.length
// The most recent confirmed observation, never today's policy applied to old weeks.
// A missed Sunday remains explicitly a partial observation, not a reconstructed final result.
export function weeklyHistory(rows:ChronicleDay[]){
 const byWeek=new Map<string,{date:string;observedAt:string;configRevision:number;development:WeeklyDevelopment}>()
 for(const r of rows){const w=parseWeeklyDevelopment(r.snapshot.development,r.date);if(!w)continue;const old=byWeek.get(w.week);if(!old||old.date<r.date||old.date===r.date&&old.observedAt<r.observedAt)byWeek.set(w.week,{date:r.date,observedAt:r.observedAt,configRevision:r.configRevision,development:w})}
 return [...byWeek.values()].sort((a,b)=>b.development.week.localeCompare(a.development.week))
}
