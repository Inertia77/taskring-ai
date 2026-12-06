import {useId,useState,type ReactNode} from 'react'
import type {Action} from './orbitData'
import {isSettled} from './limitedOutcome'
export const GROUP_PREVIEW=3
export function GroupWindow({title,header,items,secondary,secondaryCount=0,renderItems,forceExpanded=false,previewLimit=GROUP_PREVIEW}:{title:string;header:ReactNode;items:Action[];secondary?:ReactNode;secondaryCount?:number;renderItems:(items:Action[])=>ReactNode;forceExpanded?:boolean;previewLimit?:number|null}){
 const id=useId()
 const [mode,setMode]=useState<'preview'|'all'|'collapsed'>('preview')
 const collapsed=mode==='collapsed'&&!forceExpanded
 const expanded=mode==='all'||forceExpanded||previewLimit===null
 const shown=expanded?items:items.slice(0,previewLimit??items.length)
 const extra=previewLimit===null?0:items.length-previewLimit
 const total=items.length+secondaryCount
 return <div className="or-group-window">
  <div className="or-group-header">{header}{total>0&&!forceExpanded&&<button className="or-group-toggle" aria-label={(collapsed?'展开分组：':'收起分组：')+title} aria-expanded={!collapsed} aria-controls={id} onClick={()=>setMode(collapsed?'preview':'collapsed')}>{collapsed?'▸':'▾'}</button>}</div>
  {collapsed?<div className="or-group-collapsed"><span>{items.filter(a=>!isSettled(a)).length} 项待处理</span>{secondaryCount>0&&<span>{secondaryCount} 项可选</span>}</div>:<div className="or-group-body" id={id}>
   {shown.length>0&&renderItems(shown)}
   {extra>0&&!forceExpanded&&<button className="or-group-more" aria-label={(expanded?'精简分组：':'显示全部：')+title} aria-expanded={expanded} onClick={()=>setMode(expanded?'preview':'all')}>{expanded?'收起至前 '+previewLimit+' 项':'展开其余 '+extra+' 项'}<span>{expanded?items.length+' 项已显示':'当前 '+previewLimit+'/'+items.length}</span><b aria-hidden="true">{expanded?'⌃':'⌄'}</b></button>}
   {secondary}
  </div>}
 </div>
}
