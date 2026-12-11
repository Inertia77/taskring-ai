import type {DevelopmentProgress,VentureKind} from './developmentModel'
export function VentureProgress({progress,kind,onRecord}:{progress?:DevelopmentProgress;kind:VentureKind;onRecord:(kind:VentureKind,result:boolean)=>void}){
 if(!progress?.active)return null
 const p=progress,minutes=Math.floor((kind==='creator'?p.creatorSeconds:p.economySeconds)/60),done=kind==='creator'?p.creatorToday:p.economyToday
 return <section className="or-panel or-development-panel" aria-label="事业推进轨道"><header><div><small>VENTURE TRACK</small><h2>事业推进 · {p.ventureRequired?(p.ventureDone?'今日已完成':'今日主轨待办'):'今日自由推进'}</h2></div><b>{p.ventureDays}/4 天</b></header><p>经济或创作任选一项：20分钟实际投入，或记录一个明确成果。今日此领域 {minutes}/20 分钟{done?' · 已达成':''}。</p><div className="or-venture-week"><span>创作 <b>{p.creatorDays}/2 天</b></span><span>经济 <b>{p.economyDays}/1 天</b></span><span>周目标 <b>{p.ventureWeekDone?'达成':'推进中'}</b></span></div><small>四个不同推进日；至少两天创作、另一天经济。两类同日完成只计一个推进日。其余一天任选。</small><div className="or-sector-actions"><button className="or-primary-cta" onClick={()=>onRecord(kind,false)}>打开推进计时</button><button onClick={()=>onRecord(kind,true)}>记录实质成果</button></div><small>填写具体推进内容或成果及真实耗时，不需要凑时间。</small></section>
}
