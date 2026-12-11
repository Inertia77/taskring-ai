import {supabase} from '../../lib/supabaseClient'
import type {Database} from '../../types/database.types'
export type HonorCode='A'|'A+'|'S'|'S+'|'return'|'vitality'|'academy'|'weekly-exercise'|'weekly-venture'
export type Honor=Database['public']['Tables']['taskring_orbit_honors']['Row']
export const honorTitles:Record<HonorCode,{title:string;subtitle:string;color:string}>={A:{title:'星海为你加冕',subtitle:'星轨归位',color:'#70dbc9'},'A+':{title:'星辉降临',subtitle:'星辉加护',color:'#84bce9'},S:{title:'万象共振',subtitle:'星域共鸣',color:'#b4a0f6'},'S+':{title:'星海纪元',subtitle:'群星加冕',color:'#f5d68f'},return:{title:'归航之光',subtitle:'再次启航，便是新的星光。',color:'#88cce8'},vitality:{title:'生命脉冲',subtitle:'微小的照料，汇成生命的光。',color:'#70dbc9'},academy:{title:'知识星云',subtitle:'好奇心在星空中留下轨迹。',color:'#b4a0f6'},'weekly-exercise':{title:'生命恒星',subtitle:'身体激活周目标 · 已确认达成',color:'#70dbc9'},'weekly-venture':{title:'开拓星链',subtitle:'事业推进周目标 · 已确认达成',color:'#eac98a'}}
export const isHonorCode=(s:string):s is HonorCode=>Object.prototype.hasOwnProperty.call(honorTitles,s)
export async function claimHonor(uid:string,code:HonorCode,scope:string){
 if(!supabase)throw new Error('云端不可用')
 const {data,error}=await supabase.from('taskring_orbit_honors').update({played_at:new Date().toISOString()}).eq('user_id',uid).eq('code',code).eq('scope_key',scope).is('played_at',null).select('code,played_at').maybeSingle()
 if(error)throw error
 return !!data?.played_at
}
export async function readHonors(uid:string){
 if(!supabase)throw new Error('云端不可用')
 const rows:Honor[]=[]
 for(let start=0;;start+=500){
  const {data,error}=await supabase.from('taskring_orbit_honors').select('user_id,code,scope_key,earned_on,earned_at,played_at').eq('user_id',uid).order('earned_on',{ascending:false}).order('code').order('scope_key').range(start,start+499)
  if(error)throw error
  rows.push(...(data||[]));if(!data||data.length<500)return rows.filter(r=>isHonorCode(r.code))
 }
}
