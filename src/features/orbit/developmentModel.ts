import type {Action,TimeLog} from './orbitData'
export const developmentStart='2026-12-14'
export const exerciseDays=[1,2,3,5,6] as const
export const ventureDays=[1,3,5,6] as const
export type VentureKind='creator'|'economy'
const dateOf=(ms:number)=>new Date(ms+5*3600000).toISOString().slice(0,10)
const weekday=(date:string)=>new Date(date+'T00:00:00Z').getUTCDay()
const weekStart=(date:string)=>new Date(Date.parse(date+'T00:00:00Z')-((weekday(date)+6)%7)*86400000).toISOString().slice(0,10)
export const recoveryKey=(date:string)=>'taskring_github_v2_'+weekStart(date)+'_orbit_recovery_'+date
const exerciseTitles=['运动｜力量','运动｜有氧','运动｜活动度']
type Kind='exercise'|VentureKind
type Segment={start:number;end:number}
function seconds(intervals:Segment[]){let total=0,end=-Infinity;for(const s of [...intervals].sort((a,b)=>a.start-b.start)){total+=Math.max(0,s.end-Math.max(end,s.start));end=Math.max(end,s.end)}return total/1000}
export function developmentProgress(logs:TimeLog[],date:string,restDates:string[]=[]){
 const active=date>=developmentStart,week=weekStart(date)
 const grouped=new Map<string,Record<Kind,Segment[]>>(),results=new Map<string,Set<VentureKind>>()
 for(const l of logs){
  if(l.status==='cancelled'||l.status==='deleted')continue
  const start=Date.parse(l.started_at),end=Date.parse(l.ended_at)
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)continue
  const day=dateOf(end)
  if(day<week||day>date||day<developmentStart)continue
  let kind:Kind|undefined
  if(l.category==='body'&&exerciseTitles.includes(l.title))kind='exercise'
  else if(l.category==='creator'&&/^创作(推进|成果)｜.+/.test(l.title))kind='creator'
  else if(l.category==='economy'&&/^经济(推进|成果)｜.+/.test(l.title))kind='economy'
  if(!kind)continue
  const row=grouped.get(day)||{exercise:[],creator:[],economy:[]};row[kind].push({start,end});grouped.set(day,row)
  if(kind!=='exercise'&&/^(创作|经济)成果｜.{4,}/.test(l.title.trim())){const r=results.get(day)||new Set<VentureKind>();r.add(kind);results.set(day,r)}
 }
 const daily=(day:string,kind:Kind)=>seconds(grouped.get(day)?.[kind]||[])
 const qualifies=(day:string,kind:VentureKind)=>daily(day,kind)>=1200||!!results.get(day)?.has(kind)
 const dates=[...grouped.keys()]
 const exDays=dates.filter(d=>daily(d,'exercise')>=900).length
 const creator=dates.filter(d=>qualifies(d,'creator')),economy=dates.filter(d=>qualifies(d,'economy'))
 const ventureCount=new Set([...creator,...economy]).size
 const covered=creator.length>=2&&economy.length>=1&&new Set([...creator,...economy]).size>=3
 const restToday=restDates.includes(date)
 const exRequired=active&&exerciseDays.some(x=>x===weekday(date))&&!restToday
 const ventureRequired=active&&ventureDays.some(x=>x===weekday(date))
 const target=Math.max(0,5-new Set(restDates.filter(d=>d>=week&&d<=date&&exerciseDays.some(x=>x===weekday(d))&&daily(d,'exercise')<900)).size)
 const recommended:VentureKind=economy.length===0?'economy':creator.length<2?'creator':'creator'
 return {active,exerciseRequired:exRequired,exerciseRest:restToday,exerciseSeconds:daily(date,'exercise'),exerciseDone:daily(date,'exercise')>=900,exerciseDays:exDays,exerciseTarget:target,ventureRequired,ventureDone:qualifies(date,'creator')||qualifies(date,'economy'),creatorSeconds:daily(date,'creator'),economySeconds:daily(date,'economy'),creatorToday:qualifies(date,'creator'),economyToday:qualifies(date,'economy'),creatorDays:creator.length,economyDays:economy.length,ventureDays:ventureCount,ventureCovered:covered,ventureWeekDone:ventureCount>=4&&covered,recommended}
}
export type DevelopmentProgress=ReturnType<typeof developmentProgress>
export function developmentActions(p:DevelopmentProgress,date:string):Action[]{
 if(!p.active)return []
 const row=(id:string,title:string,domain:Action['domain'],period:'daily'|'weekly',done:boolean,note:string):Action=>({id:'development:'+id+':'+(period==='daily'?date:weekStart(date)),title,domain,period,required:true,optional:false,done,disabled:true,development:true,note})
 return [...(p.exerciseRequired?[row('exercise','身体激活｜15分钟','生活','daily',p.exerciseDone,'实际运动累计15分钟，自动完成。')]:[]),...(p.ventureRequired?[row('venture','事业推进｜20分钟或实质成果','事业','daily',p.ventureDone,'经济战略或创作事业任选其一，实际记录自动完成。')]:[]),row('exercise-week','每周身体激活目标','生活','weekly',p.exerciseDays>=p.exerciseTarget,'有效运动日 '+p.exerciseDays+'/'+p.exerciseTarget),row('venture-week','每周事业推进目标','事业','weekly',p.ventureWeekDone,'4个不同推进日，至少2个创作日及另1个经济日。')]
}
