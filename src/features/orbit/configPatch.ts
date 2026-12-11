import {primaryWeightPolicies,validatePrimaryWeights} from './primaryWeightModel'
import {chatLinkChange,validAiChatUrl} from './chatLinkModel'
import {developmentPolicies,nextDevelopmentWeek,validateDevelopmentPolicy} from './developmentPolicy'
import type {Config} from './orbitData'
type Row=Record<string,unknown>
export type ConfigChange={path:string;before:unknown;after:unknown}
const object=(v:unknown):v is Row=>!!v&&typeof v==='object'&&!Array.isArray(v)
const arr=(v:unknown):Row[]=>Array.isArray(v)?v.filter(object):[]
const record=(v:unknown):Row=>object(v)?v:{}
function exact(o:Row,keys:string[]){if(Object.keys(o).some(k=>!keys.includes(k)))throw new Error('不支持的字段：'+Object.keys(o).filter(k=>!keys.includes(k)).join(', '))}
function text(v:unknown,key:string,limit=500){if(typeof v!=='string'||v.length>limit||key==='title'&&!v.trim())throw new Error('无效字段：'+key);return v.trim()}
function id(v:unknown){if(typeof v!=='string'||!v||v.length>180||['__proto__','prototype','constructor'].includes(v))throw new Error('无效 ID');return v}
function find(a:unknown,v:unknown){const key=id(v),matches=arr(a).filter(x=>x.id===key);if(matches.length!==1)throw new Error('ID 不存在或重复：'+key);return matches[0]}
function field(k:string,v:unknown){if(k==='enabled'||k==='optional'){if(typeof v!=='boolean')throw new Error(k+' 必须是布尔值');return v}const s=text(v,k,k==='url'?2000:k==='title'?180:1000);if(k==='url'&&s){let parsed:URL;try{parsed=new URL(s)}catch{throw new Error('链接格式错误')}if(!['http:','https:'].includes(parsed.protocol))throw new Error('只允许 HTTP/HTTPS 链接')}return s}
export const PATCH_EXAMPLE={version:1,operations:[{type:'task',id:'现有任务ID',set:{title:'新标题',optional:false}}]}
export function applyConfigPatch(base:Config,input:unknown,today=new Date(Date.now()+5*3600000).toISOString().slice(0,10)):{configuration:Config;changes:ConfigChange[]}{
 if(!object(input))throw new Error('必须是 JSON 对象')
 exact(input,['version','operations'])
 if(input.version!==1||!Array.isArray(input.operations)||input.operations.length<1||input.operations.length>100)throw new Error('需要 version: 1 和 1–100 条 operations')
 const next=JSON.parse(JSON.stringify(base)) as Row,changes:ConfigChange[]=[]
 function edit(row:Row,values:unknown,allowed:string[],path:string){
  if(!object(values)||!Object.keys(values).length)throw new Error('缺少 set 字段')
  exact(values,allowed)
  for(const [k,v] of Object.entries(values)){const after=field(k,v);if(row[k]!==after){changes.push({path:path+'/'+k,before:row[k]??null,after});row[k]=after}}
 }
 for(const raw of input.operations){
  if(!object(raw))throw new Error('无效操作')
  switch(raw.type){
   case 'chatLink':{exact(raw,['type','target','url']);if(!object(raw.target))throw new Error('缺少 Chat 目标');const t=raw.target;const url=text(raw.url,'url',2000);let row:Row,fieldName='ai_chat_url',path:string;
    if(t.kind==='task'){exact(t,['kind','id']);row=find(next.tasks,t.id);path='tasks/'+row.id}
    else if(t.kind==='fitness'){exact(t,['kind','id','day','section']);if(!Number.isInteger(t.day)||Number(t.day)<0||Number(t.day)>6)throw new Error('无效星期');const fitness=record(next.fitness),section=id(t.section);find(fitness.sections,section);row=find(record(record(fitness.days)[String(t.day)])[section],t.id);path='fitness/'+t.day+'/'+section+'/'+row.id}
    else if(t.kind==='academy'){exact(t,['kind','id','groupId']);const g=find(next.refs,t.groupId);if(!String(g.id).startsWith('ref-group-academy-'))throw new Error('非学科入口');row=find(g.items,t.id);if(!/^academy-[A-Z]+-chat$/.test(String(row.id)))throw new Error('非学科 Chat');path='refs/'+g.id+'/'+row.id;fieldName='url'}
    else throw new Error('未知 Chat 目标');
    const change=chatLinkChange(typeof row[fieldName]==='string'?row[fieldName] as string:'',url,row.ai_chat_history);if(change.changed){changes.push({path:path+'/'+fieldName,before:row[fieldName]??null,after:change.url},{path:path+'/ai_chat_history',before:row.ai_chat_history??null,after:change.history});row[fieldName]=change.url;row.ai_chat_history=change.history}break}
   case 'primaryWeightPolicy':{exact(raw,['type','policy']);const p=validatePrimaryWeights(raw.policy);if(p.effectiveFrom!==nextDevelopmentWeek(today))throw Error('主轨权重只能从下一业务周一生效');const versions=primaryWeightPolicies(next.primaryWeightPolicies as Config['primaryWeightPolicies']);const before=versions.find(x=>x.effectiveFrom===p.effectiveFrom);if(canonicalConfig(before)!==canonicalConfig(p)){next.primaryWeightPolicies=versions.filter(x=>x.effectiveFrom!==p.effectiveFrom).concat(p).sort((a,b)=>a.effectiveFrom.localeCompare(b.effectiveFrom));changes.push({path:'primaryWeightPolicies/'+p.effectiveFrom,before:before??null,after:p})}break}
   case 'developmentPolicy':{exact(raw,['type','policy']);const p=validateDevelopmentPolicy(raw.policy);if(p.effectiveFrom!==nextDevelopmentWeek(today))throw Error('新规则只能从下一业务周一生效');const versions=developmentPolicies(next.developmentPolicies as Config['developmentPolicies']);const before=versions.find(x=>x.effectiveFrom===p.effectiveFrom);if(canonicalConfig(before)!==canonicalConfig(p)){next.developmentPolicies=versions.filter(x=>x.effectiveFrom!==p.effectiveFrom).concat(p).sort((a,b)=>a.effectiveFrom.localeCompare(b.effectiveFrom));changes.push({path:'developmentPolicies/'+p.effectiveFrom,before:before??null,after:p})}break}
   case 'task':{exact(raw,['type','id','set']);const r=find(next.tasks,raw.id);edit(r,raw.set,['title','url','note','optional','enabled'],'tasks/'+r.id);break}
   case 'refGroup':{exact(raw,['type','id','set']);const r=find(next.refs,raw.id);edit(r,raw.set,['title','enabled'],'refs/'+r.id);break}
   case 'refItem':{exact(raw,['type','groupId','id','set']);const g=find(next.refs,raw.groupId),r=find(g.items,raw.id);edit(r,raw.set,['title','url','note','enabled'],'refs/'+g.id+'/'+r.id);break}
   case 'moveRefItem':{
    exact(raw,['type','groupId','id','targetGroupId'])
    const from=find(next.refs,raw.groupId),to=find(next.refs,raw.targetGroupId),r=find(from.items,raw.id)
    if(from.id===to.id)throw new Error('请选择不同分组')
    if([from,to].some(g=>String(g.id).startsWith('ref-group-academy-')||g.id==='ref-group-learning'))throw new Error('双轨学习专用分组不支持移动')
    if(to.enabled===false)throw new Error('目标分组已停用')
    if(!Array.isArray(from.items)||to.items!==undefined&&!Array.isArray(to.items))throw new Error('资料分组结构异常')
    if(arr(to.items).some(x=>x.id===r.id))throw new Error('目标分组已有相同资料 ID')
    const source=from.items as unknown[],index=source.indexOf(r)
    source.splice(index,1)
    if(!Array.isArray(to.items))to.items=[]
    ;(to.items as unknown[]).push(r)
    changes.push({path:'refs/'+from.id+'/'+r.id+'/groupId',before:from.title,after:to.title})
    break
   }
   case 'reorderRefGroups':{
    exact(raw,['type','ids'])
    const groups=arr(next.refs),protectedGroup=(g:Row)=>String(g.id).startsWith('ref-group-academy-')||g.id==='ref-group-learning'
    if(!Array.isArray(next.refs)||groups.length!==next.refs.length)throw new Error('资料结构异常')
    const movable=groups.filter(g=>!protectedGroup(g)),before=movable.map(g=>g.id)
    if(!Array.isArray(raw.ids)||raw.ids.length!==before.length)throw new Error('必须保留全部普通分组')
    const ids=raw.ids.map(id)
    if(new Set(ids).size!==before.length||new Set(before).size!==before.length||ids.some(k=>!before.includes(k)))throw new Error('分组 ID 不匹配')
    if(JSON.stringify(ids)!==JSON.stringify(before)){let i=0;next.refs=groups.map(g=>protectedGroup(g)?g:find(movable,ids[i++]));changes.push({path:'refs/order',before,after:ids})}
    break
   }
   case 'reorderRefItems':{
    exact(raw,['type','groupId','ids'])
    const group=find(next.refs,raw.groupId)
    if(String(group.id).startsWith('ref-group-academy-')||group.id==='ref-group-learning')throw new Error('学习专用分组不支持普通排序')
    const items=arr(group.items),before=items.map(i=>i.id)
    if(!Array.isArray(group.items)||items.length!==group.items.length||!Array.isArray(raw.ids)||raw.ids.length!==before.length)throw new Error('必须保留全部资料')
    const ids=raw.ids.map(id)
    if(new Set(ids).size!==before.length||new Set(before).size!==before.length||ids.some(k=>!before.includes(k)))throw new Error('资料 ID 不匹配')
    if(JSON.stringify(ids)!==JSON.stringify(before)){group.items=ids.map(k=>find(items,k));changes.push({path:'refs/'+group.id+'/order',before,after:ids})}
    break
   }
   case 'addRefGroup':{exact(raw,['type','id','title']);const key=id(raw.id);if(arr(next.refs).some(x=>x.id===key))throw new Error('分组 ID 已存在');if(!Array.isArray(next.refs))next.refs=[];const row={id:key,title:field('title',raw.title),enabled:true,items:[]};(next.refs as unknown[]).push(row);changes.push({path:'refs/'+key,before:null,after:row});break}
   case 'addRefItem':{exact(raw,['type','groupId','id','title','url','note']);const g=find(next.refs,raw.groupId),key=id(raw.id);if(arr(g.items).some(x=>x.id===key))throw new Error('资料 ID 已存在');if(!Array.isArray(g.items))g.items=[];const row={id:key,title:field('title',raw.title),url:field('url',raw.url),note:field('note',raw.note??''),enabled:true};(g.items as unknown[]).push(row);changes.push({path:'refs/'+g.id+'/'+key,before:null,after:row});break}
   case 'reorderSequence':{
    exact(raw,['type','track','ids'])
    if(!['LANGUAGE','KNOWLEDGE'].includes(String(raw.track)))throw new Error('未知学习轨道')
    const track=record(record(next.sequences)[String(raw.track)]),items=arr(track.items)
    if(!Array.isArray(track.items)||items.length!==track.items.length||!Array.isArray(raw.ids)||raw.ids.length!==items.length)throw new Error('必须保留全部循环位置')
    const ids=raw.ids.map(id),before=items.map(i=>i.id)
    if(new Set(ids).size!==items.length||new Set(before).size!==items.length||ids.some(k=>!before.includes(k)))throw new Error('循环位置 ID 不匹配')
    if(JSON.stringify(ids)!==JSON.stringify(before)){track.items=ids.map(k=>find(items,k));changes.push({path:'sequences/'+raw.track+'/order',before,after:ids})}
    break
   }
   case 'addStudySubject':{
    exact(raw,['type','track','groupId','subjectCode','title','notionUrl','driveUrl','chatUrl','ids'])
    if(!['LANGUAGE','KNOWLEDGE'].includes(String(raw.track)))throw new Error('未知学习轨道')
    const code=text(raw.subjectCode,'subjectCode',16)
    if(!/^[A-Z]{2,16}$/.test(code))throw new Error('学科代码必须为 2–16 个大写字母')
    const group=find(next.refs,raw.groupId)
    if(!String(group.id).startsWith('ref-group-academy-')||group.enabled===false)throw new Error('请选择启用的学科专用分组')
    const allTracks=Object.values(record(next.sequences)),allItems=allTracks.flatMap(t=>arr(record(t).items))
    const allRefs=arr(next.refs).flatMap(g=>arr(g.items))
    if(allItems.some(i=>i.subjectCode===code)||allRefs.some(i=>String(i.id).startsWith('academy-'+code+'-')))throw new Error('学科代码已存在')
    const track=record(record(next.sequences)[String(raw.track)])
    if(!Array.isArray(track.items)||arr(track.items).length!==track.items.length||!Array.isArray(group.items))throw new Error('学科配置结构异常')
    const title=field('title',raw.title),notion=field('url',raw.notionUrl??''),drive=field('url',raw.driveUrl??''),chat=field('url',raw.chatUrl??'')
    if(chat&&!validAiChatUrl(String(chat)))throw new Error('请填写有效 ChatGPT 对话链接')
    if(!Array.isArray(raw.ids)||raw.ids.length<1||raw.ids.length>20)throw new Error('每次新增 1–20 个循环位置')
    const ids=raw.ids.map(id)
    if(new Set(ids).size!==ids.length||ids.some(k=>!/^orbit-study-[0-9a-f-]{36}$/.test(k)||allItems.some(i=>i.id===k)))throw new Error('循环位置 ID 无效或重复')
    const entries=[{id:'academy-'+code+'-chat',title:code+'｜'+title+' · 授课 Chat'+(chat?'':'（待登记）'),url:chat,enabled:true},{id:'academy-'+code+'-notion',title:code+'｜'+title+' · 知识档案',url:notion,enabled:true},{id:'academy-'+code+'-drive',title:code+'｜'+title+' · 专业大纲',url:drive,enabled:true}]
    const nodes=ids.map(k=>({id:k,subjectCode:code,title,url:notion,enabled:true}))
    ;(group.items as unknown[]).push(...entries);(track.items as unknown[]).push(...nodes)
    changes.push({path:'refs/'+group.id+'/'+code,before:null,after:entries},{path:'sequences/'+raw.track+'/'+code,before:null,after:nodes})
    break
   }
   case 'appendStudySlots':{
    exact(raw,['type','track','sourceId','ids'])
    if(!['LANGUAGE','KNOWLEDGE'].includes(String(raw.track)))throw new Error('未知学习轨道')
    const track=record(record(next.sequences)[String(raw.track)]),source=find(track.items,raw.sourceId)
    if(!Array.isArray(track.items)||arr(track.items).length!==track.items.length||!Array.isArray(raw.ids)||raw.ids.length<1||raw.ids.length>20)throw new Error('每次新增 1–20 个循环位置')
    const allItems=Object.values(record(next.sequences)).flatMap(t=>arr(record(t).items)),ids=raw.ids.map(id)
    if(new Set(ids).size!==ids.length||ids.some(k=>!/^orbit-study-[0-9a-f-]{36}$/.test(k)||allItems.some(i=>i.id===k)))throw new Error('循环位置 ID 无效或重复')
    const nodes=ids.map(k=>({...source,id:k,enabled:true}))
    ;(track.items as unknown[]).push(...nodes);changes.push({path:'sequences/'+raw.track+'/append',before:null,after:nodes})
    break
   }
   case 'sequenceItem':{exact(raw,['type','track','id','set']);if(!['LANGUAGE','KNOWLEDGE'].includes(String(raw.track)))throw new Error('未知学习轨道');const track=record(record(next.sequences)[String(raw.track)]),r=find(track.items,raw.id);edit(r,raw.set,['title','url','enabled'],'sequences/'+raw.track+'/'+r.id);break}
   case 'fitnessItem':{exact(raw,['type','day','section','id','set']);if(!Number.isInteger(raw.day)||Number(raw.day)<0||Number(raw.day)>6)throw new Error('无效星期');const fitness=record(next.fitness),section=id(raw.section);find(fitness.sections,section);const r=find(record(record(fitness.days)[String(raw.day)])[section],raw.id);edit(r,raw.set,['title','url','note','optional','enabled'],'fitness/'+raw.day+'/'+section+'/'+r.id);break}
   default:throw new Error('不支持的操作类型：'+String(raw.type))
  }
 }
 return {configuration:next as Config,changes}
}
export function canonicalConfig(value:unknown):string{
 const sort=(v:unknown):unknown=>Array.isArray(v)?v.map(sort):object(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sort(v[k])])):v
 return JSON.stringify(sort(value))
}
