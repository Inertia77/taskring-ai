import {businessDate,weekDate,type TimeLog} from './orbitData'
export const vitalityGoals={strengthDays:2,strengthMinutes:15,cardioMinutes:60} as const
export const activityTitles={strength:'运动｜力量',cardio:'运动｜有氧',mobility:'运动｜活动度'} as const
export type ActivityKind=keyof typeof activityTitles
/** Count only explicitly recorded exercise, never infer from a checkbox or generic body time. */
export function vitalityProgress(logs:TimeLog[],date:string,goals:{strengthDays:number;strengthMinutes:number;cardioMinutes:number}=vitalityGoals){
 const week=weekDate(date),strength=new Map<string,number>()
 let cardio=0,mobility=0,total=0
 for(const l of logs){
  if(l.category!=='body'||l.status==='cancelled'||!Number.isFinite(Date.parse(l.ended_at)))continue
  const day=businessDate(Date.parse(l.ended_at))
  if(day<week||day>date)continue
  const m=Number.isFinite(l.duration_minutes)?Math.max(0,l.duration_minutes):0
  if(l.title===activityTitles.strength){strength.set(day,(strength.get(day)||0)+m);total+=m}
  else if(l.title===activityTitles.cardio){cardio+=m;total+=m}
  else if(l.title===activityTitles.mobility){mobility+=m;total+=m}
 }
 const strengthDays=[...strength.values()].filter(m=>m>=goals.strengthMinutes).length
 const yesterday=new Date(date+'T00:00:00Z');yesterday.setUTCDate(yesterday.getUTCDate()-1)
 const recentStrength=(strength.get(date)||0)>0||(strength.get(yesterday.toISOString().slice(0,10))||0)>0
 const recommended:ActivityKind=strengthDays<goals.strengthDays&&!recentStrength?'strength':cardio<goals.cardioMinutes?'cardio':'mobility'
 return {strengthDays,cardio,mobility,total,recommended}
}
