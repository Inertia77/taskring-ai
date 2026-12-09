import {useState,type ReactNode} from 'react'
import {tierLabels,tierDescriptions,tierSymbols,tierGreekNames,tierFullLabel,type GamePhase} from './gameConfigModel'
import {DailyBundleCard} from './DailyBundleCard'
import {isSettled} from './limitedOutcome'
import {dailyBundles,bundleComplete,matchingDailyRows} from './dailyBundleModel'
import {MasonryGrid} from './MasonryGrid'
import {EventDeck} from './EventDeck'
import {GroupWindow} from './GroupWindow'
import {gameProgress,limitedGroup,executionStats,processedStats} from './orbitStats'
import type {Action,OrbitData} from './orbitData'
import type {DeckPeriod} from './deckPrefs'
type Props={phase?:GamePhase;onPhase?:(phase:GamePhase)=>void;now?:number;data:OrbitData;confirmed:OrbitData;tier:number;game:string;period:DeckPeriod;search:string;showDone:boolean;onTier:(v:number)=>void;onGame:(v:string)=>void;onPeriod:(v:DeckPeriod)=>void;onSearch:(v:string)=>void;onShowDone:(v:boolean)=>void;onConfig:()=>void;matches:(a:Action)=>boolean;visible:(rows:Action[])=>Action[];canAct:(a:Action)=>boolean;apply:(a:Action[],v:boolean)=>void;rows:(a:Action[])=>ReactNode}
const tierNames=tierLabels
const periods:Record<DeckPeriod,string>={daily:'日常',weekly:'周常',limited:'限时'}
const shortNames:Record<string,string>={hsr:'崩铁',endfield:'终末地',azur_promilia:'蓝色星原'}
const compactGameCount=4
export function GameOpsPanel(p:Props){
 const [more,setMore]=useState(false)
 const [expandedTier,setExpandedTier]=useState<number|null>(null)
 const [localPhase,setLocalPhase]=useState<GamePhase>('tier')
 const phase=p.phase??localPhase,setPhase=p.onPhase??setLocalPhase
 const phaseRows=(a:Action)=>a.domain==='游戏'&&(phase==='tier'?a.tier===p.tier:a.period!=='limited'&&(!p.tier||a.tier===p.tier)&&(phase==='required'?!a.optional:a.optional))
 const phaseGames=new Set(p.data.actions.filter(phaseRows).map(a=>a.game))
 const games=p.data.games.filter(g=>phase==='tier'?g.play_tier===p.tier:phaseGames.has(g.game_key))
 const selectedGame=games.find(g=>g.game_key===p.game)
 const selected=selectedGame?.game_key||''
 const expanded=expandedTier===p.tier
 const hasOverflow=games.length>compactGameCount
 // Keep a fixed first-row slot for the toggle and retain any selected hidden game.
 const visibleGameCount=hasOverflow?compactGameCount-1:compactGameCount
 const firstGames=games.slice(0,visibleGameCount)
 // A remembered selection outside the first row should never be hidden.
 const compactGames=selectedGame&&!firstGames.includes(selectedGame)
  ? [...firstGames.slice(0,visibleGameCount-1),selectedGame]
  : firstGames
 const scope=p.data.actions.filter(a=>phaseRows(a)&&(!selected||a.game===selected))
 const confirmedScope=p.confirmed.actions.filter(a=>phaseRows(a)&&(!selected||a.game===selected))
 const [initialNow]=useState(()=>Date.now())
 const now=p.now??initialNow
 const stats=gameProgress(confirmedScope,now)
 const phaseMetric=(period:'daily'|'weekly')=>{const rows=confirmedScope.filter(a=>a.period===period);return phase==='free'?processedStats(rows):executionStats(rows)}
 const periodScope=scope.filter(a=>a.period===p.period)
 const current=p.period==='daily'?matchingDailyRows(periodScope,p.matches):periodScope.filter(p.matches)
 const batch=dailyBundles(current.filter(a=>!a.optional)).filter(g=>!bundleComplete(g)&&g.items.every(p.canAct)).flatMap(g=>g.items.filter(a=>!a.done))
 const batchCount=dailyBundles(batch).length
 const shown=p.period==='daily'?dailyBundles(current).filter(g=>p.showDone||!bundleComplete(g)||p.visible(g.items).length>0).flatMap(g=>g.items):p.visible(current)
 const completedCount=executionStats(current).done,skippedCount=current.filter(a=>a.skipped).length
 const showProcessed=p.period==='limited'||phase==='free'&&p.period==='weekly'
 const name=selectedGame?.game_name||(phase==='required'?'必要作战':phase==='free'?'自由巡游':tierNames[p.tier])+' · 全部游戏'
 const hasSearch=!!p.search.trim()
 const necessary=dailyBundles(p.confirmed.actions.filter(a=>a.domain==='游戏'&&!a.optional)).filter(g=>!bundleComplete(g)).length
 const switchPhase=(v:'required'|'free'|'limited')=>{setPhase(v);p.onTier(0);p.onGame('');p.onSearch('');setExpandedTier(null);p.onPeriod(v==='limited'?'limited':p.period==='weekly'?'weekly':'daily')}
 const pickGame=(key:string)=>{p.onGame(key);setExpandedTier(null)}
 const bulk=(items:Action[],title:string)=>{if(!items.length)return;const gamesInBatch=[...new Set(items.map(a=>p.data.games.find(g=>g.game_key===a.game)?.game_name||a.game))];if(gamesInBatch.length<=1||window.confirm('确认完成 '+title+' 的 '+dailyBundles(items).length+' 项必做日常？\n'+gamesInBatch.join('、')+'\n仅处理当前游戏、筛选范围内的未完成必做任务（包括手动收起的任务）。'))p.apply(items,true)}
 const metric=(label:string,x:{done:number;total:number})=><div><small>{label}</small><b>{x.done}/{x.total}</b><i><em style={{width:(x.total?x.done/x.total*100:0)+'%'}}/></i></div>
 const optionalGroup=(list:Action[])=> <details className="or-optional-group" open={hasSearch||undefined}><summary>可选任务 <span>{list.filter(a=>!isSettled(a)).length} 待办 / {list.length} 项</span></summary>{p.rows(list)}</details>
 const groups=(list:Action[])=>{
  if(p.period!=='limited')return p.rows(list)
  return ([['ready','可执行'],['blocked','未就绪'],['processed','已处理']] as const).map(([state,title])=>{
   const rr=list.filter(a=>limitedGroup(a,now)===state)
   return rr.length?<div className="or-lane" key={state} data-state={state}><h4>{title} <small>{rr.length}</small></h4>{p.rows(rr)}</div>:null
  })
 }
 const gameButton=(g:OrbitData['games'][number])=>{const rows=p.confirmed.actions.filter(a=>a.game===g.game_key&&phaseRows(a)),r=gameProgress(rows,now),regular=rows.filter(a=>a.period===p.period);return <button key={g.game_key} aria-label={'选择 '+g.game_name} data-deadline-alert={p.period==='limited'&&r.dueSoon.length>0||undefined} title={g.game_name+(p.period==='limited'&&r.dueSoon.length?' · '+r.dueSoon.length+' 项7日临期':'')} aria-pressed={selected===g.game_key} onClick={()=>pickGame(g.game_key)}><strong>{shortNames[g.game_key]||g.game_name}</strong><small>{p.period==='limited'?r.limited+' 可做':phase==='free'?processedStats(regular).done+'/'+processedStats(regular).total:p.period==='daily'?r.daily.done+'/'+r.daily.total:r.weekly.done+'/'+r.weekly.total}</small></button>}
 const phaseBar=<div className="or-phase-bar or-three-phase" role="group" aria-label="作战阶段"><button data-mode="required" aria-pressed={phase==='required'||phase==='tier'} onClick={()=>switchPhase('required')}><strong>Ⅰ 必要作战</strong><small>{necessary?necessary+' 项日常待办':'必要日常完成'}</small></button><button data-mode="free" aria-pressed={phase==='free'} onClick={()=>switchPhase('free')}><strong>Ⅱ 自由巡游</strong><small>自主常规</small></button><button data-mode="limited" aria-pressed={phase==='limited'} onClick={()=>switchPhase('limited')}><strong>Ⅲ 限时周期</strong><small>按期限选择</small></button></div>
 if(phase==='limited')return <section className="or-games or-event-page">{phaseBar}<EventDeck {...p} now={now}/></section>
 return <section className="or-games or-ops-v2" data-phase={phase} data-single={!!selected}>{phaseBar}
  <div className="or-ops-controls or-five-constellation">
   <div className="or-ops-tier" role="group" aria-label="游戏分级">{[1,2,3,4].map(t=><button key={t} data-tier={t} title={tierFullLabel(t)+' · '+tierDescriptions[t]} aria-label={tierNames[t]} aria-pressed={p.tier===t} onClick={()=>{if(t!==p.tier)setExpandedTier(null);p.onTier(phase!=='tier'&&t===p.tier?0:t)}}><span className="or-five-sigil" aria-hidden="true">{tierSymbols[t]}</span><span className="or-five-tier-copy"><strong>{tierNames[t].slice(2)}</strong><small lang="el" aria-hidden="true">{tierGreekNames[t]}</small></span></button>)}</div>
   <div className="or-ops-game-row">
   <div className="or-ops-picker" role="group" aria-label="选择游戏">
    <button aria-pressed={!selected} onClick={()=>pickGame('')}>全部</button>
    {compactGames.map(gameButton)}
    {hasOverflow&&<button className="or-ops-expand" aria-label={expanded?'收起游戏':'更多游戏 · '+(games.length-compactGames.length)} aria-expanded={expanded} onClick={()=>setExpandedTier(expanded?null:p.tier)}><strong>{expanded?'收起':'更多'}</strong><small aria-hidden="true">{expanded?'⌃':'+'+(games.length-compactGames.length)+' ⌄'}</small></button>}
    {expanded&&games.filter(g=>!compactGames.includes(g)).map(gameButton)}
   </div>
   </div>
   <div className="or-ops-period" role="group" aria-label="任务类型">{(['daily','weekly','limited'] as const).filter(x=>phase==='tier'||x!=='limited').map(x=><button key={x} data-deadline-alert={x==='limited'&&stats.dueSoon.length>0||undefined} aria-pressed={p.period===x} onClick={()=>{p.onPeriod(x)}}>{periods[x]}{x==='limited'&&stats.limited>0?' '+stats.limited:''}</button>)}<button aria-label="搜索与筛选" aria-expanded={more} data-filter-active={hasSearch||undefined} onClick={()=>setMore(v=>!v)}>⌕ 筛选{hasSearch?' ·':''}</button></div>
   {more&&<div className="or-ops-more"><div className="or-search"><input aria-label="搜索当前任务" placeholder="搜索当前范围…" value={p.search} onChange={e=>p.onSearch(e.target.value)}/>{hasSearch&&<button onClick={()=>p.onSearch('')}>清除</button>}</div><button onClick={p.onConfig}>游戏配置</button></div>}
   {!more&&hasSearch&&<div className="or-ops-filter-summary"><span>正在筛选：{p.search.trim()}</span><button onClick={()=>p.onSearch('')}>清除筛选</button></div>}
   <div className="or-ops-metrics" aria-label="已确认完成度">{metric(phase==='free'?'日常自由':'日常必做',phase==='free'?phaseMetric('daily'):stats.daily)}{metric(phase==='free'?'周常自由':'周常必做',phase==='free'?phaseMetric('weekly'):stats.weekly)}{phase==='tier'&&<div><small>限时待办</small><b>{stats.limited+stats.blockedLimited}</b><span className="or-ops-count-caption" title={'未就绪 '+stats.blockedLimited+' 项'}>{stats.limited} 可做 · {stats.blockedLimited} 未就绪</span></div>}</div>
  </div>
  <div className="or-ops-toolbar"><label><input type="checkbox" checked={p.showDone} onChange={e=>p.onShowDone(e.target.checked)}/> {showProcessed?'已处理':'已完成'} {completedCount}{showProcessed?' 完成 · '+skippedCount+' 不做':''}</label>{phase!=='free'&&p.period==='daily'&&<button className="or-bulk" title="按游戏日常组统计，完成当前范围全部必要日常" disabled={!batch.length} onClick={()=>bulk(batch,name||'当前范围')}>完成剩余 {batchCount} 项必做</button>}{p.period==='limited'&&<small><span className="or-deadline-summary" data-deadline-alert={stats.dueSoon.length>0||undefined}>{stats.dueSoon.length} 项7日临期</span> · {stats.blockedLimited} 项未就绪</small>}</div>
  {!games.length&&<p className="or-panel or-muted">此等级暂无游戏。</p>}
  {!!games.length&&!shown.length&&<p className="or-panel or-muted">{hasSearch?'当前范围没有匹配任务。':current.length?'当前范围待处理任务已清空。可展开已处理记录。':'当前范围暂无任务。'}</p>}
  <MasonryGrid className="or-game-groups" single={!!selected}>{games.filter(g=>!selected||g.game_key===selected).map(g=>{
   const rr=shown.filter(a=>a.game===g.game_key),done=confirmedScope.filter(a=>a.game===g.game_key&&a.period===p.period),r=gameProgress(done,now)
   if(p.period==='daily')return rr.length?<section className="or-panel or-fleet-card or-ops-card or-daily-game-card" data-game={g.game_key} data-tier={g.play_tier} key={g.game_key+':daily'}><div className="or-ops-card-head"><span className="or-mini-orbit" aria-hidden="true"><span>{g.game_key.slice(0,3).toUpperCase()}</span></span><span><h3>{g.game_name}</h3><small>{dailyBundles(done).filter(bundleComplete).length}/{dailyBundles(done).length} 组完成 · {done.filter(a=>a.done).length}/{done.length} 明细</small></span></div>{dailyBundles(rr).map(group=><DailyBundleCard key={group.key} group={group} name={g.game_name} canAct={p.canAct} apply={p.apply} forceExpanded={hasSearch}/>)}</section>:null
   const optional=p.period==='limited'||phase==='free'?[]:rr.filter(a=>a.optional)
   const primary=rr.filter(a=>p.period==='limited'||phase==='free'||!a.optional).sort((a,b)=>{
    if(p.period==='limited'){const rank=(x:Action)=>['ready','blocked','processed'].indexOf(limitedGroup(x,now));return rank(a)-rank(b)||(a.deadlineMs??Infinity)-(b.deadlineMs??Infinity)}
    return Number(isSettled(a))-Number(isSettled(b))
   })
   return rr.length?<section className="or-panel or-fleet-card or-ops-card or-compact-group" data-game={g.game_key} data-tier={g.play_tier} data-has-deadline={p.period==='limited'&&r.dueSoon.length>0||undefined} key={g.game_key+':'+p.period}>
    <GroupWindow title={g.game_name} items={primary} secondaryCount={optional.length} previewLimit={p.period==='limited'?3:null} forceExpanded={hasSearch}
     header={<div className="or-ops-card-head"><span className="or-mini-orbit" aria-hidden="true"><span>{g.game_key.slice(0,3).toUpperCase()}</span></span><span><h3>{g.game_name}</h3><small>{p.period==='limited'?r.limited+' 可执行 · '+r.blockedLimited+' 未就绪':(phase==='free'?processedStats(done).done+'/'+done.length+' 已处理'+(done.some(a=>a.skipped)?' · '+done.filter(a=>a.skipped).length+' 不做':''):(r.weekly.done+'/'+r.weekly.total)+' 必做')} · {rr.length} 项显示范围</small>{p.period==='limited'&&r.dueSoon.length>0&&<span className="or-deadline-card-count">{r.dueSoon.length} 项7日临期</span>}</span></div>}
     renderItems={groups} secondary={optional.length>0?optionalGroup(optional):undefined}/>
   </section>:null
  })}</MasonryGrid>
 </section>
}
