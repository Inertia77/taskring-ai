import {useState} from 'react'
import {useQuery,useQueryClient} from '@tanstack/react-query'
import {readHonors,claimHonor,honorTitles,isHonorCode,type HonorCode} from './honorRepository'
import {DailyRingArt} from './DailyRingMoment'
import {RankMomentArt} from './RankMoment'
import {bonusRank,quietMoment} from './rankMomentModel'
import {businessDate} from './orbitData'
const ranks=['A','A+','S','S+'] as const
export function HonorShelf({uid,demo,online}:{uid:string;demo:boolean;online:boolean}){
 const qc=useQueryClient()
 const q=useQuery({queryKey:['orbit-honors',uid],queryFn:()=>readHonors(uid),enabled:!demo&&online,retry:false})
 const [replay,setReplay]=useState<HonorCode|null>(null),[busy,setBusy]=useState(false)
 const rows=q.data||[],hidden=rows.filter(r=>r.scope_key==='lifetime')
 const review=async(code:HonorCode,scope:string)=>{
  if(busy)return;setBusy(true)
  try{if(online&&!quietMoment(Date.now())){await claimHonor(uid,code,scope);void qc.invalidateQueries({queryKey:['orbit-honors',uid]})}}catch{/* replay is independent of automatic claim */}finally{setBusy(false);setReplay(code)}
 }
 const b=replay&&ranks.some(r=>r===replay)?bonusRank(replay as typeof ranks[number]):null
 return <section className="or-panel or-chronicle-detail" aria-label="云端荣誉"><h2>荣誉星图</h2><p>曾经达成的荣誉独立于最终日评级。每日等级只授予一次，隐藏荣誉仅授予一次。回顾不增加统计。</p>
 {demo?<p>演示模式不生成荣誉。</p>:q.isError||!online?<p role="status">云端荣誉暂不可读取。</p>:q.isFetching&&!q.data?<p>读取荣誉…</p>:null}
 {ranks.map(code=>{const earned=rows.filter(r=>r.code===code);return <div key={code} className="or-chronicle-item"><span style={{color:honorTitles[code].color}}>{code} · {honorTitles[code].title}</span><small>{earned.length} 次</small>{!!earned.length&&<button disabled={busy} onClick={()=>void review(code,earned[0].scope_key)}>回顾</button>}</div>})}
 <h3>隐秘星辰</h3>{hidden.length?hidden.map(r=>isHonorCode(r.code)&&<div className="or-chronicle-item" key={r.code}><span style={{color:honorTitles[r.code].color}}>{honorTitles[r.code].title}<small style={{display:'block'}}>{r.earned_on}</small></span>{r.played_at===null&&r.earned_on===businessDate()&&<small>新发现</small>}<button disabled={busy} onClick={()=>void review(r.code as HonorCode,r.scope_key)}>揭晓</button></div>):<p className="or-muted">星空中仍有未被发现的故事。</p>}
 {replay&&<div className="or-chronicle-replay or-honor-reveal" style={{color:honorTitles[replay].color}}>{replay==='A'?<DailyRingArt/>:b?<RankMomentArt key={b} rank={b}/>:<svg viewBox="0 0 200 140" aria-hidden="true"><g fill="none" stroke="currentColor">{[0,60,120].map(a=><ellipse key={a} cx="100" cy="70" rx="64" ry="24" transform={'rotate('+a+' 100 70)'} strokeOpacity=".7"/>)}</g><path fill="currentColor" d="M100 35 108 62 135 70 108 78 100 105 92 78 65 70 92 62Z"/></svg>}<h3>{honorTitles[replay].title}</h3><p>{honorTitles[replay].subtitle}</p><button onClick={()=>setReplay(null)}>关闭回顾</button></div>}
 </section>
}
