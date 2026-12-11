import {domainLabel} from './domainLabel'
import type {Domain,OrbitData} from './orbitData'
import {countingUnits} from './dailyBundleModel'
import {inDashboard,phaseProgress} from './dashboardPhaseModel'
export type Focus={key:string;label:string;color:string;count:number;domain:Domain;tier?:number}
const domains=[{key:'事务',color:'#82c9ff'},{key:'事业',color:'#e8c98c'},{key:'成长',color:'#baa5fc'},{key:'生活',color:'#72dbbc'}] as const
const tiers=[{tier:1,label:'α 核心',color:'#e9ca89'},{tier:2,label:'β 伴随',color:'#b7a1ef'},{tier:3,label:'γ 专项',color:'#87b8e9'},{tier:4,label:'δ 观测',color:'#75cdb4'}]
const actionOrder=['事务','生活','成长','事业','1','2','3','4']
export function intelligence(data:OrbitData,now:number){
 const rows=countingUnits(data.actions.filter(a=>inDashboard(a)&&!a.optional&&a.period!=='limited'))
 const daily=rows.filter(a=>a.required&&(a.period==='daily'||a.period==='sequence'))
 const pending=daily.filter(a=>!a.done)
 const focus:Focus[]=[...domains.map(d=>({key:d.key,label:domainLabel(d.key),color:d.color,count:pending.filter(a=>a.domain===d.key).length,domain:d.key})),...tiers.map(t=>({key:String(t.tier),label:t.label,color:t.color,count:pending.filter(a=>a.domain==='游戏'&&a.tier===t.tier).length,domain:'游戏' as const,tier:t.tier}))].filter(x=>x.count>0).sort((a,b)=>b.count-a.count)
 const fronts=(game:boolean)=>{
  const scope=rows.filter(a=>(a.domain==='游戏')===game)
  const stats=phaseProgress(scope,false,now)
  const remaining=scope.filter(a=>a.required&&!a.done&&(a.period==='daily'||a.period==='sequence')).length
  const weekly=stats.weekly.total-stats.weekly.done
  const has=scope.length>0
  const status=remaining?'待收尾':weekly?'周常待收尾':has?'已清空':'无必要任务'
  return {remaining,weekly,status,has}
 }
 const personal=fronts(false),games=fronts(true)
 const weekClosing=new Date(data.date+'T00:00:00Z').getUTCDay()===0
 const complete=daily.length>0&&pending.length===0
 const allClear=pending.length===0&&personal.weekly+games.weekly===0
 const steps:({kind:'daily';focus:Focus}|{kind:'weekly';game:boolean;count:number}|{kind:'free'})[]=[]
 // Concentration measures workload; navigation follows the user's fixed priority.
 for(const f of focus.slice().sort((a,b)=>actionOrder.indexOf(a.key)-actionOrder.indexOf(b.key)))steps.push({kind:'daily',focus:f})
 const weeks=()=>{if(personal.weekly)steps.push({kind:'weekly',game:false,count:personal.weekly});if(games.weekly)steps.push({kind:'weekly',game:true,count:games.weekly})}
 weeks()
 steps.push({kind:'free'})
 return {focus,remaining:pending.length,personal,games,weekClosing,complete,allClear,steps,dailyTotal:daily.length}
}
