import type {ReactNode} from 'react'
import type {Action,Domain,OrbitData} from './orbitData'
import {ascensionProgress,rankInfo} from './ascensionModel'
import {dashboardDecision,inDashboard,phaseProgress} from './dashboardPhaseModel'
import {meter} from './telemetryMeter'
import {domainLabel} from './domainLabel'
import {tierLabels,tierDescriptions,tierFullLabel} from './gameConfigModel'
import {todayAiActions} from './Dashboard'
import {OrbitGlyph,type OrbitGlyphName} from './OrbitGlyph'
import type {OrbitPage} from './orbitNavigation'
import type {DeckPeriod} from './deckPrefs'
type Props={data:OrbitData;now:number;pending:number;dial:ReactNode;ai:ReactNode;urgent:Action[];onOpen:(page:OrbitPage)=>void;onToday:(domain:Domain|'全部',period?:'daily'|'weekly',optionalOnly?:boolean)=>void;onGame:(phase:'required'|'free'|'limited',period:DeckPeriod,tier?:number)=>void;onDeadline:(a:Action)=>void;onDetails:()=>void;chronicleStatus:'idle'|'saved'|'error'}
export function CommandOverview({data,now,pending,dial,ai,urgent,onOpen,onToday,onGame,onDeadline,onDetails,chronicleStatus}:Props){
 const {rank,primary,free,starlight}=ascensionProgress(data),info=rankInfo[rank],decision=dashboardDecision(data,now)
 const regular=data.actions.filter(a=>inDashboard(a)&&(a.period==='daily'||a.period==='sequence'))
 const stages=phaseProgress(data.actions,true,now),required=phaseProgress(data.actions,false,now)
 const next=regular.find(a=>a.required&&!a.optional&&!a.done&&a.domain!=='游戏')
 const go=()=>decision.kind==='personal'?(onToday(next?.domain||'全部','daily')):decision.kind==='games'?onGame('required','daily'):decision.kind==='weekly-personal'?onToday('全部','weekly'):decision.kind==='weekly-games'?onGame('required','weekly'):onGame('free','daily')
 const personal=data.actions.filter(a=>!a.aiCollab&&a.domain!=='游戏'),games=data.actions.filter(a=>!a.aiCollab&&a.domain==='游戏')
 const domains=(['生活','成长','事业','事务'] as const).filter(domain=>!['事务','事业'].includes(domain)||personal.some(a=>a.domain===domain))
 const freePersonal=phaseProgress(personal,true,now),freeGame=phaseProgress(games,true,now)
 const aiTasks=todayAiActions(data),aiPending=aiTasks.filter(a=>!a.done).length
 const openAi=()=>{const el=document.getElementById('or-quick-ai');el?.focus({preventScroll:true});el?.scrollIntoView({block:'start',behavior:'instant'})}
 const shortcuts:{title:string;icon:OrbitGlyphName;page:OrbitPage}[]=[{title:'经济战略',icon:'economy',page:'economy'},{title:'创作事业',icon:'creator',page:'creative'},{title:'时间星环',icon:'time',page:'time'},{title:'资料库',icon:'library',page:'resources'}]
 return <section className="or-overview" aria-label="今日指挥台">
 <section className="or-panel or-overview-core"><div className="or-overview-dial">{dial}</div><div className="or-overview-status"><div className="or-eyebrow">ORBIT ASCENSION</div><h2 style={{color:info.color}}>{rank==='voyaging'?'航行中':rank+' · '+info.label}</h2><strong>{primary.total?primary.total-primary.done+' 项主轨待办':'暂无主轨任务'}</strong><small>自由 {free.done}/{free.total} · 星辉 +{starlight}</small><button className="or-primary-cta" onClick={go}>{decision.kind==='clear'?'自由航行（可选）':decision.kind.startsWith('weekly')?'查看周常':'继续主轨行动'} ›</button><button className="or-archive-cta" onClick={()=>onOpen('chronicle')}><OrbitGlyph name="history"/> 星轨档案 <span>›</span></button>{pending>0&&<small className="or-pending-text">{pending} 项待同步，未计入云端完成度</small>}{chronicleStatus==='error'&&<small role="status">快照同步未确认</small>}</div></section>
 <section className="or-panel or-overview-progress" aria-label="今日星域"><header><h2>主轨星图</h2><small>已确认 · 日常 / 周常</small></header>
 <div className="or-telemetry-wings or-home-rings"><div className="or-telemetry-wing" aria-label="个人与学习进度"><div className="or-telemetry-track-head"><span>个人与学习</span><span>日常</span><span>周常</span></div>
 {domains.map(domain=>{const x=phaseProgress(personal.filter(a=>a.domain===domain),false,now);return <div className="or-telemetry-track" data-domain={domain} key={domain}><button className="or-home-ring-label" onClick={()=>onToday(domain,'daily')}>{domainLabel(domain)}</button>{meter(domainLabel(domain)+' 日常',x.daily,()=>onToday(domain,'daily'))}{meter(domainLabel(domain)+' 周常',x.weekly,()=>onToday(domain,'weekly'))}</div>})}</div>
 <div className="or-telemetry-wing" aria-label="游戏分级进度"><div className="or-telemetry-track-head"><span>游戏星域</span><span>日常</span><span>周常</span></div>
 {[1,2,3].map(t=>{const x=phaseProgress(games.filter(a=>a.tier===t),false,now);if(t===3&&!x.daily.total&&!x.weekly.total)return null;return <div className="or-telemetry-track" data-tier={t} key={t}><button className="or-home-ring-label" title={tierFullLabel(t)+' · '+tierDescriptions[t]} onClick={()=>onGame('required','daily',t)}>{t===3?'γ 专项':tierLabels[t]}</button>{meter(tierLabels[t]+(t===1?' 核心日常':t===2?' 次要日常':' 必要日常'),x.daily,()=>onGame('required','daily',t))}{meter(tierLabels[t]+' 周常',x.weekly,()=>onGame('required','weekly',t))}</div>})}</div></div></section>
 <section className="or-overview-shortcuts" aria-label="快捷入口">{shortcuts.map(t=><button key={t.page} onClick={()=>onOpen(t.page)}><OrbitGlyph name={t.icon}/><span>{t.title}</span></button>)}<button className="or-ai-shortcut" onClick={openAi} aria-label={'AI 协作'+(aiPending>0?' · '+aiPending:'')}><OrbitGlyph name="task"/><span>AI 协作</span>{aiPending>0&&<b className="or-shortcut-count" aria-hidden="true">{aiPending}</b>}</button><a href="https://calendar.google.com/" target="_blank" rel="noopener noreferrer"><OrbitGlyph name="plan"/><span>现实日程</span></a></section>
 <section className="or-panel or-overview-phases" aria-label="三相行动"><header><h2>今日行动</h2><button onClick={onDetails}>详细态势 ›</button></header><div className="or-phase-line" data-phase="required"><span>Ⅰ</span><div><strong>主轨行动</strong><small>日常 {primary.done}/{primary.total} · 周常 {required.weekly.done}/{required.weekly.total}</small></div><button onClick={()=>onToday('全部','daily')}>查看今日行动</button><button onClick={()=>onGame('required','daily')}>游戏 ›</button></div><div className="or-phase-line" data-phase="free"><span>Ⅱ</span><div><strong>自由航行</strong><small>日常 {free.done}/{free.total} · 周常 {stages.weekly.done}/{stages.weekly.total}</small></div><button onClick={()=>onToday('全部','daily',true)}>个人可选</button><button onClick={()=>onGame('free','daily')}>游戏 ›</button></div><div className="or-home-free-rings" aria-label="自由航行分项进度">{[{label:"个人可选",x:freePersonal,go:(p:"daily"|"weekly")=>onToday("全部",p,true)},{label:"游戏可选",x:freeGame,go:(p:"daily"|"weekly")=>onGame("free",p)}].map(({label,x,go})=><div className="or-home-free-row" key={label}><span>{label}</span><div><small>日常</small>{meter(label+" 日常",x.daily,()=>go("daily"))}</div><div><small>周常</small>{meter(label+" 周常",x.weekly,()=>go("weekly"))}</div></div>)}</div><div className="or-phase-line" data-phase="limited"><span>Ⅲ</span><div><strong>游戏时域</strong><small>{stages.limited.ready} 可做 · {urgent.length} 临期</small></div><button onClick={()=>onGame('limited','limited')}>活动 ›</button></div>{urgent.slice(0,2).map(a=><button className="or-overview-urgent" key={a.id} onClick={()=>onDeadline(a)}><span>临期</span><strong>{a.title}</strong><span>›</span></button>)}</section>

 <div className="or-overview-ai" id="or-quick-ai" tabIndex={-1}>{aiTasks.length?ai:<section className="or-panel or-muted">今日暂无 AI 协作安排。</section>}</div>
 </section>
}
