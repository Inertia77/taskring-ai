// Calendar dates are JST civil days; precise timestamps are absolute instants.
// Never infer a timezone for a timestamp that lacks one.
const DATE=/^\d{4}-\d{2}-\d{2}$/
const TIMESTAMP=/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/i
function validDate(s:string){
 if(!DATE.test(s))return false
 const ms=Date.parse(s+'T00:00:00Z')
 return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===s
}
function parseBoundary(instant:string|null,day:string|null,end:boolean):number|null{
 if(instant!==null&&instant!==''){
  if(!TIMESTAMP.test(instant)||!validDate(instant.slice(0,10)))return NaN
  return Date.parse(instant)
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
 const invalid=(start!==null&&!Number.isFinite(start))||(end!==null&&!Number.isFinite(end))||(start!==null&&end!==null&&end<start)
 const verified=o.verification==='CONFIRMED'&&!invalid
 const waiting=start!==null&&Number.isFinite(start)?start>now:o.lifecycle_status==='UPCOMING'
 const state=completed?'done':!verified?'verify':waiting?'upcoming':end!==null&&end<now?'expired':'ready'
 return {state,deadlineMs:verified&&end!==null?end:undefined,dateOnly:!endInstant&&!!o.deadline_date}
}
export function formatOpsDeadline(ms:number|undefined,dateOnly=false){
 if(ms===undefined||!Number.isFinite(ms))return '期限待确认'
 const jst=new Date(ms+9*3600000).toISOString()
 return dateOnly?'截止 '+jst.slice(0,10)+'（全天 JST）':'截止 '+jst.slice(0,16).replace('T',' ')+' JST'
}
