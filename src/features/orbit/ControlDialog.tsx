import {useEffect,useRef,type ReactNode} from 'react'
import {createPortal} from 'react-dom'
/** Native top-layer modal: stays visible at any list scroll position and traps focus. */
export function ControlDialog({title,busy,onClose,children}:{title:string;busy:boolean;onClose:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const el=ref.current;if(!el)return;el.showModal();return()=>{if(el.open)el.close()}},[])
 return createPortal(<dialog ref={ref} className="or-control-dialog" aria-label={title} onCancel={e=>{e.preventDefault();if(!busy)onClose()}}><div className="or-control-dialog-head"><h2>{title}</h2><button type="button" disabled={busy} onClick={onClose}>关闭</button></div>{children}</dialog>,document.querySelector('.or-app')||document.body)
}
