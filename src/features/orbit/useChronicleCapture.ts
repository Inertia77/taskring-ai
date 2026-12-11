import {useEffect,useMemo,useRef,useState} from 'react'
import {useQueryClient} from '@tanstack/react-query'
import {captureSnapshot} from './chronicleModel'
import {saveChronicle} from './chronicleRepository'
import type {OrbitData} from './orbitData'
export function useChronicleCapture(uid:string,data:OrbitData|undefined,enabled:boolean,observedAt:number){
 const qc=useQueryClient(),saved=useRef(''),[receipt,setReceipt]=useState<{key:string;status:'saved'|'error'}|null>(null)
 const fingerprint=useMemo(()=>data&&data.workspace?JSON.stringify([uid,data.date,data.workspace.config_revision,data.revision,captureSnapshot(data)]):'', [uid,data])
 useEffect(()=>{
  if(!enabled||!data||!fingerprint||saved.current===fingerprint||!observedAt)return
  let active=true
  void saveChronicle(uid,data,observedAt).then(()=>{if(active){saved.current=fingerprint;setReceipt({key:fingerprint,status:'saved'});void qc.invalidateQueries({queryKey:['orbit-chronicle',uid]});void qc.invalidateQueries({queryKey:['orbit-honors',uid]})}}).catch(()=>{if(active)setReceipt({key:fingerprint,status:'error'})})
  return()=>{active=false}
 },[uid,data,enabled,observedAt,fingerprint,qc])
 return receipt?.key===fingerprint?receipt.status:'idle'
}
