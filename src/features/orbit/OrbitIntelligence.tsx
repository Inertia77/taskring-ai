import type {Action,Domain,OrbitData} from './orbitData'
import type {DeckPeriod} from './deckPrefs'
import type {PersonalPeriod} from './personalOpsModel'
import {intelligence,type Focus} from './intelligenceModel'
type Props={data:OrbitData;now:number;pending:number;onToday:(domain:Domain|'全部',period?:PersonalPeriod,optionalOnly?:boolean)=>void;onPhaseGame:(phase:'required'|'free',period:DeckPeriod,tier?:number,game?:string)=>void;onDeadline:(a:Action)=>void}
export function OrbitIntelligence({data,now,pending,onToday,onPhaseGame,onDeadline}:Props){
 const x=intelligence(data,now)
 const openFocus=(f:Focus)=>f.domain==='游戏'?onPhaseGame('required','daily',f.tier):onToday(f.domain,'daily')
 const openFront=(game:boolean)=>{const f=game?x.games:x.personal;const period=f.remaining?'daily':f.ready?'limited':f.weekly?'weekly':f.waiting?'limited':'daily';if(game)onPhaseGame('required',period);else onToday('全部',period==='weekly'?'weekly':'daily')}
 const first=x.steps[0]
 const headline=x.allClear?(x.complete?'今日作战结束':'当前无必要待办'):first.kind==='urgent'?'优先处理必要临期':x.remaining?'继续必要作战':first.kind==='weekly'?'检查必要周常':first.kind==='limited'?'处理必要限时':'日常已清空 · 等待限时开放'
 return <section className="or-intelligence" aria-label="星域态势分析">
 <header className="or-intel-heading"><small>ORBIT INTELLIGENCE</small><h2>星域态势分析</h2></header>
 <div className="or-intel-fronts">
 <svg className="or-intel-orbit" viewBox="0 0 340 92" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="170" cy="46" rx="163" ry="35" stroke="#53778c" strokeDasharray="2 5" fill="none" strokeOpacity=".6"/><ellipse cx="170" cy="46" rx="148" ry="27" stroke="#8bc8bf" fill="none" strokeOpacity=".38"/><circle cx="24" cy="46" r="2.5" fill="#8bd6c3"/><circle cx="316" cy="46" r="2.5" fill="#b8a0e8"/></svg>
 <button className="or-intel-front" data-clear={!x.games.remaining&&!x.games.weekly&&!x.games.ready&&!x.games.waiting||undefined} onClick={()=>openFront(true)}><small>游戏战线</small><strong>{x.games.status}</strong><span>{x.games.remaining?'日常 '+x.games.remaining+' 项':x.games.ready?'限时 '+x.games.ready+' 项':x.games.weekly?'日常已清 · 周常 '+x.games.weekly:x.games.waiting?'限时 '+x.games.waiting+' 未就绪':'日常无待办'} ›</span></button>
 <div className="or-intel-core" data-clear={x.remaining===0||undefined}><small>必要日常待办</small><b>{String(x.remaining).padStart(2,'0')}</b></div>
 <button className="or-intel-front" data-clear={!x.personal.remaining&&!x.personal.weekly&&!x.personal.ready&&!x.personal.waiting||undefined} onClick={()=>openFront(false)}><small>个人战线</small><strong>{x.personal.status}</strong><span>{x.personal.remaining?'日常 '+x.personal.remaining+' 项':x.personal.weekly?'日常已清 · 周常 '+x.personal.weekly:'日常无待办'} ›</span></button>
 </div>
 {x.focus.length>0&&<div className="or-intel-section"><div className="or-intel-label"><span>待办集中度</span><small>TASK CONCENTRATION</small></div><div className="or-intel-beam">{x.focus.map(f=><span key={f.key} style={{flex:f.count,background:f.color}}/>)}</div><div className="or-intel-focus">{x.focus.map(f=><button key={f.key} onClick={()=>openFocus(f)} style={{color:f.color}}><i style={{background:f.color}}/>{f.label} <b>{f.count}项</b><small>{Math.round(f.count/x.remaining*100)}%</small></button>)}</div></div>}
 <div className="or-intel-section"><div className="or-intel-label"><span>行动导航</span><small>ACTION VECTOR</small></div><strong className="or-intel-recommend" data-urgent={first.kind==='urgent'||undefined}>{headline}</strong>
 <div className="or-intel-vector">{x.steps.map((step,i)=>{const title=step.kind==='daily'?step.focus.label:step.kind==='weekly'?(step.game?'游戏周常':'个人周常'):step.kind==='free'?'自由巡游':step.kind==='urgent'?'必要临期':'必要限时';const caption=step.kind==='daily'?step.focus.count+' 项待办':step.kind==='weekly'?step.count+' 项待办':step.kind==='free'?'自主选择':step.action.title;const go=()=>{if(step.kind==='daily')openFocus(step.focus);else if(step.kind==='weekly'){if(step.game)onPhaseGame('required','weekly');else onToday('全部','weekly')}else if(step.kind==='free')onPhaseGame('free','daily');else onDeadline(step.action)};return <button key={i} onClick={go} data-kind={step.kind}><i/><strong>{title}</strong><small>{caption}</small></button>})}</div>
 </div>
 <div className="or-intel-section or-intel-stellar"><div className="or-intel-label"><span>星辉纪行</span><small>STELLAR RECORD</small></div><div className="or-intel-stellar-row"><svg viewBox="0 0 60 60" aria-hidden="true" data-lit={x.complete||undefined}><circle cx="30" cy="30" r="25" fill="none" stroke="currentColor" strokeDasharray="1 4"/><ellipse cx="30" cy="30" rx="29" ry="10" transform="rotate(-30 30 30)" fill="none" stroke="currentColor" opacity=".7"/><path d="M30 12 Q32 28 48 30 Q32 32 30 48 Q28 32 12 30 Q28 28 30 12Z" fill="currentColor"/></svg><div><strong>{x.complete?'今日星辉已点亮':x.dailyTotal?'今日星辉待点亮':'今日无必要日常'}</strong><small>历史连续纪录尚未建立可信快照</small></div></div></div>
 {pending>0&&<p className="or-intel-sync" role="status">待同步 {pending} 项 · 当前仅统计已确认状态</p>}
 </section>
}
