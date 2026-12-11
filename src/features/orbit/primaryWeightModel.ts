import type {Action} from './orbitData'
import {executionStats} from './orbitStats'
export const weightKeys=['life','study','venture','game'] as const
export type WeightKey=typeof weightKeys[number]
export const weightLabels:Record<WeightKey,string>={life:'生命维护',study:'双轨学习',venture:'事业推进',game:'游戏星域'}
export type PrimaryWeightPolicy={effectiveFrom:string;weights:Record<WeightKey,number>}
export const initialPrimaryWeights:PrimaryWeightPolicy={effectiveFrom:'2026-12-14',weights:{life:25,study:25,venture:25,game:25}}
export function validatePrimaryWeights(v:unknown):PrimaryWeightPolicy{
 if(!v||typeof v!=='object'||Array.isArray(v))throw Error('无效主轨权重')
 const p=v as PrimaryWeightPolicy,d=new Date(p.effectiveFrom+'T00:00:00Z')
 if(Object.keys(p).length!==2||typeof p.effectiveFrom!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(p.effectiveFrom)||!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==p.effectiveFrom||d.getUTCDay()!==1||p.effectiveFrom<initialPrimaryWeights.effectiveFrom)throw Error('权重生效日期必须为有效周一')
 if(!p.weights||typeof p.weights!=='object'||Array.isArray(p.weights)||Object.keys(p.weights).length!==4||weightKeys.some(k=>!Number.isInteger(p.weights[k])||p.weights[k]<1||p.weights[k]>100))throw Error('四个领域的权重均须为1至100的整数')
 return {effectiveFrom:p.effectiveFrom,weights:Object.fromEntries(weightKeys.map(k=>[k,p.weights[k]])) as PrimaryWeightPolicy['weights']}
}
export function primaryWeightPolicies(saved?:PrimaryWeightPolicy[]){
 const versions=new Map([[initialPrimaryWeights.effectiveFrom,initialPrimaryWeights]])
 for(const row of saved||[]){const p=validatePrimaryWeights(row);versions.set(p.effectiveFrom,p)}
 return [...versions.values()].sort((a,b)=>a.effectiveFrom.localeCompare(b.effectiveFrom))
}
export function primaryWeightsForDate(date:string,saved?:PrimaryWeightPolicy[]){return primaryWeightPolicies(saved).filter(p=>p.effectiveFrom<=date).at(-1)}
// Legacy personal obligations remain part of the primary gate and share the life/maintenance weight.
const weightKey=(a:Action):WeightKey=>a.domain==='游戏'?'game':a.domain==='成长'?'study':a.domain==='事业'?'venture':'life'
type Count={done:number;total:number}
export type WeightedPrimary={version:1;policy:PrimaryWeightPolicy;domains:Record<WeightKey,Count>}
export function capturePrimaryWeights(rows:Action[],policy:PrimaryWeightPolicy):WeightedPrimary{
 return {version:1,policy:{effectiveFrom:policy.effectiveFrom,weights:{...policy.weights}},domains:Object.fromEntries(weightKeys.map(k=>[k,executionStats(rows.filter(a=>weightKey(a)===k))])) as WeightedPrimary['domains']}
}
export function weightedFraction(w:WeightedPrimary):number|null{
 let sum=0,denom=0,complete=true
 for(const k of weightKeys){const c=w.domains[k];if(!c.total)continue;sum+=w.policy.weights[k]*c.done/c.total;denom+=w.policy.weights[k];if(c.done!==c.total)complete=false}
 return denom?complete?1:Math.min(0.999999999,sum/denom):null
}
export function weightedPercent(w:WeightedPrimary){const ratio=weightedFraction(w);return ratio===null?null:Math.floor(ratio*100)}
export function parsePrimaryWeights(v:unknown,date:string,primary:Count):WeightedPrimary|undefined{
 try{
  if(!v||typeof v!=='object'||Array.isArray(v))return undefined
  const w=v as WeightedPrimary,p=validatePrimaryWeights(w.policy)
  if(w.version!==1||p.effectiveFrom>date||!w.domains||Object.keys(w.domains).length!==4)return undefined
  let done=0,total=0
  for(const k of weightKeys){const c=w.domains[k];if(!c||!Number.isSafeInteger(c.done)||!Number.isSafeInteger(c.total)||c.done<0||c.total<c.done)return undefined;done+=c.done;total+=c.total}
  if(done!==primary.done||total!==primary.total)return undefined
  return {version:1,policy:p,domains:w.domains}
 }catch{return undefined}
}
