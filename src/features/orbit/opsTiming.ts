// Board eligibility uses the same JST civil-day contract as Classic.
// Source timestamps are preserved separately for actionable deadline warnings.
const DATE=/^\d{4}-\d{2}-\d{2}$/
const TIMESTAMP=/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/i
const jstDay=(ms:number)=>new Date(ms+9*3600000).toISOString().slice(0,10)
function validDate(s:string){
 if(!DATE.test(s))return false
 const ms=Date.parse(s+'T00:00:00Z')
 return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===s
}
function parseBoundary(instant:string|null,day:string|null,end:boolean):number|null{
 if(instant!==null&&instant!==''){
  if(!TIMESTAMP.test(instant)||!validDate(instant.slice(0,10))||Number(instant.slice(11,13))>=24)return NaN
  return Date.parse(instant.replace(' ','T'))
 }
 if(!day)return null
 if(!validDate(day))return NaN
 const midnight=Date.parse(day+'T00:00:00+09:00')
 return end?midnight+86400000-1:midnight
}
export type OpsTiming={open_at:string|null;open_date:string|null;deadline_at:string|null;deadline_date:string|null;claim_end_at:string|null;gameplay_end_at:string|null;lifecycle_status:string;verification:string}
export function resolveOpsTiming(o:OpsTiming,now:number,completed=false){
 const endInstant=o.claim_end_at||o.deadline_at||o.gameplay_end_at
 const start=parseBoundary(o.open_at,o.open_date,false),end=parseBoundary(endInstant,o.deadline_date,true)
 const invalidBoundary=(start!==null&&!Number.isFinite(start))||(end!==null&&!Number.isFinite(end))||(start!==null&&end!==null&&end<start)||!!o.open_date&&!validDate(o.open_date)||!!o.deadline_date&&!validDate(o.deadline_date)
 const startDay=o.open_date||(start!==null&&Number.isFinite(start)?jstDay(start):null)
 const endDay=o.deadline_date||(end!==null&&Number.isFinite(end)?jstDay(end):null)
 const verified=o.verification==='CONFIRMED'&&!invalidBoundary&&!(startDay&&endDay&&endDay<startDay)
 const today=jstDay(now)
 const waiting=startDay?startDay>today:o.lifecycle_status==='UPCOMING'
 const state=completed?'done':!verified?'verify':waiting?'upcoming':endDay&&endDay<today?'expired':'ready'
 const timeHint=state==='ready'&&start!==null&&start>now?' · 今日稍后实际开放':state==='ready'&&end!==null&&end<now?' · 实际截止已过，仅补记完成':''
 return {state,openMs:verified&&start!==null?start:undefined,deadlineMs:verified&&end!==null?end:undefined,dateOnly:!endInstant&&!!o.deadline_date,timeHint}
}
export function formatOpsDeadline(ms:number|undefined,dateOnly=false){
 if(ms===undefined||!Number.isFinite(ms))return '期限待确认'
 const jst=new Date(ms+9*3600000).toISOString()
 return dateOnly?'截止 '+jst.slice(0,10)+'（全天 JST）':'截止 '+jst.slice(0,16).replace('T',' ')+' JST'
}
