import type {Action} from './orbitData'
import {isSettled} from './limitedOutcome'
export type WorkspaceVisibility={showDone:boolean;onShowDone:(v:boolean)=>void;visible:(items:Action[])=>Action[]}
export function WorkspaceCompleted({items,showDone,onShowDone}:{items:Action[];showDone:boolean;onShowDone:(v:boolean)=>void}){
 const count=items.filter(a=>a.done).length,skipped=items.filter(a=>a.skipped&&!a.done).length
 return <div className="or-workspace-completed"><label><input type="checkbox" checked={showDone} onChange={e=>onShowDone(e.target.checked)}/> <span>显示已完成</span><b>{count}{skipped?' · '+skipped+' 不做':''}</b></label></div>
}
export function workspaceVisible(items:Action[],showDone:boolean,pendingIds:ReadonlySet<string>){return items.filter(a=>showDone||!isSettled(a)||pendingIds.has(a.id))}
