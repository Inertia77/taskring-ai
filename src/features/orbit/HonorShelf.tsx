import {useState} from 'react'
import {useQuery,useQueryClient} from '@tanstack/react-query'
import {readHonors,claimHonor,honorTitles,isHonorCode,type HonorCode} from './honorRepository'
import {DailyRingArt} from './DailyRingMoment'
import {RankMomentArt} from './RankMoment'
import {bonusRank} from './rankMomentModel'
import {businessDate} from './orbitData'
const ranks=['A','A+','S','S+'] as const
const weeklyCodes=['weekly-exercise','weekly-venture'] as const
export function HonorShelf({uid,demo,online}:{uid:string;demo:boolean;online:boolean}){
 const qc=useQueryClient()
 const q=useQuery({queryKey:['orbit-honors',uid],queryFn:()=>readHonors(uid),enabled:!demo&&online,retry:false})
 const [replay,setReplay]=useState<HonorCode|null>(null),[busy,setBusy]=useState(false)
 const rows=q.data||[],hidden=rows.filter(r=>r.scope_key==='lifetime')
 const review=async(code:HonorCode,scope:string)=>{
  if(busy)return;setBusy(true)
  try{if(online){await claimHonor(uid,code,scope);void qc.invalidateQueries({queryKey:['orbit-honors',uid]})}}catch{/* replay is independent of automatic claim */}finally{setBusy(false);setReplay(code)}
 }
 const b=replay&&ranks.some(r=>r===replay)?bonusRank(replay as typeof ranks[number]):null
 return <section className="or-panel or-chronicle-detail" aria-label="云端荣誉"><h2>荣誉星图</h2><p>曾经达成的荣誉独立于最终日评级。每日等级每种每天一次，周度发展每种每周一次，隐藏荣誉仅一次。曾经达标的荣誉保留，回顾不增加统计。</p>
 {demo?<p>演示模式不生成荣誉。</p>:q.isError||!online?<p role="status">云端荣誉暂不可读取。</p>:q.isFetching&&!q.data?<p>读取荣誉…</p>:null}
 <div className="or-honor-grid">{ranks.map(code=>{const earned=rows.filter(r=>r.code===code);return <article key={code} className="or-honor-tile" data-earned={!!earned.length} style={{color:honorTitles[code].color}}><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34" stroke="currentColor" fill="none" strokeDasharray="2 5"/><ellipse cx="40" cy="40" rx="35" ry="12" transform="rotate(-36 40 40)" stroke="currentColor" fill="none"/><path d="M40 12 46 34 68 40 46 46 40 68 34 46 12 40 34 34Z" fill="currentColor" opacity=".15"/><text x="40" y="46" textAnchor="middle" fill="currentColor" fontSize="21" fontWeight="700">{code}</text></svg><strong>{honorTitles[code].title}</strong><small>{earned.length?earned.length+' 次':'尚未达成'}</small>{!!earned.length&&<button disabled={busy} onClick={()=>void review(code,earned[0].scope_key)}>回顾</button>}</article>})}</div>
 <h3>周度发展荣誉</h3><div className="or-weekly-honor-grid">{weeklyCodes.map((code,i)=>{const earned=rows.filter(r=>r.code===code);return <article key={code} className="or-honor-tile or-weekly-honor-tile" data-earned={!!earned.length} style={{color:honorTitles[code].color}}><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34" stroke="currentColor" fill="none" strokeDasharray="2 5"/><circle cx="40" cy="40" r="25" stroke="currentColor" fill="none" opacity=".5"/>{i===0?<path d="M12 41h15l7-14 9 27 7-13h18" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round"/>:<g fill="none" stroke="currentColor" strokeWidth="2"><path d="m18 53 20-23 12 12 14-22M52 20h12v12"/><circle cx="18" cy="53" r="4"/><circle cx="38" cy="30" r="4"/></g>}</svg><strong>{honorTitles[code].title}</strong><small>{i===0?'身体激活':'事业推进'} · {earned.length} 周</small>{!!earned.length&&<><button disabled={busy} onClick={()=>void review(code,earned[0].scope_key)}>回顾</button><details><summary>获得记录</summary>{earned.map(r=><div key={r.scope_key} className="or-weekly-honor-date"><span>{r.scope_key} 周</span><small>{r.earned_on} 达成</small></div>)}</details></>}</article>})}</div><p className="or-muted">以当周已确认的实际进度和当时规则授予；全周恢复豁免或停用不授奖。</p>
 <h3>隐秘星辰</h3>{hidden.length?hidden.map(r=>isHonorCode(r.code)&&<div className="or-chronicle-item" key={r.code}><span style={{color:honorTitles[r.code].color}}>{honorTitles[r.code].title}<small style={{display:'block'}}>{r.earned_on}</small></span>{r.played_at===null&&r.earned_on===businessDate()&&<small>新发现</small>}<button disabled={busy} onClick={()=>void review(r.code as HonorCode,r.scope_key)}>揭晓</button></div>):<p className="or-muted">星空中仍有未被发现的故事。</p>}
 {replay&&<div className="or-chronicle-replay or-honor-reveal" style={{color:honorTitles[replay].color}}>{replay==='A'?<DailyRingArt/>:b?<RankMomentArt key={b} rank={b}/>:<svg viewBox="0 0 200 140" aria-hidden="true"><g fill="none" stroke="currentColor">{[0,60,120].map(a=><ellipse key={a} cx="100" cy="70" rx="64" ry="24" transform={'rotate('+a+' 100 70)'} strokeOpacity=".7"/>)}</g><path fill="currentColor" d="M100 35 108 62 135 70 108 78 100 105 92 78 65 70 92 62Z"/></svg>}<h3>{honorTitles[replay].title}</h3><p>{honorTitles[replay].subtitle}</p><button onClick={()=>setReplay(null)}>关闭回顾</button></div>}
 </section>
}
