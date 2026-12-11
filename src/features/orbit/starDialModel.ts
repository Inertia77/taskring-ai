import type {Domain,OrbitData} from './orbitData'
import {executionStats,gameProgress} from './orbitStats'
import {inDashboard} from './dashboardPhaseModel'
import {tierSymbols,tierColors,tierFullLabel} from './gameConfigModel'
export const dialDomains=[{key:'事务',color:'#82c9ff'},{key:'事业',color:'#e8c98c'},{key:'成长',color:'#baa5fc'},{key:'生活',color:'#72dbbc'}] as const
export const dialTiers=[{key:1,label:tierSymbols[1],color:tierColors[1],fullLabel:tierFullLabel(1)},{key:2,label:tierSymbols[2],color:tierColors[2],fullLabel:tierFullLabel(2)},{key:3,label:tierSymbols[3],color:tierColors[3],fullLabel:tierFullLabel(3)},{key:4,label:tierSymbols[4],color:tierColors[4],fullLabel:tierFullLabel(4)}] as const
export function dialProgress(data:OrbitData){
 const required=data.actions.filter(a=>inDashboard(a)&&a.required&&!a.optional&&(a.period==='daily'||a.period==='sequence'))
 const core=executionStats(required)
 const domains=dialDomains.filter(d=>d.key!=='事业'||data.actions.some(a=>a.domain==='事业')).map(d=>({...d,...executionStats(required.filter(a=>a.domain===d.key as Domain))}))
 const tiers=dialTiers.map(t=>{const rows=data.actions.filter(a=>a.domain==='游戏'&&a.tier===t.key),stats=gameProgress(rows);return {...t,...stats.daily,ready:stats.limited,blocked:stats.blockedLimited,urgent:stats.urgent.length}})
 return {core,domains,tiers,complete:core.total>0&&core.done===core.total}
}
export function fraction(done:number,total:number){return total>0&&Number.isFinite(total)&&Number.isFinite(done)?Math.max(0,Math.min(1,done/total)):0}
/** Empty obligation sectors and non-obligation game sectors are never incomplete. */
export function sectorFraction(done:number,total:number,alwaysLit=false){return alwaysLit||total===0?1:fraction(done,total)}
export function dialPoint(radius:number,angle:number){const rad=angle*Math.PI/180;return {x:120+Math.sin(rad)*radius,y:120-Math.cos(rad)*radius}}
export function dialArc(radius:number,start:number,span:number){
 if(!Number.isFinite(span)||span<=0)return ''
 const end=Math.min(359.999,span),a=dialPoint(radius,start),b=dialPoint(radius,start+end)
 return 'M '+a.x+' '+a.y+' A '+radius+' '+radius+' 0 '+(end>180?1:0)+' 1 '+b.x+' '+b.y
}
