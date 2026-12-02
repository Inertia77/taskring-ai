export type DeckPeriod='daily'|'weekly'|'limited'
export type DeckPrefs={tier:number;gameByTier:Record<number,string>;period:DeckPeriod;doneVisibility:{orbit:boolean;games:boolean};compact:boolean}
export const defaults:DeckPrefs={tier:1,gameByTier:{},period:'daily',doneVisibility:{orbit:false,games:false},compact:true}
const key=(uid:string)=>'taskring-orbit-deck-v2:'+encodeURIComponent(uid)
export function readDeckPrefs(uid:string,demo:boolean):DeckPrefs{
 if(demo||!uid)return defaults
 try{const x=JSON.parse(localStorage.getItem(key(uid))||'null');if(!x)return defaults
 const games:Record<number,string>={};for(const t of [1,2,3,4])if(typeof x.gameByTier?.[t]==='string')games[t]=x.gameByTier[t]
 return {tier:[1,2,3,4].includes(x.tier)?x.tier:1,gameByTier:games,period:['daily','weekly','limited'].includes(x.period)?x.period:'daily',doneVisibility:{orbit:x.doneVisibility?.orbit===true,games:x.doneVisibility?.games===true},compact:x.compact!==false}
 }catch{return defaults}
}
export function saveDeckPrefs(uid:string,prefs:DeckPrefs){try{if(uid)localStorage.setItem(key(uid),JSON.stringify(prefs))}catch{/* storage is optional */}}
