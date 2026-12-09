import {canonicalConfig} from './configPatch'
import type {Config} from './orbitData'
const labels:Record<string,string>={tasks:'循环与 AI 任务',refs:'资料分组',sequences:'双轨学习',fitness:'训练配置',settings:'系统设置',retired_task_codes:'退役任务代码',updatedAt:'更新时间'}
export function configComparison(previous:Config,current:Config){
 const a=previous as Record<string,unknown>,b=current as Record<string,unknown>
 return [...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>canonicalConfig(a[k]??null)!==canonicalConfig(b[k]??null)).map(k=>({key:k,label:labels[k]||k,metadata:k==='updatedAt'}))
}
export function configCounts(config:Config){
 return {tasks:config.tasks?.filter(t=>!t.ai_enabled).length||0,ai:config.tasks?.filter(t=>t.ai_enabled===true).length||0,groups:config.refs?.length||0,resources:config.refs?.reduce((n,g)=>n+(g.items?.length||0),0)||0,learning: Object.values(config.sequences||{}).reduce((n,t)=>n+(t.items?.length||0),0)}
}
