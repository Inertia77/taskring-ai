import type {Action,Domain,OrbitData} from './orbitData'
import {inDashboard,phaseProgress} from './dashboardPhaseModel'
import {actionableLimited,dueSoonActions} from './orbitStats'
import {isSettled} from './limitedOutcome'
export type Focus={key:string;label:string;color:string;count:number;domain:Domain;tier?:number}
const domains=[{key:'事务',color:'#82c9ff'},{key:'成长',color:'#baa5fc'},{key:'生活',color:'#72dbbc'}] as const
const tiers=[{tier:1,label:'α 核心',color:'#e9ca89'},{tier:2,label:'β 伴随',color:'#b7a1ef'},{tier:3,label:'γ 专项',color:'#87b8e9'},{tier:4,label:'δ 观测',color:'#75cdb4'}]
export function intelligence(data:OrbitData,now:number){
 const rows=data.actions.filter(a=>inDashboard(a)&&!a.optional)
 const daily=rows.filter(a=>a.required&&(a.period==='daily'||a.period==='sequence'))
 const pending=daily.filter(a=>!a.done)
 const focus:Focus[]=[...domains.map(d=>({key:d.key,label:d.key,color:d.color,count:pending.filter(a=>a.domain===d.key).length,domain:d.key})),...tiers.map(t=>({key:String(t.tier),label:t.label,color:t.color,count:pending.filter(a=>a.domain==='游戏'&&a.tier===t.tier).length,domain:'游戏' as const,tier:t.tier}))].filter(x=>x.count>0).sort((a,b)=>b.count-a.count)
 const fronts=(game:boolean)=>{
  const scope=rows.filter(a=>(a.domain==='游戏')===game)
  const stats=phaseProgress(scope,false,now)
  const remaining=scope.filter(a=>a.required&&!a.done&&(a.period==='daily'||a.period==='sequence')).length
  const weekly=stats.weekly.total-stats.weekly.done
  const ready=stats.limited.ready,waiting=stats.limited.waiting
  const has=scope.some(a=>a.period!=='limited'||!isSettled(a))
  const status=remaining?'待收尾':ready?'限时待处理':weekly?'周常待收尾':waiting?'限时未就绪':has?'已清空':'无必要任务'
  return {remaining,weekly,ready,waiting,status,has}
 }
 const personal=fronts(false),games=fronts(true)
 const urgent=dueSoonActions(rows,now).find(a=>a.deadlineMs!==undefined&&a.deadlineMs-now<24*3600000)
 const ready=rows.filter(a=>actionableLimited(a,now)).sort((a,b)=>(a.deadlineMs??Infinity)-(b.deadlineMs??Infinity))
 const weekClosing=new Date(data.date+'T00:00:00Z').getUTCDay()===0
 const complete=daily.length>0&&pending.length===0
 const allClear=pending.length===0&&personal.weekly+games.weekly+personal.ready+games.ready+personal.waiting+games.waiting===0
 const steps:({kind:'urgent'|'limited';action:Action}|{kind:'daily';focus:Focus}|{kind:'weekly';game:boolean;count:number}|{kind:'free'})[]=[]
 if(urgent)steps.push({kind:'urgent',action:urgent})
 for(const f of focus)steps.push({kind:'daily',focus:f})
 const weeks=()=>{if(personal.weekly)steps.push({kind:'weekly',game:false,count:personal.weekly});if(games.weekly)steps.push({kind:'weekly',game:true,count:games.weekly})}
 if(weekClosing)weeks()
 const next=ready.find(a=>a.id!==urgent?.id)
 if(next)steps.push({kind:'limited',action:next})
 if(!weekClosing)weeks()
 steps.push({kind:'free'})
 return {focus,remaining:pending.length,personal,games,urgent,weekClosing,complete,allClear,steps,dailyTotal:daily.length}
}
