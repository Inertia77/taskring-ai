import {useState,type ReactNode} from 'react'
import {tierLabels,tierDescriptions,tierSymbols,tierGreekNames,tierFullLabel} from './gameConfigModel'
import {GroupWindow} from './GroupWindow'
import {limitedState} from './limitedOutcome'
import {gameProgress} from './orbitStats'
import {WeeklyLaneFilter} from './WeeklyLaneFilter'
import {weeklyLane,laneMatches,type LaneFilter} from './personalOpsModel'
import type {Action,OrbitData} from './orbitData'
import type {DeckPeriod} from './deckPrefs'
type Props={now?:number;data:OrbitData;confirmed:OrbitData;tier:number;game:string;period:DeckPeriod;search:string;showDone:boolean;onTier:(v:number)=>void;onGame:(v:string)=>void;onPeriod:(v:DeckPeriod)=>void;onSearch:(v:string)=>void;onShowDone:(v:boolean)=>void;onConfig:()=>void;matches:(a:Action)=>boolean;visible:(rows:Action[])=>Action[];canAct:(a:Action)=>boolean;apply:(a:Action[],v:boolean)=>void;rows:(a:Action[])=>ReactNode}
const tierNames=tierLabels
const periods:Record<DeckPeriod,string>={daily:'日常',weekly:'周常',limited:'限时'}
const shortNames:Record<string,string>={hsr:'崩铁',endfield:'终末地',azur_promilia:'蓝色星原'}
const compactGameCount=4
const lanes={daily:[['must','常规'],['optional','可选']],weekly:[['sprint','速攻'],['steady','中速'],['wait','等待'],['optional','可选']]} as const
function bulkCandidates(actions:Action[],canAct:(a:Action)=>boolean){return actions.filter(a=>a.period==='daily'&&!a.optional&&!a.done&&canAct(a))}
export function GameOpsPanel(p:Props){
 const [more,setMore]=useState(false)
 const [laneFilter,setLaneFilter]=useState<LaneFilter>('all')
 const activeLane=p.period==='weekly'?laneFilter:'all'
 const [expandedTier,setExpandedTier]=useState<number|null>(null)
 const games=p.data.games.filter(g=>g.play_tier===p.tier)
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
 const scope=p.data.actions.filter(a=>a.domain==='游戏'&&a.tier===p.tier&&(!selected||a.game===selected))
 const confirmedScope=p.confirmed.actions.filter(a=>a.domain==='游戏'&&a.tier===p.tier&&(!selected||a.game===selected))
 const stats=gameProgress(confirmedScope,p.now)
 const current=scope.filter(a=>a.period===p.period&&p.matches(a)&&(p.period!=='weekly'||laneMatches(a,activeLane)))
 const batch=bulkCandidates(current,p.canAct)
 const shown=p.visible(current)
 const completedCount=current.filter(a=>a.done).length,skippedCount=current.filter(a=>a.skipped).length
 const name=selectedGame?.game_name||tierNames[p.tier]+' · 全部游戏'
 const hasSearch=!!p.search.trim()
 const pickGame=(key:string)=>{p.onGame(key);setExpandedTier(null);setLaneFilter('all')}
 const bulk=(items:Action[],title:string)=>{if(!items.length)return;const gamesInBatch=[...new Set(items.map(a=>p.data.games.find(g=>g.game_key===a.game)?.game_name||a.game))];if(gamesInBatch.length<=1||window.confirm('确认完成 '+title+' 的 '+items.length+' 项常规日常？\n'+gamesInBatch.join('、')+'\n仅处理当前游戏、筛选范围内的未完成常规任务（包括收起的常规任务）。'))p.apply(items,true)}
 const metric=(label:string,x:{done:number;total:number})=><div><small>{label}</small><b>{x.done}/{x.total}</b><i><em style={{width:(x.total?x.done/x.total*100:0)+'%'}}/></i></div>
 const groups=(list:Action[])=>{
  if(p.period==='limited'){
   const order=[['ready','可执行'],['upcoming','未开放'],['verify','待核验'],['expired','已过期'],['done','已完成'],['skipped','不做']] as const
   return order.map(([state,title])=>{const rr=list.filter(a=>limitedState(a)===state).sort((a,b)=>(a.deadlineMs??Infinity)-(b.deadlineMs??Infinity));return rr.length?<div className="or-lane" key={state} data-state={state}><h4>{title} <small>{rr.length}</small></h4>{p.rows(rr)}</div>:null})
  }
  return lanes[p.period].map(([lane,title])=>{const rr=list.filter(a=>(p.period==='weekly'?weeklyLane(a):a.optional?'optional':'must')===lane);if(!rr.length)return null
   if(lane==='optional')return <details key={lane} className="or-optional-group" open={hasSearch||activeLane==='optional'||undefined}><summary>可选任务 <span>{rr.filter(a=>!a.done).length} 待办 / {rr.length} 项</span></summary>{p.rows(rr)}</details>
   return <div className="or-lane" key={lane} data-state={lane}><h4>{title} <small>{rr.length}</small></h4>{p.rows(rr)}</div>
  })
 }
 const gameButton=(g:OrbitData['games'][number])=>{const r=gameProgress(p.confirmed.actions.filter(a=>a.game===g.game_key),p.now);return <button key={g.game_key} aria-label={'选择 '+g.game_name} data-deadline-alert={p.period==='limited'&&r.dueSoon.length>0||undefined} title={g.game_name+(p.period==='limited'&&r.dueSoon.length?' · '+r.dueSoon.length+' 项7日临期':'')} aria-pressed={selected===g.game_key} onClick={()=>pickGame(g.game_key)}><strong>{shortNames[g.game_key]||g.game_name}</strong><small>{p.period==='limited'?r.limited+' 可做':p.period==='daily'?r.daily.done+'/'+r.daily.total:r.weekly.done+'/'+r.weekly.total}</small></button>}
 return <section className="or-games or-ops-v2" data-single={!!selected}>
  <div className="or-ops-controls or-five-constellation">
   <div className="or-ops-tier" role="group" aria-label="游戏分级">{[1,2,3,4].map(t=><button key={t} data-tier={t} title={tierFullLabel(t)+' · '+tierDescriptions[t]} aria-label={tierNames[t]} aria-pressed={p.tier===t} onClick={()=>{if(t!==p.tier)setExpandedTier(null);setLaneFilter('all');p.onTier(t)}}><span className="or-five-sigil" aria-hidden="true">{tierSymbols[t]}</span><span className="or-five-tier-copy"><strong>{tierNames[t].slice(2)}</strong><small lang="el" aria-hidden="true">{tierGreekNames[t]}</small></span></button>)}</div>
   <div className="or-ops-game-row">
   <div className="or-ops-picker" role="group" aria-label="选择游戏">
    <button aria-pressed={!selected} onClick={()=>pickGame('')}>全部</button>
    {compactGames.map(gameButton)}
    {hasOverflow&&<button className="or-ops-expand" aria-label={expanded?'收起游戏':'更多游戏 · '+(games.length-compactGames.length)} aria-expanded={expanded} onClick={()=>setExpandedTier(expanded?null:p.tier)}><strong>{expanded?'收起':'更多'}</strong><small aria-hidden="true">{expanded?'⌃':'+'+(games.length-compactGames.length)+' ⌄'}</small></button>}
    {expanded&&games.filter(g=>!compactGames.includes(g)).map(gameButton)}
   </div>
   </div>
   <div className="or-ops-period" role="group" aria-label="任务类型">{(['daily','weekly','limited'] as const).map(x=><button key={x} data-deadline-alert={x==='limited'&&stats.dueSoon.length>0||undefined} aria-pressed={p.period===x} onClick={()=>{setLaneFilter('all');p.onPeriod(x)}}>{periods[x]}{x==='limited'&&stats.limited>0?' '+stats.limited:''}</button>)}<button aria-label="搜索与筛选" aria-expanded={more} data-filter-active={hasSearch||undefined} onClick={()=>setMore(v=>!v)}>⌕ 筛选{hasSearch?' ·':''}</button></div>
   {more&&<div className="or-ops-more"><div className="or-search"><input aria-label="搜索当前任务" placeholder="搜索当前范围…" value={p.search} onChange={e=>p.onSearch(e.target.value)}/>{hasSearch&&<button onClick={()=>p.onSearch('')}>清除</button>}</div><button onClick={p.onConfig}>游戏配置</button></div>}
   {!more&&hasSearch&&<div className="or-ops-filter-summary"><span>正在筛选：{p.search.trim()}</span><button onClick={()=>p.onSearch('')}>清除筛选</button></div>}
   {p.period==='weekly'&&<WeeklyLaneFilter actions={confirmedScope.filter(p.matches)} value={activeLane} onChange={setLaneFilter}/>}
   <div className="or-ops-metrics" aria-label="已确认完成度">{metric('日常',stats.daily)}{metric('周常',stats.weekly)}{metric('全部',stats.all)}<div><small>可做限时</small><b>{stats.limited}</b><span className="or-ops-count-caption" title={'未就绪 '+stats.blockedLimited+' 项'}>{stats.blockedLimited} 未就绪</span></div></div>
  </div>
  <div className="or-ops-toolbar"><label><input type="checkbox" checked={p.showDone} onChange={e=>p.onShowDone(e.target.checked)}/> {p.period==='limited'?'已处理':'已完成'} {completedCount}{p.period==='limited'?' 完成 · '+skippedCount+' 不做':''}</label>{p.period==='daily'&&<button className="or-bulk" disabled={!batch.length} onClick={()=>bulk(batch,name||'当前范围')}>完成剩余 {batch.length} 项常规</button>}{p.period==='limited'&&<small><span className="or-deadline-summary" data-deadline-alert={stats.dueSoon.length>0||undefined}>{stats.dueSoon.length} 项7日临期</span> · {stats.blockedLimited} 项未就绪</small>}</div>
  {!games.length&&<p className="or-panel or-muted">此等级暂无游戏。</p>}
  {!!games.length&&!shown.length&&<p className="or-panel or-muted">{hasSearch?'当前范围没有匹配任务。':current.length?'当前范围待处理任务已清空。可展开已处理记录。':'当前范围暂无任务。'}</p>}
  {games.filter(g=>!selected||g.game_key===selected).map(g=>{
   const rr=shown.filter(a=>a.game===g.game_key),all=current.filter(a=>a.game===g.game_key),done=confirmedScope.filter(a=>a.game===g.game_key&&a.period===p.period),r=gameProgress(done,p.now),gb=bulkCandidates(all,p.canAct)
   const optional=p.period==='limited'?[]:rr.filter(a=>a.optional)
   const primary=rr.filter(a=>p.period==='limited'||!a.optional).sort((a,b)=>{
    if(p.period==='limited'){const rank=(x:Action)=>['ready','upcoming','verify','expired','done','skipped'].indexOf(limitedState(x));return rank(a)-rank(b)||(a.deadlineMs??Infinity)-(b.deadlineMs??Infinity)}
    const lane=(x:Action)=>['must','sprint','steady','wait','optional'].indexOf(p.period==='weekly'?weeklyLane(x):x.lane||'must')
    return Number(a.done)-Number(b.done)||lane(a)-lane(b)
   })
   return rr.length?<section className="or-panel or-fleet-card or-ops-card or-compact-group" data-game={g.game_key} data-tier={p.tier} data-has-deadline={p.period==='limited'&&r.dueSoon.length>0||undefined} key={g.game_key+':'+p.period}>
    <GroupWindow title={g.game_name} items={primary} secondaryCount={optional.length} forceExpanded={hasSearch||activeLane!=='all'}
     header={<div className="or-ops-card-head"><span className="or-mini-orbit" aria-hidden="true"><span>{g.game_key.slice(0,3).toUpperCase()}</span></span><span><h3>{g.game_name}</h3><small>{p.period==='limited'?r.limited+' 可执行 · '+r.blockedLimited+' 未就绪':(p.period==='daily'?r.daily.done+'/'+r.daily.total:r.weekly.done+'/'+r.weekly.total)+' 常规'} · {rr.length} 项显示范围</small>{p.period==='limited'&&r.dueSoon.length>0&&<span className="or-deadline-card-count">{r.dueSoon.length} 项7日临期</span>}</span>{!selected&&p.period==='daily'&&gb.length>0&&<button onClick={()=>bulk(gb,g.game_name)}>完成 {gb.length}</button>}</div>}
     renderItems={groups} secondary={optional.length>0?groups(optional):undefined}/>
   </section>:null
  })}
 </section>
}
