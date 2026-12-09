import {canonicalConfig} from './configPatch'
export type GamePolicy={game_key:string;game_name:string;play_tier:number;story_focus:boolean;game_kind:string;routine_policy:string;limited_event_policy:string;sort_order:number;effective_on:string;updated_at?:string}
export type GameRoutine={game_key:string;board:'daily'|'weekly';task_key:string;title:string;note:string|null;url:string|null;enabled:boolean;lane:string;unlock_hint:string|null;sort_order:number;active_from:string|null;active_until:string|null}
export type GameConfig={policies:GamePolicy[];routines:{revision:number;rows:GameRoutine[]};operations:unknown[]}
export type RoutineEdit={title:string;note:string;url:string;enabled:boolean;lane:string}
export const tierLabels:Record<number,string>={1:'α 核心',2:'β 伴随',3:'γ 自由',4:'δ 观测',5:'ε 休眠'}
// ORBIT-5: stable tier IDs, with four occupied operating seats at most.
export const tierClassicalNames:Record<number,string>={1:'天枢',2:'辅弼',3:'游曜',4:'候辰',5:'藏曜'}
export const tierGreekNames:Record<number,string>={1:'Πυρήνας',2:'Συνοδός',3:'Ελευθερία',4:'Παρατήρηση',5:'Αδράνεια'}
export const tierColors:Record<number,string>={1:'#EAB94E',2:'#A478E8',3:'#4B91E8',4:'#36B986',5:'#8894A8'}
export const tierSymbols:Record<number,string>={1:'α',2:'β',3:'γ',4:'δ',5:'ε'}
export const tierFullLabel=(tier:number)=>tierLabels[tier]+' · '+tierClassicalNames[tier]+' · '+tierGreekNames[tier]
export const isRequiredRoutineTier=(tier:number)=>tier===1||tier===2
export const tierDescriptions:Record<number,string>={1:'核心优先，常规必做，限时活动按期限自主选择',2:'伴随长期（次要），常规必做，限时活动按期限自主选择',3:'自由巡游，默认无常规义务；仅指定维持任务例外',4:'观测新游，无常规义务',5:'休眠，停止常规及限时维护'}
export type GamePhase='tier'|'required'|'free'|'limited'
export type PhaseSettings={phase_one_routines?:string[];phase_one_limited?:string[]}
export function phaseMembership(settings:PhaseSettings|undefined,kind:'routine'|'limited',key:string,required:boolean):PhaseSettings{
 const field=kind==='routine'?'phase_one_routines':'phase_one_limited'
 const old=settings?.[field],keys=new Set(Array.isArray(old)?old:[])
 if(required)keys.add(key);else keys.delete(key)
 return {...settings,[field]:[...keys]}
}
export const routinePhaseKey=(game:string,board:string,key:string)=>[game,board,key].join('/')
export function routineRequired(tier:number,lane:string,key:string,settings?:PhaseSettings){
 return lane!=='optional'&&(isRequiredRoutineTier(tier)||tier===3&&!!settings?.phase_one_routines?.includes(key))
}
export function seatError(policies:Pick<GamePolicy,'game_key'|'play_tier'>[],game:string,tier:number):string|null{
 if(game==='zzz'&&tier!==1)return '绝区零为固定核心席位'
 if(tier===1||tier===2){const occupied=policies.filter(p=>p.game_key!==game&&p.play_tier===tier).length;if(occupied>=2)return tierLabels[tier]+'席位已满；请先让出一个席位'}
 return null
}
export const routineLanes={daily:['must','optional'],weekly:['sprint','steady','wait','optional']}
export function policyChange(before:GamePolicy,tier:number){
 if(!Number.isInteger(tier)||!Object.hasOwn(tierLabels,tier)||before.play_tier===tier)throw new Error('无有效等级修改')
 // Preserve the full original row as the expected CAS value. Only authoritative policy fields are written.
 const {game_key,game_name,story_focus,game_kind,sort_order,effective_on}=before
 return {op:'upsert',game_key,expected:before,next:{game_key,game_name,play_tier:tier,story_focus,game_kind,sort_order,effective_on,routine_policy:isRequiredRoutineTier(tier)?'required':tier===3&&game_kind==='live_service'?'deferred':'none',limited_event_policy:tier===1?'priority':tier===5?'none':'deferred'}}
}
export function routineChange(before:GameRoutine,edit:RoutineEdit){
 const title=edit.title.trim(),note=edit.note.trim(),url=edit.url.trim()
 if(!title||title.length>180||note.length>2000||url.length>2000||typeof edit.enabled!=='boolean'||!routineLanes[before.board]?.includes(edit.lane))throw new Error('检查任务名称、备注与分组')
 if(url){let p:URL;try{p=new URL(url)}catch{throw new Error('链接格式无效')}if(!['https:','http:'].includes(p.protocol))throw new Error('只允许 HTTP/HTTPS')}
 const {game_key,board,task_key,unlock_hint,sort_order,active_from,active_until}=before
 return {op:'upsert',game_key,board,task_key,title,note,url,enabled:edit.enabled,lane:edit.lane,unlock_hint:unlock_hint||'',sort_order,active_from,active_until}
}
export function routineEqual(a:GameRoutine,b:ReturnType<typeof routineChange>){
 return canonicalConfig(routineChange(a,{title:a.title,note:a.note||'',url:a.url||'',enabled:a.enabled,lane:a.lane}))===canonicalConfig(b)
}

export type NewGame={game_key:string;game_name:string;play_tier:number;game_kind:'live_service'|'single_player'}
export function newPolicyChange(policies:GamePolicy[],draft:NewGame,date:string){
 const key=draft.game_key.trim(),name=draft.game_name.trim(),tier=draft.play_tier,kind=draft.game_kind
 if(!/^[a-z][a-z0-9_]{1,39}$/.test(key)||!name||name.length>100||policies.some(p=>p.game_key===key||p.game_name===name)||!Object.hasOwn(tierLabels,tier)||!['live_service','single_player'].includes(kind))throw new Error('请检查游戏名称、唯一代码、等级及类型')
 const error=seatError(policies,key,tier);if(error)throw new Error(error)
 if(kind==='single_player'&&tier<=2)throw new Error('单机游戏请使用自由、观测或休眠等级')
 return {op:'upsert',game_key:key,expected:null,next:{game_key:key,game_name:name,play_tier:tier,game_kind:kind,story_focus:false,routine_policy:isRequiredRoutineTier(tier)?'required':tier===3&&kind==='live_service'?'deferred':'none',limited_event_policy:tier===1?'priority':tier===5?'none':'deferred',sort_order:Math.max(0,...policies.map(p=>p.sort_order))+10,effective_on:date}}
}
export function newRoutineChange(config:GameConfig,game:string,board:'daily'|'weekly',key:string,edit:RoutineEdit){
 if(!config.policies.some(p=>p.game_key===game&&p.play_tier!==5)||!/^orbit-[0-9a-f-]{36}$/.test(key)||config.routines.rows.some(r=>r.game_key===game&&r.board===board&&r.task_key===key))throw new Error('游戏或新任务 ID 无效')
 return routineChange({game_key:game,board,task_key:key,title:'',note:'',url:'',enabled:true,lane:edit.lane,unlock_hint:'',sort_order:Math.max(0,...config.routines.rows.filter(r=>r.game_key===game&&r.board===board).map(r=>r.sort_order))+10,active_from:null,active_until:null},edit)
}
