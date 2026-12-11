import {businessDate,loadOrbit,writeOrbit,type Action,type OrbitData} from './orbitData'
export type PendingAction={id:string;date:string;actionId:string;title:string;before:boolean;value:boolean;stamp:string;configRevision:number;created:number}
type QueueKind='outbox'|'online-recovery'
const prefix=(uid:string,kind:QueueKind='outbox')=>'taskring-orbit-v1:'+kind+':'+encodeURIComponent(uid)+':'
const snapshotKey=(uid:string)=>'taskring-orbit-v1:snapshot:'+encodeURIComponent(uid)
export function canQueue(a:Action,date:string,now=Date.now()){
 return date===businessDate(now)&&!a.disabled&&!a.skipped&&!a.ops&&a.period!=='sequence'&&a.keys?.length===1&&a.keys[0]===a.id&&a.id.startsWith('taskring_github_v2_')&&typeof a.stateStamp==='string'&&Number.isSafeInteger(a.configRevision)
}
export function createPending(a:Action,value:boolean,date:string,now=Date.now()):PendingAction{
 if(!canQueue(a,date,now)||a.done===value)throw new Error('该任务不能离线修改')
 return {id:crypto.randomUUID(),date,actionId:a.id,title:a.title,before:a.done,value,stamp:a.stateStamp!,configRevision:a.configRevision!,created:now}
}
function valid(p:unknown):p is PendingAction{
 if(!p||typeof p!=='object')return false
 const a=p as PendingAction
 return typeof a.id==='string'&&typeof a.actionId==='string'&&a.actionId.startsWith('taskring_github_v2_')&&typeof a.date==='string'&&typeof a.title==='string'&&typeof a.before==='boolean'&&typeof a.value==='boolean'&&a.before!==a.value&&typeof a.stamp==='string'&&Number.isSafeInteger(a.configRevision)&&Number.isFinite(a.created)
}
export function readPending(uid:string,store:Storage=localStorage,kind:QueueKind='outbox'):PendingAction[]{
 const result:PendingAction[]=[]
 for(let i=0;i<store.length;i++){
  const key=store.key(i)
  if(!key?.startsWith(prefix(uid,kind)))continue
  try{const row:unknown=JSON.parse(store.getItem(key)||'null');if(valid(row)&&key===prefix(uid,kind)+row.id)result.push(row)}catch{/* malformed entries are never executed */}
 }
 return result.sort((a,b)=>a.created-b.created||a.id.localeCompare(b.id))
}
export function enqueuePending(uid:string,items:PendingAction[],store:Storage=localStorage,kind:QueueKind='outbox'){
 // Store a batch in separate immutable entries; only report success for verified entries.
 if(!uid||items.some(x=>!valid(x)))throw new Error('无效的本地操作')
 const existing=[...readPending(uid,store,'outbox'),...readPending(uid,store,'online-recovery')]
 if(items.some(x=>existing.some(y=>x.actionId===y.actionId)))throw new Error('已有待同步操作，请先处理')
 const written:string[]=[]
 try{
  for(const row of items){const key=prefix(uid,kind)+row.id,encoded=JSON.stringify(row);if(store.getItem(key)!==null)throw new Error('操作 ID 重复');store.setItem(key,encoded);written.push(key);if(store.getItem(key)!==encoded)throw new Error('本地存储未确认')}
 }catch(e){for(const key of written)try{store.removeItem(key)}catch{/* preserve visible pending entries if removal fails */}throw e}
 return readPending(uid,store,kind)
}
export function removePending(uid:string,row:PendingAction,store:Storage=localStorage,kind:QueueKind='outbox'){
 const key=prefix(uid,kind)+row.id
 if(store.getItem(key)===JSON.stringify(row))store.removeItem(key)
 return readPending(uid,store,kind)
}
// Online journals are deliberately not part of automatic offline replay. On restart,
// the user can reconcile against the current cloud state without blind overwrites.
export const readRecovery=(uid:string,store:Storage=localStorage)=>readPending(uid,store,'online-recovery')
export const enqueueRecovery=(uid:string,row:PendingAction,store:Storage=localStorage)=>enqueuePending(uid,[row],store,'online-recovery')
export const removeRecovery=(uid:string,row:PendingAction,store:Storage=localStorage)=>removePending(uid,row,store,'online-recovery')
export function snapshotOrbit(uid:string,data:OrbitData,store:Storage=sessionStorage){
 // Deliberately omit workspace configuration, links, ops payloads, ledger and references.
 const snapshot:OrbitData={date:data.date,revision:data.revision,games:data.games,primaryWeightPolicy:data.primaryWeightPolicy,development:data.development,actions:data.actions.filter(a=>!a.ops).map(a=>({...a,url:undefined,note:undefined}))}
 store.setItem(snapshotKey(uid),JSON.stringify(snapshot))
}
export function readSnapshot(uid:string,store:Storage=sessionStorage):OrbitData|undefined{
 try{const x=JSON.parse(store.getItem(snapshotKey(uid))||'null') as OrbitData|null;return x&&typeof x.date==='string'&&Number.isSafeInteger(x.revision)&&Array.isArray(x.actions)&&Array.isArray(x.games)?x:undefined}catch{return undefined}
}
export function clearSnapshot(uid:string,store:Storage=sessionStorage){store.removeItem(snapshotKey(uid))}
export function projectPending(data:OrbitData,pending:PendingAction[],now=Date.now()):OrbitData{
 if(data.date!==businessDate(now))return data
 return {...data,actions:data.actions.map(a=>{const p=pending.find(p=>p.actionId===a.id&&p.date===data.date&&p.configRevision===a.configRevision&&p.stamp===a.stateStamp&&p.before===a.done);return p?{...a,done:p.value}:a})}
}
export function classifyPending(row:PendingAction,data:OrbitData,now=Date.now()):'ready'|'already'|'conflict'|'expired'{
 if(row.date!==businessDate(now)||row.date!==data.date)return 'expired'
 const a=data.actions.find(a=>a.id===row.actionId)
 if(!a||!canQueue(a,data.date,now)||a.configRevision!==row.configRevision)return 'conflict'
 if(a.done===row.value)return 'already'
 return a.done===row.before&&a.stateStamp===row.stamp?'ready':'conflict'
}
export async function syncPending(uid:string,rows:PendingAction[],deps={load:loadOrbit,write:writeOrbit}){
 let data:OrbitData|undefined
 const acknowledged:PendingAction[]=[],blocked:{row:PendingAction;reason:string}[]=[]
 for(const row of rows){
  try{
   data=await deps.load(uid)
   const state=classifyPending(row,data)
   if(state==='already'){acknowledged.push(row);continue}
   if(state!=='ready'){blocked.push({row,reason:state==='expired'?'已跨业务日，需人工核对':'云端状态或配置已变化'});continue}
   const a=data.actions.find(a=>a.id===row.actionId)!
   data=await deps.write(uid,[a],row.value,row.date)
   if(classifyPending(row,data)!=='already')throw new Error('回读未确认')
   acknowledged.push(row)
  }catch{blocked.push({row,reason:'连接或写入未确认，可重试'});break}
 }
 return {data,acknowledged,blocked}
}
