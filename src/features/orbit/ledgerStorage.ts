export type Running={id:string;title:string;category:string;start:number;end?:number}
export const ledgerEvent='taskring-orbit-ledger-change'
export const timerKey=(uid:string,demo:boolean)=>'taskring-orbit-timer-v1:'+(demo?'demo':uid)
export const manualKey=(uid:string,demo:boolean)=>'taskring-orbit-manual-v1:'+(demo?'demo':uid)
function store(demo:boolean){return demo?sessionStorage:localStorage}
function raw(key:string,demo:boolean){const value=store(demo).getItem(key);return value??(!demo?sessionStorage.getItem(key):null)}
export function readLedger(key:string,demo:boolean):unknown{try{return JSON.parse(raw(key,demo)||'null')}catch{return null}}
export function readRunning(key:string,demo:boolean):Running|null{
 const r=readLedger(key,demo) as Running|null
 return r&&typeof r.id==='string'&&typeof r.title==='string'&&typeof r.category==='string'&&Number.isFinite(r.start)&&(r.end===undefined||Number.isFinite(r.end))?r:null
}
export function putLedger(key:string,demo:boolean,value:unknown,expected:unknown){
 const existing=raw(key,demo)
 if(JSON.stringify(JSON.parse(existing||'null'))!==JSON.stringify(expected))throw new Error('计时草稿已在其他页面变化，请重新核对')
 const target=store(demo)
 if(value===null){if(!demo)sessionStorage.removeItem(key);target.removeItem(key)}
 else{target.setItem(key,JSON.stringify(value));if(target.getItem(key)!==JSON.stringify(value))throw new Error('本地记录保存未确认');if(!demo)sessionStorage.removeItem(key)}
 if(raw(key,demo)!==(value===null?null:JSON.stringify(value)))throw new Error('本地记录保存未确认')
 window.dispatchEvent(new Event(ledgerEvent))
}
