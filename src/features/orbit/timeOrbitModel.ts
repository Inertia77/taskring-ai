import type {TimeLog} from './orbitData'
const DAY=86400000
export const timeLabels:Record<string,string>={game:'游戏',language:'语言与音乐',it_ai:'IT / AI',science:'自然科学',creator:'创作',body:'身体',economy:'经济',life:'生活'}
export const timeColors:Record<string,string>={game:'#eac47d',language:'#b6a0ef',it_ai:'#8cc1ef',science:'#70d1bd',creator:'#dd97a7',body:'#9cd69b',economy:'#e3ac86',life:'#9ca9c2'}
export const categoryColor=(category:string)=>timeColors[category]||'#8298b1'
export function dateShift(date:string,days:number){return new Date(Date.parse(date+'T00:00:00Z')+days*DAY).toISOString().slice(0,10)}
export function businessStart(date:string){return Date.parse(date+'T04:00:00+09:00')}
export function projectTimeDay(logs:TimeLog[],date:string){
 const start=businessStart(date),end=start+DAY
 const records=logs.flatMap(log=>{
  const from=Date.parse(log.started_at),to=Date.parse(log.ended_at)
  if(!Number.isFinite(from)||!Number.isFinite(to)||to<=from||to<=start||from>=end)return []
  return [{log,from:Math.max(from,start),to:Math.min(to,end),clipped:from<start||to>end}]
 }).sort((a,b)=>a.from-b.from||a.to-b.to||a.log.id.localeCompare(b.log.id))
 const changes=new Map<number,{add:string[];remove:string[]}>()
 const at=(x:number)=>{if(!changes.has(x))changes.set(x,{add:[],remove:[]});return changes.get(x)!}
 for(const r of records){at(r.from).add.push(r.log.category);at(r.to).remove.push(r.log.category)}
 const active=new Map<string,number>(),segments:{from:number;to:number;category:string;overlap:boolean}[]=[]
 let last=start,covered=0,overlap=0
 for(const [time,change] of [...changes].sort((a,b)=>a[0]-b[0])){
  const count=[...active.values()].reduce((sum,n)=>sum+n,0)
  if(time>last&&count){segments.push({from:last,to:time,category:count>1?'overlap':[...active.keys()][0],overlap:count>1});covered+=time-last;if(count>1)overlap+=time-last}
  for(const k of change.remove){const n=(active.get(k)||0)-1;if(n<=0)active.delete(k);else active.set(k,n)}
  for(const k of change.add)active.set(k,(active.get(k)||0)+1)
  last=time
 }
 const categories:Record<string,number>={}
 for(const r of records)categories[r.log.category]=(categories[r.log.category]||0)+(r.to-r.from)
 return {start,end,records,segments,covered,overlap,total:Object.values(categories).reduce((s,n)=>s+n,0),categories}
}
export function projectTimeRange(logs:TimeLog[],last:string,count:number){
 return Array.from({length:count},(_,i)=>{const date=dateShift(last,i-count+1);return {date,...projectTimeDay(logs,date)}})
}
export function durationLabel(ms:number){const m=Math.round(ms/60000);return m<60?m+'分':Math.floor(m/60)+'小时'+(m%60?' '+m%60+'分':'')}
export function jstClock(ms:number){return new Date(ms).toLocaleTimeString('ja-JP',{timeZone:'Asia/Tokyo',hour:'2-digit',minute:'2-digit'})}
