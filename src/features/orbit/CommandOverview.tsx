import type {ReactNode} from 'react'
import type {Action,Domain,OrbitData} from './orbitData'
import {ascensionProgress,rankInfo} from './ascensionModel'
import {dashboardDecision,inDashboard,phaseProgress} from './dashboardPhaseModel'
import {executionStats} from './orbitStats'
import {todayAiActions} from './Dashboard'
import {OrbitGlyph,type OrbitGlyphName} from './OrbitGlyph'
import type {OrbitPage} from './orbitNavigation'
import type {DeckPeriod} from './deckPrefs'
type Props={data:OrbitData;now:number;pending:number;dial:ReactNode;ai:ReactNode;urgent:Action[];onOpen:(page:OrbitPage)=>void;onToday:(domain:Domain|'全部',period?:'daily'|'weekly',optionalOnly?:boolean)=>void;onGame:(phase:'required'|'free'|'limited',period:DeckPeriod)=>void;onDeadline:(a:Action)=>void;onDetails:()=>void;chronicleStatus:'idle'|'saved'|'error'}
export function CommandOverview({data,now,pending,dial,ai,urgent,onOpen,onToday,onGame,onDeadline,onDetails,chronicleStatus}:Props){
 const {rank,primary,free,starlight}=ascensionProgress(data),info=rankInfo[rank],decision=dashboardDecision(data,now)
 const regular=data.actions.filter(a=>inDashboard(a)&&(a.period==='daily'||a.period==='sequence'))
 const counts=(domain:Domain)=>executionStats(regular.filter(a=>a.domain===domain&&a.required&&!a.optional))
 const stages=phaseProgress(data.actions,true,now),required=phaseProgress(data.actions,false,now)
 const next=regular.find(a=>a.required&&!a.optional&&!a.done&&a.domain!=='游戏')
 const go=()=>decision.kind==='personal'?(next?.domain==='生活'?onOpen('personal'):next?.domain==='成长'?onOpen('study'):onToday('全部')):decision.kind==='games'?onGame('required','daily'):decision.kind==='weekly-personal'?onToday('全部','weekly'):decision.kind==='weekly-games'?onGame('required','weekly'):onGame('free','daily')
 const tiles:{title:string;icon:OrbitGlyphName;color:string;domain:Domain;go:()=>void}[]=[{title:'生命维护',icon:'life',color:'#70dbc9',domain:'生活',go:()=>onOpen('personal')},{title:'双轨学习',icon:'study',color:'#b4a0f6',domain:'成长',go:()=>onOpen('study')},{title:'游戏星域',icon:'games',color:'#efcb8a',domain:'游戏',go:()=>onGame('required','daily')}]
 const aiTasks=todayAiActions(data),aiPending=aiTasks.filter(a=>!a.done).length
 const openAi=()=>{const el=document.getElementById('or-quick-ai');el?.focus({preventScroll:true});el?.scrollIntoView({block:'start',behavior:'instant'})}
 const shortcuts:{title:string;icon:OrbitGlyphName;page:OrbitPage}[]=[{title:'经济战略',icon:'project',page:'economy'},{title:'创作事业',icon:'external',page:'creative'},{title:'时间星环',icon:'time',page:'time'},{title:'资料库',icon:'library',page:'resources'}]
 return <section className="or-overview" aria-label="今日指挥台">
 <section className="or-panel or-overview-core"><div className="or-overview-dial">{dial}</div><div className="or-overview-status"><div className="or-eyebrow">ORBIT ASCENSION</div><h2 style={{color:info.color}}>{rank==='voyaging'?'航行中':rank+' · '+info.label}</h2><strong>{primary.total?primary.total-primary.done+' 项主轨待办':'暂无主轨任务'}</strong><small>自由 {free.done}/{free.total} · 星辉 +{starlight}</small><button className="or-primary-cta" onClick={go}>{decision.kind==='clear'?'自由航行（可选）':decision.kind.startsWith('weekly')?'查看周常':'继续主轨行动'} ›</button><button className="or-archive-cta" onClick={()=>onOpen('chronicle')}><OrbitGlyph name="history"/> 星轨档案 <span>›</span></button>{pending>0&&<small className="or-pending-text">{pending} 项待同步，未计入云端完成度</small>}{chronicleStatus==='error'&&<small role="status">快照同步未确认</small>}</div></section>
 <section className="or-overview-domains" aria-label="今日星域">{tiles.map(t=>{const c=counts(t.domain);return <button key={t.domain} style={{color:t.color}} onClick={t.go}><OrbitGlyph name={t.icon}/><span>{t.title}</span><b>{c.total?c.done+'/'+c.total:'—'}</b><i><em style={{width:(c.total?100*c.done/c.total:0)+'%'}}/></i></button>})}</section>
 <section className="or-overview-shortcuts" aria-label="快捷入口">{shortcuts.map(t=><button key={t.page} onClick={()=>onOpen(t.page)}><OrbitGlyph name={t.icon}/><span>{t.title}</span></button>)}<button className="or-ai-shortcut" onClick={openAi}><OrbitGlyph name="task"/><span>AI 协作{aiPending>0?' · '+aiPending:''}</span></button><a href="https://calendar.google.com/" target="_blank" rel="noopener noreferrer"><OrbitGlyph name="plan"/><span>现实日程</span></a></section>
 <section className="or-panel or-overview-phases" aria-label="三相行动"><header><h2>今日行动</h2><button onClick={onDetails}>详细态势 ›</button></header><div className="or-phase-line" data-phase="required"><span>Ⅰ</span><div><strong>主轨行动</strong><small>日常 {primary.done}/{primary.total} · 周常 {required.weekly.done}/{required.weekly.total}</small></div><button onClick={()=>onToday('全部','daily')}>查看今日行动</button><button onClick={()=>onGame('required','daily')}>游戏 ›</button></div><div className="or-phase-line" data-phase="free"><span>Ⅱ</span><div><strong>自由航行</strong><small>日常 {free.done}/{free.total} · 周常 {stages.weekly.done}/{stages.weekly.total}</small></div><button onClick={()=>onToday('全部','daily',true)}>个人可选</button><button onClick={()=>onGame('free','daily')}>游戏 ›</button></div><div className="or-phase-line" data-phase="limited"><span>Ⅲ</span><div><strong>游戏时域</strong><small>{stages.limited.ready} 可做 · {urgent.length} 临期</small></div><button onClick={()=>onGame('limited','limited')}>活动 ›</button></div>{urgent.slice(0,2).map(a=><button className="or-overview-urgent" key={a.id} onClick={()=>onDeadline(a)}><span>临期</span><strong>{a.title}</strong><span>›</span></button>)}</section>

 <div className="or-overview-ai" id="or-quick-ai" tabIndex={-1}>{aiTasks.length?ai:<section className="or-panel or-muted">今日暂无 AI 协作安排。</section>}</div>
 </section>
}
