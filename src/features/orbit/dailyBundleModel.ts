import type {Action} from './orbitData'
export type DailyBundle={key:string;game:string;optional:boolean;items:Action[]}
export function dailyBundles(rows:Action[]):DailyBundle[]{
 const groups=new Map<string,DailyBundle>()
 for(const a of rows){if(a.domain!=='游戏'||a.period!=='daily'||!a.game)continue
  const key=a.game+':'+(a.optional?'free':'required')
  const group=groups.get(key)??{key,game:a.game,optional:a.optional,items:[]}
  group.items.push(a);groups.set(key,group)
 }
 return [...groups.values()]
}
export const bundleComplete=(g:DailyBundle)=>g.items.every(a=>a.done)
export const bundleChanges=(g:DailyBundle,value:boolean)=>g.items.filter(a=>a.done!==value)
export function matchingDailyRows(rows:Action[],matches:(a:Action)=>boolean){return dailyBundles(rows).filter(g=>g.items.some(matches)).flatMap(g=>g.items)}

/** Read-only statistical projection. Never use these synthetic units for writes. */
export function countingUnits(rows:Action[]):Action[]{
 const groups=dailyBundles(rows)
 const regular=rows.filter(a=>a.domain!=='游戏'||a.period!=='daily'||!a.game)
 return [...regular,...groups.map(g=>({...g.items[0],id:'daily-bundle:'+g.key,done:bundleComplete(g)}))]
}
