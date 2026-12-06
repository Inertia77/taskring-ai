import {useRef} from 'react'
type Props={label:string;checked:boolean;disabled?:boolean;onChange:(value:boolean,element:HTMLInputElement)=>void;caption?:string;describedBy?:string}
// Only the small explicit control is actionable. A dragged/cancelled pointer never toggles it.
export function GuardedCheck({label,checked,disabled,onChange,caption,describedBy}:Props){
 const start=useRef<{x:number;y:number;scroll:number;id:number}|null>(null)
 const blocked=useRef(false)
 return <label className="or-guarded-check"
  onPointerDown={e=>{if(e.button!==0)return;blocked.current=false;start.current={x:e.clientX,y:e.clientY,scroll:window.scrollY,id:e.pointerId}}}
  onPointerMove={e=>{const p=start.current;if(p&&p.id===e.pointerId&&(Math.hypot(e.clientX-p.x,e.clientY-p.y)>10||Math.abs(window.scrollY-p.scroll)>5))blocked.current=true}}
  onPointerUp={e=>{const p=start.current;if(p&&p.id===e.pointerId&&(Math.hypot(e.clientX-p.x,e.clientY-p.y)>10||Math.abs(window.scrollY-p.scroll)>5))blocked.current=true;start.current=null}}
  onPointerLeave={()=>{if(start.current)blocked.current=true}}
  onPointerCancel={()=>{blocked.current=true;start.current=null}}
  onClickCapture={e=>{if(e.detail!==0&&blocked.current){e.preventDefault();e.stopPropagation();blocked.current=false}}}
  onKeyDown={()=>{blocked.current=false}}>
  <input type="checkbox" aria-label={label} aria-describedby={describedBy} checked={checked} disabled={disabled} onChange={e=>onChange(e.target.checked,e.currentTarget)}/>{caption&&<span>{caption}</span>}
 </label>
}
