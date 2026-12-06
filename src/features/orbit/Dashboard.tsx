import {useEffect,useRef,useState} from 'react'
import type {Domain,OrbitData} from './orbitData'
import {gameProgress} from './orbitStats'
import {phaseProgress} from './dashboardPhaseModel'
import {tierLabels,tierDescriptions,tierFullLabel} from './gameConfigModel'
import type {DeckPeriod} from './deckPrefs'
import type {PersonalPeriod} from './personalOpsModel'
export const tiers=[1,2,3,4].map(id=>({id,label:tierLabels[id]}))
export function dashboardTiers(data:OrbitData,now?:number){
 return tiers.map(t=>{const games=data.games.filter(g=>g.play_tier===t.id),actions=data.actions.filter(a=>a.domain==='游戏'&&a.tier===t.id),stats=gameProgress(actions,now);return {...t,games:games.length,stats,optional:actions.filter(a=>a.period!=='limited'&&a.optional&&!a.done).length}})
}
const progress=(r:{done:number;total:number})=>r.total?r.done+'/'+r.total:'—'
type Phase='required'|'free'
type Props={data:OrbitData;now:number;onToday:(domain:Domain|'全部',period?:PersonalPeriod,optionalOnly?:boolean)=>void;onPhaseGame:(phase:Phase,period:DeckPeriod,tier?:number,game?:string)=>void;onGame:(tier:number,period:DeckPeriod)=>void}
const domains=['事务','成长','生活'] as const
const shortNames:Record<string,string>={hsr:'崩铁',endfield:'终末地',azur_promilia:'蓝色星原'}
type Count={done:number;total:number}
const meter=(label:string,x:Count,onClick:()=>void)=><button className="or-telemetry-meter" aria-label={label} onClick={onClick} data-clear={x.total>0&&x.done===x.total||undefined} data-empty={!x.total||undefined}><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeOpacity=".13" strokeWidth="1.8"/><circle cx="20" cy="20" r="19.3" fill="none" stroke="currentColor" strokeOpacity=".16" strokeDasharray="1 4" strokeWidth=".65"/>{x.total>0&&x.done>0&&<circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeWidth="2" pathLength="100" strokeDasharray={100*x.done/x.total+' 100'} transform="rotate(-90 20 20)" strokeLinecap="round"/>}</svg><b>{progress(x)}</b></button>
const sigils:Record<string,string>={zzz:'ZZZ',wuwa:'WW',onmyoji:'ONM',hsr:'HSR',nte:'NTE',endfield:'EF',azur_promilia:'AP'}
export function Dashboard({data,now,onToday,onPhaseGame,onGame}:Props){
 const personal=data.actions.filter(a=>a.domain!=='游戏'),game=data.actions.filter(a=>a.domain==='游戏')
 const required=phaseProgress(data.actions,false,now),free=phaseProgress(data.actions,true,now)
 const freePersonal=phaseProgress(personal,true,now),freeGame=phaseProgress(game,true,now)
 const group=(t:number)=>game.filter(a=>a.tier===t)
 const [fleetPhase,setFleetPhase]=useState<Phase>('required')
 const fleet=useRef<HTMLDialogElement>(null)
 const [fleetOpen,setFleetOpen]=useState(false)
 useEffect(()=>{const d=fleet.current;if(!d)return;if(fleetOpen&&!d.open)d.showModal();else if(!fleetOpen&&d.open)d.close()},[fleetOpen])
 const optional=fleetPhase==='free'
 const gameRows=data.games.filter(g=>g.play_tier<=4).map(g=>({g,x:phaseProgress(game.filter(a=>a.game===g.game_key),optional,now)})).filter(({x})=>x.daily.total||x.weekly.total||x.limited.ready||x.limited.waiting)
 const openFleet=(phase:Phase)=>{setFleetPhase(phase);setFleetOpen(true)}
 const jump=(phase:Phase,period:DeckPeriod,tier?:number,key?:string)=>{setFleetOpen(false);onPhaseGame(phase,period,tier,key)}
 const limited=(phase:Phase,x:typeof required)=> <button className="or-telemetry-limited" onClick={()=>onPhaseGame(phase,'limited')} aria-label={(phase==='required'?'指定必要限时':'自由限时')+' '+x.limited.ready+' 可做'}><span>{phase==='required'?'必要限时':'自由限时'}</span><b>{x.limited.ready}<small> 可做</small></b><small>{x.limited.waiting} 未就绪 ›</small></button>
 return <section className="or-command-dashboard or-phase-dashboard or-telemetry-dashboard">
 <section className="or-telemetry-panel" data-phase="required" aria-label="第一阶段 必要任务">
 <header className="or-telemetry-heading"><span className="or-telemetry-index">Ⅰ</span><div><small>REQUIRED OPERATIONS</small><h2>必要作战</h2></div><span className="or-telemetry-status">日常 / 周常独立</span></header>
 <div className="or-telemetry-wings">
 <div className="or-telemetry-wing or-telemetry-personal" aria-label="个人日常周常统计">
 <div className="or-telemetry-track-head"><button aria-label="查看今日行动" onClick={()=>onToday('全部','daily')}>个人行动 ›</button><span>日常</span><span>周常</span></div>
 {domains.map(domain=>{const x=phaseProgress(personal.filter(a=>a.domain===domain),false,now);return <div className="or-telemetry-track" data-domain={domain} key={domain}><button className="or-telemetry-label" onClick={()=>onToday(domain,'daily')}>{domain}</button>{meter(domain+' 日常',x.daily,()=>onToday(domain,'daily'))}{meter(domain+' 周常',x.weekly,()=>onToday(domain,'weekly'))}</div>})}
 </div>
 <div className="or-command-game-table or-telemetry-wing" aria-label="游戏分级统计"><div className="or-command-table-head or-telemetry-track-head"><span>游戏作战</span><span>日常</span><span>周常</span></div>
 {[1,2,3].map(t=>{const x=phaseProgress(group(t),false,now);if(t===3&&!x.daily.total&&!x.weekly.total)return null;const go=(period:DeckPeriod)=>t===3?onPhaseGame('required',period,t):onGame(t,period);return <div className="or-command-tier or-telemetry-track" data-tier={t} key={t}><button className="or-command-tier-title or-telemetry-label" onClick={()=>go('daily')} title={tierFullLabel(t)+' · '+tierDescriptions[t]} aria-label={tierLabels[t]+' 全部游戏'}><strong>{t===3?'γ 专项':tierLabels[t]}</strong><small>{t===3?'指定任务':data.games.filter(g=>g.play_tier===t).length+' 款'}</small></button>{meter(tierLabels[t]+(t===1?' 核心日常':t===2?' 次要日常':' 必要日常'),x.daily,()=>go('daily'))}{meter(tierLabels[t]+' 周常',x.weekly,()=>go('weekly'))}</div>})}
 </div></div>
 <div className="or-telemetry-total"><div><small>今日必要</small><b>{progress(required.daily)}</b></div><div><small>本周必要</small><b>{progress(required.weekly)}</b></div>{limited('required',required)}</div>
 <button className="or-telemetry-fleet-link" onClick={()=>openFleet('required')}><span aria-hidden="true">✧</span><span>按游戏查看必要进度</span><small>游戏星图 ›</small></button>
 </section>
 <section className="or-telemetry-panel" data-phase="free" aria-label="第二阶段 自由任务">
 <header className="or-telemetry-heading"><span className="or-telemetry-index">Ⅱ</span><div><small>FREE EXPLORATION</small><h2>自由巡游</h2></div><span className="or-telemetry-status">无完成义务</span></header>
 <div className="or-telemetry-free"><div className="or-telemetry-free-tracks"><div className="or-telemetry-track-head"><span>可选范围</span><span>日常</span><span>周常</span></div>{[{label:'个人可选',x:freePersonal,go:(k:PersonalPeriod)=>onToday('全部',k,true)},{label:'游戏可选',x:freeGame,go:(k:PersonalPeriod)=>onPhaseGame('free',k)}].map(({label,x,go})=><div className="or-telemetry-track" key={label}><span className="or-telemetry-label">{label}</span>{meter(label+' 日常',x.daily,()=>go('daily'))}{meter(label+' 周常',x.weekly,()=>go('weekly'))}</div>)}</div>{limited('free',free)}</div>
 <button className="or-telemetry-fleet-link" onClick={()=>openFleet('free')}><span aria-hidden="true">✧</span><span>按游戏查看自由任务</span><small>游戏星图 ›</small></button>
 <p className="or-telemetry-note">自由进度不影响今日星环；未开放、待核验或过期活动不计为可做。</p>
 </section>
 <dialog ref={fleet} className="or-telemetry-dialog" aria-label="游戏星图明细" onClose={()=>setFleetOpen(false)} onClick={e=>{if(e.target===e.currentTarget)setFleetOpen(false)}}>
 <div className="or-telemetry-sheet"><header><div><small>FLEET / ORBITAL ATLAS</small><h2>游戏星图</h2></div><button aria-label="关闭游戏星图" onClick={()=>setFleetOpen(false)}>关闭 ×</button></header>
 <div className="or-telemetry-switch" role="group" aria-label="游戏星图阶段">{(['required','free'] as const).map(p=><button key={p} aria-pressed={p===fleetPhase} onClick={()=>setFleetPhase(p)}>{p==='required'?'Ⅰ 必要作战':'Ⅱ 自由巡游'}</button>)}</div>
 <div className="or-telemetry-planets">{gameRows.map(({g,x})=><article className="or-telemetry-planet" key={g.game_key} data-tier={g.play_tier}><button className="or-telemetry-planet-name" onClick={()=>jump(fleetPhase,x.daily.total?'daily':x.weekly.total?'weekly':'limited',g.play_tier,g.game_key)}><svg viewBox="0 0 76 60" aria-hidden="true"><circle cx="38" cy="30" r="22" fill="currentColor" fillOpacity=".09" stroke="currentColor" strokeOpacity=".75" strokeWidth=".8"/><circle cx="38" cy="30" r="27" fill="none" stroke="currentColor" strokeOpacity=".25" strokeDasharray="1 4"/><ellipse cx="38" cy="30" rx="35" ry="10" transform="rotate(-28 38 30)" fill="none" stroke="currentColor" strokeWidth="1"/><circle cx="63" cy="14" r="2" fill="currentColor"/><text x="38" y="34" textAnchor="middle" fontSize="10" fontWeight="700" fill="currentColor">{sigils[g.game_key]||g.game_key.slice(0,3).toUpperCase()}</text></svg><strong>{shortNames[g.game_key]||g.game_name}</strong></button><div className="or-telemetry-planet-meters">{(['daily','weekly'] as const).map(k=><div key={k}><small>{k==='daily'?'日常':'周常'}</small>{meter(g.game_name+' '+(optional?'自由':'必要')+(k==='daily'?'日常':'周常'),x[k],()=>jump(fleetPhase,k,g.play_tier,g.game_key))}</div>)}</div>{(optional||x.limited.ready>0||x.limited.waiting>0)&&<button className="or-telemetry-planet-limited" aria-label={g.game_name+' '+(optional?'自由':'必要')+'限时'} onClick={()=>jump(fleetPhase,'limited',g.play_tier,g.game_key)}><b>{x.limited.ready} 可做</b><small>{x.limited.waiting} 未就绪</small></button>}</article>)}</div>
 {!gameRows.length&&<p className="or-muted">此阶段暂无游戏任务。</p>}
 </div></dialog>
 </section>
}
