import {canonicalConfig} from './configPatch'
import {resolveOpsTiming,type OpsTiming} from './opsTiming'
export type OpsRow=OpsTiming&{id:string;task_key:string;game:string;server:string;task_name:string;period:string|null;task_type:string;user_action:string;archived_at:string|null;source_url:string|null;notes:string|null;last_verified_at:string|null;last_verified_date:string|null;[key:string]:unknown}
const timeKeys=['open_at','deadline_at','gameplay_end_at','claim_end_at'] as const
export type OpsDraft={open_date:string;deadline_date:string;open_at:string;deadline_at:string;gameplay_end_at:string;claim_end_at:string;source_url:string;notes:string;verification:string}
const local=(s:string|null)=>s&&Number.isFinite(Date.parse(s))?new Date(Date.parse(s)+9*3600000).toISOString().slice(0,16):''
const validDate=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s
export function opsRow(v:unknown):v is OpsRow{
 if(!v||typeof v!=='object')return false
 const r=v as OpsRow
 return ['id','task_key','game','server','task_name','task_type','user_action','verification','lifecycle_status'].every(k=>typeof r[k]==='string')&&r.archived_at===null&&['open_date','deadline_date',...timeKeys,'source_url','notes'].every(k=>r[k]===null||typeof r[k]==='string')
}
export function opsDraft(r:OpsRow):OpsDraft{
 return {open_date:r.open_date||'',deadline_date:r.deadline_date||'',open_at:local(r.open_at),deadline_at:local(r.deadline_at),gameplay_end_at:local(r.gameplay_end_at),claim_end_at:local(r.claim_end_at),source_url:r.source_url||'',notes:r.notes||'',verification:r.verification}
}
export function opsChange(before:OpsRow,draft:OpsDraft,now:number,attested:boolean){
 if(!opsRow(before)||!['CONFIRMED','ESTIMATED','TO_VERIFY'].includes(draft.verification))throw new Error('活动记录或核实状态无效')
 const initial=opsDraft(before),next={...before}
 for(const k of ['open_date','deadline_date'] as const){const v=draft[k];if(v&&!validDate(v))throw new Error('日期无效');if(v!==initial[k])next[k]=v||null}
 for(const k of timeKeys){const v=draft[k];if(v===initial[k])continue;if(!v){next[k]=null;continue}if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)||!validDate(v.slice(0,10))||!Number.isFinite(Date.parse(v+':00+09:00')))throw new Error('精确时间无效');next[k]=new Date(v+':00+09:00').toISOString()}
 for(const [dateKey,timeKey] of [['open_date','open_at'],['deadline_date',next.claim_end_at?'claim_end_at':next.deadline_at?'deadline_at':'gameplay_end_at']] as const){
  const d=next[dateKey],t=next[timeKey];if(d&&t&&(d!==before[dateKey]||t!==before[timeKey])&&local(t).slice(0,10)!==d)throw new Error('日期与精确时间的 JST 日期不一致，请同步调整或清除精确时间')
 }
 const source=draft.source_url.trim(),notes=draft.notes.trim()
 if(source&&(!/^https?:\/\//i.test(source)||source.length>2000))throw new Error('来源需要有效 HTTP/HTTPS 链接')
 if(source){try{new URL(source)}catch{throw new Error('来源链接无效')}}
 if(notes.length>10000)throw new Error('备注过长')
 if(source!==initial.source_url)next.source_url=source||null
 if(notes!==initial.notes)next.notes=notes||null
 next.verification=draft.verification
 const timingChanged=['open_date','deadline_date',...timeKeys,'source_url'].some(k=>before[k]!==next[k])
 if(next.verification==='CONFIRMED'&&(timingChanged||before.verification!=='CONFIRMED')&&!attested)throw new Error('请明确确认已核对对应区服的正式来源')
 if(next.verification==='CONFIRMED'&&(timingChanged||before.verification!=='CONFIRMED')&&(!next.source_url||(!next.deadline_date&&!next.deadline_at&&!next.claim_end_at&&!next.gameplay_end_at)))throw new Error('确认状态需要来源及已知截止日期或时间')
 if(next.open_date&&next.deadline_date&&next.open_date>next.deadline_date)throw new Error('截止日期早于开放日期')
 const start=next.open_at?Date.parse(next.open_at):next.open_date?Date.parse(next.open_date+'T00:00:00+09:00'):null
 for(const k of ['deadline_at','gameplay_end_at','claim_end_at'] as const){if(next[k]&&start!==null&&Date.parse(next[k]!)<start)throw new Error('结束时刻早于开放时间')}
 if(next.gameplay_end_at&&next.claim_end_at&&Date.parse(next.claim_end_at)<Date.parse(next.gameplay_end_at))throw new Error('领取截止早于玩法截止')
 if(next.verification==='CONFIRMED'&&resolveOpsTiming(next,now).state==='verify')throw new Error('日期或时间关系无效')
 if(canonicalConfig(next)===canonicalConfig(before))throw new Error('没有实际变更')
 if(attested&&next.verification==='CONFIRMED'){next.last_verified_at=new Date(now).toISOString();next.last_verified_date=new Date(now+9*3600000).toISOString().slice(0,10)}
 return {op:'upsert',task_key:before.task_key,expected:before,next}
}
export function opsReadback(saved:OpsRow,expected:OpsRow){
 const times=[...timeKeys,'last_verified_at'] as const
 return ['task_key','id','game','server','task_name','task_type','period','user_action','archived_at','verification','lifecycle_status','open_date','deadline_date','source_url','notes','last_verified_date'].every(k=>saved[k]===expected[k])&&times.every(k=>saved[k]===expected[k]||!!saved[k]&&!!expected[k]&&Date.parse(saved[k]!)===Date.parse(expected[k]!))
}

export type NewOpsIdentity={gameKey:string;server:'CN'|'GLOBAL';title:string;period:string;taskType:'LIMITED_TIME'|'RECURRING'}
export const emptyOpsDraft:OpsDraft={open_date:'',deadline_date:'',open_at:'',deadline_at:'',gameplay_end_at:'',claim_end_at:'',source_url:'',notes:'',verification:'TO_VERIFY'}
export const opsGameCode=(key:string)=>key==='endfield'?'ENF':key.toUpperCase()
export function expectedOpsServer(key:string):'CN'|'GLOBAL'|undefined{
 if(['zzz','wuwa','hsr'].includes(key))return 'GLOBAL'
 if(['nte','onmyoji','endfield','azur_promilia','ananta','honkai_nexus_anima','huan','silver_palace','xuhuan'].includes(key))return 'CN'
 return undefined
}
const normalized=(s:string|null|undefined)=>(s||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()
export function isDuplicateOps(row:Pick<OpsRow,'game'|'server'|'task_name'|'period'>,identity:NewOpsIdentity){
 return row.game===opsGameCode(identity.gameKey)&&row.server===identity.server&&normalized(row.task_name)===normalized(identity.title)&&normalized(row.period)===normalized(identity.period)
}
export function newOpsChange(config:import('./gameConfigModel').GameConfig,identity:NewOpsIdentity,draft:OpsDraft,taskKey:string,now:number,attested:boolean){
 const game=config.policies.find(p=>p.game_key===identity.gameKey)
 const code=opsGameCode(identity.gameKey),fixed=expectedOpsServer(identity.gameKey),title=identity.title.trim(),period=identity.period.trim()
 if(!game||game.game_kind!=='live_service'||game.play_tier===5||!/^([A-Z][A-Z0-9_]{0,79})$/.test(code))throw new Error('请选择非休眠的持续运营游戏')
 if(!['CN','GLOBAL'].includes(identity.server)||fixed&&identity.server!==fixed)throw new Error('区服不符合游戏维护规则')
 if(!title||title.length>180||!period||period.length>120||!['LIMITED_TIME','RECURRING'].includes(identity.taskType))throw new Error('请填写活动名称、期次与类型')
 if(config.operations.filter(opsRow).some(r=>isDuplicateOps(r,identity)))throw new Error('已存在相同游戏、区服、名称及期次的活动')
 const seed:OpsRow={id:'pending',task_key:taskKey,game:code,server:identity.server,task_name:title,period,task_type:identity.taskType,user_action:'NONE',archived_at:null,lifecycle_status:'TO_VERIFY',verification:'TO_VERIFY',open_date:null,deadline_date:null,open_at:null,deadline_at:null,claim_end_at:null,gameplay_end_at:null,source_url:null,notes:null,last_verified_at:null,last_verified_date:null}
 const changed=canonicalConfig(draft)!==canonicalConfig(emptyOpsDraft)
 const row=changed?opsChange(seed,draft,now,attested).next:seed
 const timing=resolveOpsTiming(row,now)
 if(timing.state==='expired')throw new Error('已过期活动不通过此入口新增')
 const lifecycle_status=row.verification==='CONFIRMED'?(timing.state==='upcoming'?'UPCOMING':'ACTIVE'):'TO_VERIFY'
 const next={...row,lifecycle_status,source_level:'MANUAL',priority:'NORMAL'}
 return {op:'upsert',task_key:taskKey,expected:null,next}
}
