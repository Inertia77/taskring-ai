import {useEffect,useMemo,useRef,useState} from 'react'
import {useQueryClient} from '@tanstack/react-query'
import {captureSnapshot} from './chronicleModel'
import {saveChronicle} from './chronicleRepository'
import type {OrbitData} from './orbitData'
export function useChronicleCapture(uid:string,data:OrbitData|undefined,enabled:boolean,observedAt:number){
 const qc=useQueryClient(),saved=useRef(''),[status,setStatus]=useState<'idle'|'saved'|'error'>('idle')
 const fingerprint=useMemo(()=>data&&data.workspace?JSON.stringify([uid,data.date,data.workspace.config_revision,data.revision,captureSnapshot(data)]):'', [uid,data])
 useEffect(()=>{
  if(!enabled||!data||!fingerprint||saved.current===fingerprint||!observedAt)return
  let active=true
  void saveChronicle(uid,data,observedAt).then(()=>{if(active){saved.current=fingerprint;setStatus('saved');void qc.invalidateQueries({queryKey:['orbit-chronicle',uid]})}}).catch(()=>{if(active)setStatus('error')})
  return()=>{active=false}
 },[uid,data,enabled,observedAt,fingerprint,qc])
 return status
}
