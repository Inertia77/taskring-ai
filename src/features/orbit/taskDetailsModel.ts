import type {Action} from './orbitData'
export type TaskLink={label:string;url:string}
type LinkFields={url?:string|null;note?:string|null;ai_chat_url?:string|null;ai_archive_url?:string|null}
export function safeTaskUrl(raw:string){try{const u=new URL(raw.trim());return ['http:','https:'].includes(u.protocol)&&u.hostname?u.href:null}catch{return null}}
export function noteLinks(note:string){return Array.from(note.matchAll(/https?:\/\/[^\s<>"'，。；、！？【】《》]+/gi),m=>m[0].replace(/[.,;!?)\]}>]+$/g,''))}
export function taskLinks(fields:LinkFields):TaskLink[]{
 const found:TaskLink[]=[],seen=new Set<string>()
 const add=(label:string,raw:string)=>{const url=safeTaskUrl(raw);if(url&&!seen.has(url)){seen.add(url);found.push({label,url})}}
 for(const [label,value] of [['相关链接',fields.url],['对话入口',fields.ai_chat_url],['归档入口',fields.ai_archive_url]] as const){
  if(value){const urls=noteLinks(value);(urls.length?urls:[value]).forEach((url,i)=>add(label+(urls.length>1?' '+(i+1):''),url))}
 }
 noteLinks(fields.note||'').forEach((url,i)=>add('备注链接 '+(i+1),url))
 return found
}
export function actionLinks(a:Pick<Action,'url'|'note'|'links'>){const all=[...(a.links||[]),...taskLinks(a)];const seen=new Set<string>();return all.flatMap(l=>{const url=safeTaskUrl(l.url);if(!url||seen.has(url))return [];seen.add(url);return [{...l,url}]})}
export function actionPriority(a:Action):'must'|'regular'|'optional'|'limited'|'done'|'blocked'|'skipped'{
 if(a.skipped)return 'skipped'
 if(a.done)return 'done'
 if(a.disabled)return 'blocked'
 if(a.period==='limited')return 'limited'
 if(a.optional)return 'optional'
 if(a.domain==='游戏')return a.tier===1?'must':'regular'
 return 'must'
}
export function priorityLabel(a:Action){
 const priority=actionPriority(a)
 return priority==='must'?(a.core?'保底必做':'必做'):priority==='regular'?(a.domain==='游戏'&&a.tier===2?'次要必做':'常规'):priority==='optional'?'可选':priority==='limited'?'限时':priority==='blocked'?'未就绪':priority==='skipped'?'不做':'已完成'
}
