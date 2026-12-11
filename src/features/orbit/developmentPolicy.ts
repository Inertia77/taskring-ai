export type DevelopmentPolicy={effectiveFrom:string;exerciseEnabled:boolean;exerciseDays:number[];exerciseMinutes:number;ventureEnabled:boolean;ventureDays:number[];ventureMinutes:number;creatorDays:number;economyDays:number;allowResult:boolean;strengthDays:number;strengthMinutes:number;cardioMinutes:number}
export const initialDevelopmentPolicy:DevelopmentPolicy={effectiveFrom:'2026-12-14',exerciseEnabled:true,exerciseDays:[1,2,3,5,6],exerciseMinutes:15,ventureEnabled:true,ventureDays:[1,3,5,6],ventureMinutes:20,creatorDays:2,economyDays:1,allowResult:true,strengthDays:2,strengthMinutes:15,cardioMinutes:60}
export function nextDevelopmentWeek(date:string){
 const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+7-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10)
}
export function validateDevelopmentPolicy(v:unknown):DevelopmentPolicy{
 if(!v||typeof v!=='object'||Array.isArray(v))throw Error('无效发展轨道配置')
 const p=v as DevelopmentPolicy
 if(Object.keys(p).length!==Object.keys(initialDevelopmentPolicy).length||Object.keys(p).some(k=>!(k in initialDevelopmentPolicy)))throw Error('配置字段不完整或存在未知字段')
 const date=Date.parse(p.effectiveFrom+'T00:00:00Z')
 if(typeof p.effectiveFrom!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(p.effectiveFrom)||!Number.isFinite(date)||new Date(date).toISOString().slice(0,10)!==p.effectiveFrom||new Date(date).getUTCDay()!==1||p.effectiveFrom<initialDevelopmentPolicy.effectiveFrom)throw Error('生效日期必须为有效周一')
 for(const k of ['exerciseEnabled','ventureEnabled','allowResult'] as const)if(typeof p[k]!=='boolean')throw Error('启用开关必须为布尔值')
 for(const k of ['exerciseDays','ventureDays'] as const){const a=p[k];if(!Array.isArray(a)||a.length>7||new Set(a).size!==a.length||a.some(x=>!Number.isInteger(x)||x<0||x>6))throw Error('星期配置无效')}
 const integer=(n:number,min:number,max:number)=>Number.isInteger(n)&&n>=min&&n<=max
 if(!integer(p.exerciseMinutes,1,180)||!integer(p.ventureMinutes,1,480)||!integer(p.strengthMinutes,1,180)||!integer(p.strengthDays,0,7)||!integer(p.cardioMinutes,0,1000)||!integer(p.creatorDays,0,7)||!integer(p.economyDays,0,7))throw Error('请输入有效整数目标')
 if(p.exerciseEnabled&&!p.exerciseDays.length||p.ventureEnabled&&!p.ventureDays.length)throw Error('启用轨道至少选择一天')
 if(p.ventureEnabled&&p.creatorDays+p.economyDays>p.ventureDays.length)throw Error('领域最低天数之和不能超过事业推进日数')
 return {...p,exerciseDays:[...p.exerciseDays].sort((a,b)=>a-b),ventureDays:[...p.ventureDays].sort((a,b)=>a-b)}
}
export function developmentPolicies(saved?:DevelopmentPolicy[]){
 const versions=new Map<string,DevelopmentPolicy>([[initialDevelopmentPolicy.effectiveFrom,initialDevelopmentPolicy]])
 for(const row of saved||[]){const p=validateDevelopmentPolicy(row);versions.set(p.effectiveFrom,p)}
 return [...versions.values()].sort((a,b)=>a.effectiveFrom.localeCompare(b.effectiveFrom))
}
export function policyForDate(date:string,saved?:DevelopmentPolicy[]){
 return developmentPolicies(saved).filter(p=>p.effectiveFrom<=date).at(-1)
}
