import {domainLabel} from './domainLabel'
import {useEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react'
import type {Action,Domain,OrbitData} from './orbitData'
import {gameProgress,processedStats} from './orbitStats'
import {phaseProgress} from './dashboardPhaseModel'
import {tierLabels,tierDescriptions,tierFullLabel} from './gameConfigModel'
import type {DeckPeriod} from './deckPrefs'
import type {PersonalPeriod} from './personalOpsModel'
import {TaskDetails} from './TaskDetails'
import {actionLinks} from './taskDetailsModel'
import {GuardedCheck} from './GuardedCheck'
export const tiers=[1,2,3,4].map(id=>({id,label:tierLabels[id]}))
export function dashboardTiers(data:OrbitData,now?:number){
 return tiers.map(t=>{const games=data.games.filter(g=>g.play_tier===t.id),actions=data.actions.filter(a=>a.domain==='游戏'&&a.tier===t.id),stats=gameProgress(actions,now);return {...t,games:games.length,stats,optional:(()=>{const n=processedStats(actions.filter(a=>a.period!=='limited'&&a.optional));return n.total-n.done})()}})
}
const progress=(r:{done:number;total:number})=>r.total?r.done+'/'+r.total:'—'
type Phase='required'|'free'
type Props={aiOnly?:boolean;radar?:ReactNode;data:OrbitData;now:number;onToday:(domain:Domain|'全部',period?:PersonalPeriod,optionalOnly?:boolean)=>void;onPhaseGame:(phase:Phase|'limited',period:DeckPeriod,tier?:number,game?:string)=>void;onGame:(tier:number,period:DeckPeriod)=>void;canAiAct?:(a:Action)=>boolean;onAiToggle?:(a:Action,value:boolean,element:HTMLInputElement)=>void}
const domains=['生活','成长','事务'] as const
const shortNames:Record<string,string>={hsr:'崩铁',endfield:'终末地',azur_promilia:'蓝色星原'}
type Count={done:number;total:number}
const meter=(label:string,x:Count,onClick:()=>void)=><button className="or-telemetry-meter" aria-label={label} onClick={onClick} data-clear={x.total>0&&x.done===x.total||undefined} data-empty={!x.total||undefined}><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeOpacity=".13" strokeWidth="1.8"/><circle cx="20" cy="20" r="19.3" fill="none" stroke="currentColor" strokeOpacity=".16" strokeDasharray="1 4" strokeWidth=".65"/>{x.total>0&&x.done>0&&<circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeWidth="2" pathLength="100" strokeDasharray={100*x.done/x.total+' 100'} transform="rotate(-90 20 20)" strokeLinecap="round"/>}</svg><b>{progress(x)}</b></button>
const sigils:Record<string,string>={zzz:'ZZZ',wuwa:'WW',onmyoji:'ONM',hsr:'HSR',nte:'NTE',endfield:'EF',azur_promilia:'AP'}
function AiActionIcon({kind}:{kind:'copy'|'chat'|'archive'|'link'}){return <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{kind==='copy'?<><rect x="8" y="7" width="12" height="14" rx="2"/><path d="M16 3H6a2 2 0 0 0-2 2v12"/></>:kind==='chat'?<path d="M20 11a8 8 0 0 1-8 8H5l1.4-4A8 8 0 1 1 20 11ZM8 11h.1M12 11h.1M16 11h.1"/>:kind==='archive'?<><rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9M10 13h4"/></>:<path d="M14 4h6v6M20 4l-9 9M10 4H5v15h15v-5"/>}</svg>}
function AiPromptCopy({prompt}:{prompt:string}){
 const [status,setStatus]=useState<'idle'|'copied'|'failed'>('idle')
 useEffect(()=>{if(status!=='copied')return;const timer=window.setTimeout(()=>setStatus('idle'),1800);return()=>window.clearTimeout(timer)},[status])
 const copy=async()=>{try{await navigator.clipboard.writeText(prompt);setStatus('copied')}catch{setStatus('failed')}}
 return <><button type="button" onClick={()=>void copy()} aria-label="复制完整 Prompt" title="复制完整 Prompt" className="or-ai-action or-ai-review-copy"><AiActionIcon kind="copy"/><span aria-hidden="true">{status==='copied'?'✓ 已复制':'复制 Prompt'}</span></button><span role="status" aria-live="polite" style={{position:'absolute',width:1,height:1,overflow:'hidden',clipPath:'inset(50%)'}}>{status==='copied'?'已复制完整 Prompt':status==='failed'?'复制失败，请手动复制':''}</span>{status==='failed'&&<details open style={{flexBasis:'100%',fontSize:12,color:'#a3b4c6'}}><summary>复制失败，展开手动复制</summary><textarea aria-label="完整 Prompt" readOnly value={prompt} rows={5} className="or-field" onFocus={e=>e.currentTarget.select()}/></details>}</>
}
export function todayAiActions(data:OrbitData){
 const weekday=new Date(data.date+'T00:00:00Z').getUTCDay()
 const aiIds=new Set((data.workspace?.configuration.tasks||[]).filter(t=>t.enabled!==false&&'ai_enabled' in t&&t.ai_enabled===true&&(!t.days?.length||t.days.includes(weekday))).map(t=>t.id))
 return data.actions.filter(a=>data.workspace?!!a.definitionId&&aiIds.has(a.definitionId):a.aiCollab===true).sort((a,b)=>Number(a.done)-Number(b.done)||Number(a.optional)-Number(b.optional))
}
export function Dashboard({aiOnly=false,radar,data,now,onToday,onPhaseGame,onGame,canAiAct,onAiToggle}:Props){
 const personal=data.actions.filter(a=>!a.aiCollab&&a.domain!=='游戏'),game=data.actions.filter(a=>!a.aiCollab&&a.domain==='游戏')
 const aiToday=todayAiActions(data)
 const aiDone=aiToday.filter(a=>a.done).length
 const aiPending=aiToday.length-aiDone
 const required=phaseProgress(data.actions,false,now),free=phaseProgress(data.actions,true,now)
 const freePersonal=phaseProgress(personal,true,now),freeGame=phaseProgress(game,true,now)
 const group=(t:number)=>game.filter(a=>a.tier===t)
 const [showCompletedAi,setShowCompletedAi]=useState(false)
 const [fleetPhase,setFleetPhase]=useState<Phase>('required')
 const fleet=useRef<HTMLDialogElement>(null)
 const [fleetOpen,setFleetOpen]=useState(false)
 useEffect(()=>{const d=fleet.current;if(!d)return;if(fleetOpen&&!d.open)d.showModal();else if(!fleetOpen&&d.open)d.close()},[fleetOpen])
 const optional=fleetPhase==='free'
 const gameRows=data.games.filter(g=>g.play_tier<=4).map(g=>({g,x:phaseProgress(game.filter(a=>a.game===g.game_key),optional,now)})).filter(({x})=>x.daily.total||x.weekly.total)
 const openFleet=(phase:Phase)=>{setFleetPhase(phase);setFleetOpen(true)}
 const jump=(phase:Phase,period:DeckPeriod,tier?:number,key?:string)=>{setFleetOpen(false);onPhaseGame(phase,period,tier,key)}
 return <section className={aiOnly?"or-ai-only":"or-command-dashboard or-phase-dashboard or-telemetry-dashboard"}>
 {!aiOnly&&<>{radar}
 <section className="or-telemetry-panel" data-phase="required" aria-label="第一阶段 必要任务">
 <header className="or-telemetry-heading"><span className="or-telemetry-index">Ⅰ</span><div><small>PRIMARY ORBIT</small><h2>主轨行动</h2></div><span className="or-telemetry-status or-required-summary" title="日常 / 周常独立">今日必做 <b>{progress(required.daily)}</b></span></header>
 <div className="or-telemetry-wings">
 <div className="or-telemetry-wing or-telemetry-personal" aria-label="个人日常周常统计">
 <div className="or-telemetry-track-head"><button aria-label="查看今日行动" onClick={()=>onToday('全部','daily')}>个人与学习 ›</button><span>日常</span><span>周常</span></div>
 {domains.filter(domain=>domain!=='事务'||personal.some(a=>a.domain===domain)).map(domain=>{const x=phaseProgress(personal.filter(a=>a.domain===domain),false,now);return <div className="or-telemetry-track" data-domain={domain} key={domain}><button className="or-telemetry-label" onClick={()=>onToday(domain,'daily')}>{domainLabel(domain)}</button>{meter(domainLabel(domain)+' 日常',x.daily,()=>onToday(domain,'daily'))}{meter(domainLabel(domain)+' 周常',x.weekly,()=>onToday(domain,'weekly'))}</div>})}
 </div>
 <div className="or-command-game-table or-telemetry-wing" aria-label="游戏分级统计"><div className="or-command-table-head or-telemetry-track-head"><span>游戏星域</span><span>日常</span><span>周常</span></div>
 {[1,2,3].map(t=>{const x=phaseProgress(group(t),false,now);if(t===3&&!x.daily.total&&!x.weekly.total)return null;const go=(period:DeckPeriod)=>t===3?onPhaseGame('required',period,t):onGame(t,period);return <div className="or-command-tier or-telemetry-track" data-tier={t} key={t}><button className="or-command-tier-title or-telemetry-label" onClick={()=>go('daily')} title={tierFullLabel(t)+' · '+tierDescriptions[t]} aria-label={tierLabels[t]+' 全部游戏'}><strong>{t===3?'γ 专项':tierLabels[t]}</strong><small>{t===3?'指定任务':data.games.filter(g=>g.play_tier===t).length+' 款'}</small></button>{meter(tierLabels[t]+(t===1?' 核心日常':t===2?' 次要日常':' 必要日常'),x.daily,()=>go('daily'))}{meter(tierLabels[t]+' 周常',x.weekly,()=>go('weekly'))}</div>})}
 </div></div>
 <button className="or-telemetry-fleet-link" onClick={()=>openFleet('required')}><span aria-hidden="true">✧</span><span>按游戏查看必要进度</span><small>游戏星图 ›</small></button>
 </section>
 <section className="or-telemetry-panel" data-phase="free" aria-label="第二阶段 自由任务">
 <header className="or-telemetry-heading"><span className="or-telemetry-index">Ⅱ</span><div><small>FREE VOYAGE</small><h2>自由航行</h2></div><span className="or-telemetry-status">无完成义务</span></header>
 <div className="or-telemetry-free"><div className="or-telemetry-free-tracks"><div className="or-telemetry-track-head"><span>可选范围</span><span>日常</span><span>周常</span></div>{[{label:'个人可选',x:freePersonal,go:(k:PersonalPeriod)=>onToday('全部',k,true)},{label:'游戏可选',x:freeGame,go:(k:PersonalPeriod)=>onPhaseGame('free',k)}].map(({label,x,go})=><div className="or-telemetry-track" key={label}><span className="or-telemetry-label">{label}</span>{meter(label+' 日常',x.daily,()=>go('daily'))}{meter(label+' 周常',x.weekly,()=>go('weekly'))}</div>)}</div></div>
 <button className="or-telemetry-fleet-link" onClick={()=>openFleet('free')}><span aria-hidden="true">✧</span><span>按游戏查看自由任务</span><small>游戏星图 ›</small></button>
 <p className="or-telemetry-note">周常进度含完成及不做，不影响今日星环。事业项目独立推进。</p>
 </section>

 <section className="or-telemetry-panel" data-phase="limited" aria-label="第三阶段 限时周期"><header className="or-telemetry-heading"><span className="or-telemetry-index">Ⅲ</span><div><small>GAME EVENT HORIZON</small><h2>游戏时域</h2></div><span className="or-telemetry-status">自主选择</span></header><div className="or-event-dashboard-link">{[{n:'当前可做',v:free.limited.ready},{n:'未就绪',v:free.limited.waiting},{n:'全部待处理',v:free.limited.ready+free.limited.waiting}].map(x=><span key={x.n}><small>{x.n}</small><b>{x.v}</b></span>)}</div><button className="or-telemetry-fleet-link" onClick={()=>onPhaseGame('limited','limited')}><span aria-hidden="true">✧</span><span>查看游戏限时 / 周期</span><small>活动列表 ›</small></button><p className="or-telemetry-note">游戏专属 · 按期限自主选择；实际完成获得星辉，不影响主轨。</p></section>
 </>}
 {!!aiToday.length&&<section className="or-telemetry-panel" data-phase="free" data-dashboard-ai="true" aria-label="今日 AI 协作" data-ai-cleared={!aiPending||undefined} style={!aiPending?{'--phase-tone':'#8190a0',background:'linear-gradient(135deg,#202a364d,#111c2a 65%)'} as CSSProperties:undefined}>
 <header className="or-telemetry-heading"><span className="or-telemetry-index" aria-hidden="true">{aiPending?'✦':'✓'}</span><div><small>AI COLLABORATION</small><h2>今日 AI 协作</h2></div><span className="or-telemetry-status" aria-live="polite">{aiPending?aiPending+' 待执行 · '+aiDone+'/'+aiToday.length+' 已完成':'全部完成 · '+aiDone+'/'+aiToday.length}</span></header>
 <div className="or-task-list">{aiToday.filter(a=>!aiOnly||showCompletedAi||!a.done).map(a=>{
 const toggle=(v:boolean,el:HTMLInputElement)=>onAiToggle?.(a,v,el)
 const check=<GuardedCheck label={a.title+' · AI 协作完成'} checked={a.done} disabled={!onAiToggle||canAiAct?.(a)===false} onChange={toggle}/>
 const allLinks=actionLinks(a),resources=allLinks.filter(l=>l.label.startsWith('对话入口')||l.label.startsWith('归档入口'))
 const otherLinks=allLinks.filter(l=>!resources.includes(l))
 return <article className="or-task-wrap or-ai-row" data-ai-status={a.done?'done':'pending'} key={a.id}>
 <div className={'or-task or-ai-task'+(a.done?' done':'')}>{check}<span className="or-task-copy"><strong title={a.title}>{a.title}</strong><small className="or-task-meta">{a.done?(a.period==='weekly'?'本周已完成':'本次已完成'):'待执行 · '+(a.optional?'可选协作':'必要协作')}</small></span>
 <div className="or-ai-actions" aria-label="AI 协作操作">
 {a.note&&<AiPromptCopy key={a.note} prompt={a.note}/>}
 {resources.map(l=><a className="or-ai-action" key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" title={l.label} aria-label={l.label==='对话入口'?'打开 Chat':l.label==='归档入口'?'查看归档':l.label}><AiActionIcon kind={l.label.startsWith('对话入口')?'chat':'archive'}/><span>{l.label==='对话入口'?'打开 Chat':l.label==='归档入口'?'查看归档':l.label}</span></a>)}
 {(a.note||otherLinks.length>0)&&<TaskDetails action={{...a,links:otherLinks,url:undefined}} compact/>}
 </div></div></article>
 })}</div>
 {aiOnly&&aiDone>0&&<button className="or-ai-completed-toggle" aria-expanded={showCompletedAi} onClick={()=>setShowCompletedAi(v=>!v)}>{showCompletedAi?'收起已完成':'查看已完成 · '+aiDone+' 项'}</button>}
 <p className="or-telemetry-note">{aiPending?'独立统计 · 确认交付后勾选':'保留 Prompt、对话与归档入口'}</p>
 </section>}
 {!aiOnly&&<dialog ref={fleet} className="or-telemetry-dialog" aria-label="游戏星图明细" onClose={()=>setFleetOpen(false)} onClick={e=>{if(e.target===e.currentTarget)setFleetOpen(false)}}>
 <div className="or-telemetry-sheet"><header><div><small>FLEET / ORBITAL ATLAS</small><h2>游戏星图</h2></div><button aria-label="关闭游戏星图" onClick={()=>setFleetOpen(false)}>关闭 ×</button></header>
 <div className="or-telemetry-switch" role="group" aria-label="游戏星图阶段">{(['required','free'] as const).map(p=><button key={p} aria-pressed={p===fleetPhase} onClick={()=>setFleetPhase(p)}>{p==='required'?'Ⅰ 主轨行动':'Ⅱ 自由航行'}</button>)}</div>
 <div className="or-telemetry-planets">{gameRows.map(({g,x})=><article className="or-telemetry-planet" key={g.game_key} data-tier={g.play_tier}><button className="or-telemetry-planet-name" onClick={()=>jump(fleetPhase,x.daily.total?'daily':x.weekly.total?'weekly':'limited',g.play_tier,g.game_key)}><svg viewBox="0 0 76 60" aria-hidden="true"><circle cx="38" cy="30" r="22" fill="currentColor" fillOpacity=".09" stroke="currentColor" strokeOpacity=".75" strokeWidth=".8"/><circle cx="38" cy="30" r="27" fill="none" stroke="currentColor" strokeOpacity=".25" strokeDasharray="1 4"/><ellipse cx="38" cy="30" rx="35" ry="10" transform="rotate(-28 38 30)" fill="none" stroke="currentColor" strokeWidth="1"/><circle cx="63" cy="14" r="2" fill="currentColor"/><text x="38" y="34" textAnchor="middle" fontSize="10" fontWeight="700" fill="currentColor">{sigils[g.game_key]||g.game_key.slice(0,3).toUpperCase()}</text></svg><strong>{shortNames[g.game_key]||g.game_name}</strong></button><div className="or-telemetry-planet-meters">{(['daily','weekly'] as const).map(k=><div key={k}><small>{k==='daily'?'日常':'周常'}</small>{meter(g.game_name+' '+(optional?'自由':'必要')+(k==='daily'?'日常':'周常'),x[k],()=>jump(fleetPhase,k,g.play_tier,g.game_key))}</div>)}</div></article>)}</div>
 {!gameRows.length&&<p className="or-muted">此阶段暂无游戏任务。</p>}
 </div></dialog>}
 </section>
}
