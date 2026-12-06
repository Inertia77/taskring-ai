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
const meter=(label:string,x:{done:number;total:number},onClick:()=>void)=><button className="or-command-meter or-phase-meter" aria-label={label} onClick={onClick} data-clear={x.total>0&&x.done===x.total||undefined}><b>{progress(x)}</b><i><em style={{width:(x.total?x.done/x.total*100:0)+'%'}}/></i></button>
export function Dashboard({data,now,onToday,onPhaseGame,onGame}:Props){
 const personal=data.actions.filter(a=>a.domain!=='游戏'),game=data.actions.filter(a=>a.domain==='游戏')
 const required=phaseProgress(data.actions,false,now),free=phaseProgress(data.actions,true,now)
 const freePersonal=phaseProgress(personal,true,now),freeGame=phaseProgress(game,true,now)
 const group=(t:number)=>game.filter(a=>a.tier===t)
 const gameRows=(optional:boolean)=>data.games.filter(g=>g.play_tier<=4).map(g=>({g,x:phaseProgress(game.filter(a=>a.game===g.game_key),optional,now)})).filter(({x})=>x.daily.total||x.weekly.total||optional&&(x.limited.ready||x.limited.waiting))
 const detail=(optional:boolean)=><details className="or-phase-detail"><summary>{optional?'按游戏查看自由任务':'按游戏查看必要进度'} <span>展开明细</span></summary><div className="or-phase-game-detail"><div className="or-phase-detail-row or-phase-detail-head"><span>游戏</span><span>日常</span><span>周常</span>{optional&&<span>限时</span>}</div>{gameRows(optional).map(({g,x})=><div className="or-phase-detail-row" data-tier={g.play_tier} key={g.game_key}><span className="or-phase-game-name">{shortNames[g.game_key]||g.game_name}</span>{meter(g.game_name+' '+(optional?'自由':'必要')+'日常',x.daily,()=>onPhaseGame(optional?'free':'required','daily',g.play_tier,g.game_key))}{meter(g.game_name+' '+(optional?'自由':'必要')+'周常',x.weekly,()=>onPhaseGame(optional?'free':'required','weekly',g.play_tier,g.game_key))}{optional&&<button aria-label={g.game_name+' 自由限时'} onClick={()=>onPhaseGame('free','limited',g.play_tier,g.game_key)}>{x.limited.ready} 可做</button>}</div>)}</div></details>
 return <section className="or-command-dashboard or-phase-dashboard">
 <section className="or-panel or-phase-panel" data-phase="required" aria-label="第一阶段 必要任务">
 <div className="or-phase-heading"><span className="or-phase-index">Ⅰ</span><div><small>REQUIRED OPERATIONS</small><h2>必要作战</h2></div><span className="or-phase-status">日常 / 周常独立</span></div>
 <div className="or-phase-table-label"><button className="or-phase-header-link" aria-label="查看今日行动" onClick={()=>onToday('全部','daily')}>个人行动 ›</button><span>日常</span><span>周常</span></div>
 <div className="or-personal-dashboard" aria-label="个人日常周常统计">{domains.map(domain=>{const x=phaseProgress(personal.filter(a=>a.domain===domain),false,now);return <div className="or-personal-dashboard-row" key={domain} data-domain={domain}><button className="or-personal-domain-label" onClick={()=>onToday(domain,'daily')}>{domain}</button>{meter(domain+' 日常',x.daily,()=>onToday(domain,'daily'))}{meter(domain+' 周常',x.weekly,()=>onToday(domain,'weekly'))}</div>})}</div>
 <div className="or-command-game-table" aria-label="游戏分级统计"><div className="or-command-table-head"><span>游戏作战</span><span>日常</span><span>周常</span></div>
 {[1,2,3].map(t=>{const x=phaseProgress(group(t),false,now);if(t===3&&!x.daily.total&&!x.weekly.total)return null;return <div className="or-command-tier" data-tier={t} key={t}><button className="or-command-tier-title" onClick={()=>t===3?onPhaseGame('required','daily'):onGame(t,'daily')} title={tierFullLabel(t)+' · '+tierDescriptions[t]} aria-label={tierLabels[t]+' 全部游戏'}><strong>{t===3?'γ 专项维持':tierLabels[t]}</strong><small>{t===3?'仅指定任务':data.games.filter(g=>g.play_tier===t).length+' 款'}</small></button>{meter(tierLabels[t]+(t===1?' 核心日常':t===2?' 次要日常':' 必要日常'),x.daily,()=>t===3?onPhaseGame('required','daily'):onGame(t,'daily'))}{meter(tierLabels[t]+' 周常',x.weekly,()=>t===3?onPhaseGame('required','weekly'):onGame(t,'weekly'))}</div>})}</div>
 {detail(false)}
 <div className="or-phase-summary-link"><span>本周必要任务</span><b>{progress(required.weekly)}</b><small>独立累计</small></div>
 <button className="or-phase-summary-link" onClick={()=>onPhaseGame('required','limited')}><span>指定必要限时</span><b>{required.limited.ready} 可做</b><small>{required.limited.waiting} 未就绪 ›</small></button>
 </section>
 <section className="or-panel or-phase-panel" data-phase="free" aria-label="第二阶段 自由任务">
 <div className="or-phase-heading"><span className="or-phase-index">Ⅱ</span><div><small>FREE EXPLORATION</small><h2>自由巡游</h2></div><span className="or-phase-status">无完成义务</span></div>
 <div className="or-phase-table-label"><span>可选范围</span><span>日常</span><span>周常</span></div>
 <div className="or-phase-optional-table">{[{label:'个人可选',x:freePersonal,go:(k:PersonalPeriod)=>onToday('全部',k,true)},{label:'游戏可选',x:freeGame,go:(k:PersonalPeriod)=>onPhaseGame('free',k)}].map(({label,x,go})=><div className="or-phase-optional-row" key={label}><span>{label}</span>{meter(label+' 日常',x.daily,()=>go('daily'))}{meter(label+' 周常',x.weekly,()=>go('weekly'))}</div>)}</div>
 <button className="or-phase-summary-link" onClick={()=>onPhaseGame('free','limited')}><span>自由限时</span><b>{free.limited.ready} 可做</b><small>{free.limited.waiting} 未就绪 ›</small></button>
 {detail(true)}
 <p className="or-command-footnote">自由进度仅供选择，不影响今日星环；未开放、待核验或过期的活动不计为可做。</p>
 </section>
 </section>
}
