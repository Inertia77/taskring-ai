import {useState,type ReactNode} from 'react'
import type {Action,OrbitData} from './orbitData'
import {eventBands,eventBand,eventSummary,isEvent,sortEvents} from './eventDeckModel'
import {tierColors,tierLabels} from './gameConfigModel'
import {MasonryGrid} from './MasonryGrid'
import {GroupWindow} from './GroupWindow'
type Props={data:OrbitData;confirmed:OrbitData;now:number;game:string;search:string;showDone:boolean;onGame:(v:string)=>void;onSearch:(v:string)=>void;onShowDone:(v:boolean)=>void;matches:(a:Action)=>boolean;visible:(a:Action[])=>Action[];rows:(a:Action[])=>ReactNode}
export function EventDeck(p:Props){
 const [mode,setMode]=useState<'deadline'|'game'>('deadline')
 const [tier,setTier]=useState(0)
 const [searchOpen,setSearchOpen]=useState(false)
 const scope=(a:Action)=>isEvent(a)&&(!tier||a.tier===tier)&&(!p.game||a.game===p.game)
 const confirmed=p.confirmed.actions.filter(scope),stats=eventSummary(confirmed,p.now)
 const current=p.data.actions.filter(a=>scope(a)&&p.matches(a))
 const shown=sortEvents(p.visible(current),p.now)
 const games=p.data.games.filter(g=>g.play_tier<=4&&p.data.actions.some(a=>isEvent(a)&&a.game===g.game_key))
 const buckets=eventBands.map(b=>({...b,items:shown.filter(a=>eventBand(a,p.now)===b.key)}))
 const groups=mode==='deadline'?buckets.filter(b=>b.items.length).map(b=>({key:b.key,label:b.label,sub:b.en,items:b.items,band:b.key,tone:undefined})):games.map(g=>({key:g.game_key,label:g.game_name,sub:tierLabels[g.play_tier],items:shown.filter(a=>a.game===g.game_key),band:undefined,tone:tierColors[g.play_tier]})).filter(g=>g.items.length)
 return <div className="or-event-deck" aria-label="限时周期控制台">
 <section className="or-event-console">
 <div className="or-event-kicker"><span>EVENT HORIZON / 期限态势</span><small>自主选择</small></div>
 <div className="or-event-summary">{[{label:'当前可做',n:stats.ready},{label:'未就绪',n:stats.blocked},{label:'全部待处理',n:stats.total},{label:'七日临期',n:stats.urgent}].map((x,i)=><div key={x.label} data-hot={i===3&&x.n>0||undefined}><small>{x.label}</small><b>{x.n}</b></div>)}</div>
 <details className="or-event-band-details"><summary>期限分布 <span>展开 ›</span></summary><div className="or-event-band-strip">{eventBands.slice(0,4).map(b=><div key={b.key} data-band={b.key}><small>{b.label}</small><b>{confirmed.filter(a=>eventBand(a,p.now)===b.key).length}</b></div>)}</div></details>
 <div className="or-event-controls"><div className="or-event-mode" role="group" aria-label="活动展示方式"><button aria-pressed={mode==='deadline'} onClick={()=>setMode('deadline')}>按期限</button><button aria-pressed={mode==='game'} onClick={()=>setMode('game')}>按游戏</button></div><select aria-label="活动游戏分级" value={tier} onChange={e=>{setTier(Number(e.target.value));p.onGame('')}}><option value={0}>全部分级</option>{[1,2,3,4].map(t=><option key={t} value={t}>{tierLabels[t]}</option>)}</select><select aria-label="活动游戏" value={p.game} onChange={e=>p.onGame(e.target.value)}><option value="">全部游戏</option>{games.filter(g=>!tier||g.play_tier===tier).map(g=><option key={g.game_key} value={g.game_key}>{g.game_name}</option>)}</select><button className="or-event-search-toggle" aria-label="搜索活动" title="搜索活动" aria-expanded={searchOpen||!!p.search} onClick={()=>{if(searchOpen||p.search){setSearchOpen(false);p.onSearch('')}else setSearchOpen(true)}}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg></button></div>
 {(searchOpen||p.search)&&<div className="or-event-search"><input aria-label="搜索当前活动" placeholder="搜索活动、游戏、奖励…" value={p.search} onChange={e=>p.onSearch(e.target.value)}/>{p.search&&<button onClick={()=>p.onSearch('')}>清除筛选</button>}</div>}
 </section>
 <div className="or-ops-toolbar"><label><input type="checkbox" checked={p.showDone} onChange={e=>p.onShowDone(e.target.checked)}/> 已处理 {current.filter(a=>a.done).length} 完成 · {current.filter(a=>a.skipped).length} 不做</label><small>期限排序 · 无完成义务</small></div>
 {groups.length===0&&<p className="or-panel or-muted">当前范围暂无待处理活动。</p>}
 <MasonryGrid className="or-event-groups">{groups.map(g=><section key={g.key} className="or-panel or-event-group or-ops-card" data-band={g.band} style={g.tone?{borderLeftColor:g.tone}:undefined}><GroupWindow title={g.label} items={g.items} previewLimit={3} forceExpanded={!!p.search.trim()} header={<div className="or-event-group-heading"><div><small>{g.sub}</small><h3>{g.label}</h3></div><b>{g.items.length}</b>{g.items.some(a=>['critical','soon','week'].includes(eventBand(a,p.now)))&&<span className="or-deadline-card-count">临期</span>}</div>} renderItems={items=>mode==='deadline'?<div className="or-lane" data-state={g.band==='processed'?'processed':g.band==='blocked'?'blocked':'ready'}>{p.rows(items)}</div>:eventBands.map(b=>{const entries=items.filter(a=>eventBand(a,p.now)===b.key);return entries.length?<div className="or-lane" key={b.key} data-state={b.key==='processed'?'processed':b.key==='blocked'?'blocked':'ready'}><h4>{b.label} <small>{entries.length}</small></h4>{p.rows(entries)}</div>:null})}/></section>)}</MasonryGrid>
 </div>
}
