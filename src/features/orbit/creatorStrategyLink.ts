import type {OrbitData} from './orbitData'
import {safeTaskUrl} from './taskDetailsModel'
// Reuse the user's configured resource, even if moved to a different library group.
// Do not fall back to the retired t005 Notion topic-research link.
export function creatorStrategyLink(data?:OrbitData):string|null{
 const groups=data?.workspace?.configuration.refs??data?.refs??[]
 const items=groups.filter(g=>g.enabled!==false).flatMap(g=>g.items??[]).filter(i=>i.enabled!==false)
 const entry=items.find(i=>i.id==='ref-item-1783491788939-qu1veg')??items.find(i=>i.title==='Strategies IP(GameUp)')
 if(!entry)return null
 const url=safeTaskUrl(entry.url||'')
 if(!url)return null
 const parsed=new URL(url)
 return parsed.protocol==='https:'&&['drive.google.com','docs.google.com'].includes(parsed.hostname)?url:null
}
