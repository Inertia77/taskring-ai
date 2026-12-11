import {capturePrimaryWeights,primaryWeightsForDate,weightedFraction} from './primaryWeightModel'
import type {OrbitData} from './orbitData'
import {businessDate} from './orbitData'
import {inDashboard} from './dashboardPhaseModel'
import {executionStats} from './orbitStats'
export type OrbitRank='A'|'A+'|'S'|'S+'|'voyaging'
export const rankInfo:Record<OrbitRank,{label:string;color:string}>={
 voyaging:{label:'航行中',color:'#90a9c2'},
 A:{label:'星轨归位',color:'#70dbc9'},
 'A+':{label:'星辉加护',color:'#84bce9'},
 S:{label:'星域共鸣',color:'#b4a0f6'},
 'S+':{label:'群星加冕',color:'#f5d68f'}
}
export function ascensionProgress(data:OrbitData){
 const rows=data.actions.filter(inDashboard)
 const daily=rows.filter(a=>a.period==='daily'||a.period==='sequence')
 const required=daily.filter(a=>a.required&&!a.optional)
 const primary=executionStats(required)
 const policy=data.primaryWeightPolicy??primaryWeightsForDate(data.date,data.workspace?.configuration.primaryWeightPolicies)
 const weightedPrimary=policy?capturePrimaryWeights(required,policy):undefined
 const primaryRatio=weightedPrimary?weightedFraction(weightedPrimary):primary.total?primary.done/primary.total:null
 const free=executionStats(daily.filter(a=>a.optional))
 const eventIds=new Set(rows.filter(a=>a.domain==='游戏'&&a.period==='limited'&&a.done&&!a.skipped&&a.ops?.user_action==='DONE'&&!!a.ops.archived_at&&Number.isFinite(Date.parse(a.ops.archived_at))&&businessDate(Date.parse(a.ops.archived_at))===data.date).map(a=>a.id))
 const starlight=eventIds.size
 const aligned=primary.total>0&&primary.done===primary.total
 const explored=free.total>0&&free.done===free.total
 const rank:OrbitRank=!aligned?'voyaging':explored?(starlight?'S+':'S'):(starlight?'A+':'A')
 return {rank,primary,free,starlight,weightedPrimary,primaryRatio}
}
