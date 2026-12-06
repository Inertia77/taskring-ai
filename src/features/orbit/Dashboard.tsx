import type {Action,Domain,OrbitData} from './orbitData'
import {gameProgress} from './orbitStats'
import {tierLabels,tierDescriptions,tierGreekNames,tierClassicalNames,tierFullLabel} from './gameConfigModel'
import type {DeckPeriod} from './deckPrefs'
import {personalActions,personalProgress,type PersonalPeriod} from './personalOpsModel'
export const tiers=[1,2,3,4].map(id=>({id,label:tierLabels[id]}))
export function dashboardTiers(data:OrbitData,now?:number){
 return tiers.map(t=>{const games=data.games.filter(g=>g.play_tier===t.id),actions=data.actions.filter(a=>a.domain==='游戏'&&a.tier===t.id),stats=gameProgress(actions,now);return {...t,games:games.length,stats,optional:actions.filter(a=>a.period!=='limited'&&a.optional&&!a.done).length}})
}
const progress=(r:{done:number;total:number})=>r.total?r.done+'/'+r.total:'—'
export function Dashboard({data,today,now,onToday,onGame,onResources,onDomains}:{data:OrbitData;today:Action[];now?:number;onToday:(domain:Domain|'全部',period?:PersonalPeriod)=>void;onGame:(tier:number,period:DeckPeriod)=>void;onResources:()=>void;onDomains:()=>void}){
 const groups=dashboardTiers(data,now),games=groups.reduce((sum,t)=>sum+t.games,0)
 const weekly=personalActions(data.actions,'weekly')
 return <section className="or-command-dashboard">
 <section className="or-panel or-command-domains"><div className="or-command-heading"><h2>个人行动</h2><button onClick={()=>onToday('全部','daily')}>查看今日行动 ›</button></div>
 <div className="or-personal-dashboard" aria-label="个人日常周常统计"><div className="or-personal-dashboard-head"><span>领域</span><span>日常</span><span>周常</span></div>{(['事务','成长','生活'] as Domain[]).map(domain=><div className="or-personal-dashboard-row" key={domain} data-domain={domain}><button className="or-personal-domain-label" onClick={()=>onToday(domain,'daily')}>{domain}</button>{(['daily','weekly'] as const).map(p=>{const stats=personalProgress((p==='daily'?today:weekly).filter(a=>a.domain===domain));return <button className="or-command-meter" key={p} aria-label={domain+' '+(p==='daily'?'日常':'周常')} onClick={()=>onToday(domain,p)}><b>{progress(stats)}</b><i><em style={{width:(stats.total?stats.done/stats.total*100:0)+'%'}}/></i></button>})}</div>)}</div>
 <div className="or-personal-dashboard-foot"><button onClick={()=>onToday('全部','weekly')}>本周必做 {progress(personalProgress(weekly))} ›</button><small>周常独立累计，不影响今日星环</small></div>
 </section>
 <section className="or-panel or-command-games"><div className="or-command-heading"><h2>游戏作战 <span className="or-five-heading">星巡五曜</span></h2><small>{games} 款管理中</small></div>
 <div className="or-command-game-table" aria-label="游戏分级统计">
 <div className="or-command-table-head"><span>分级 / 游戏</span><span>日常</span><span>周常</span><span>7日临期</span></div>
 {groups.map(t=><div className="or-command-tier" data-tier={t.id} key={t.id}><button className="or-command-tier-title" onClick={()=>onGame(t.id,'daily')} title={tierFullLabel(t.id)+' · '+tierDescriptions[t.id]} aria-label={t.label+' 全部游戏'}><strong>{t.label}</strong><span className="or-five-greek" aria-hidden="true">{tierClassicalNames[t.id]} · <span lang="el">{tierGreekNames[t.id]}</span></span><small>{t.games} 款{t.stats.dueSoon.length?' · '+t.stats.dueSoon.length+' 临期':''}</small></button>
 <button className="or-command-meter" onClick={()=>onGame(t.id,'daily')} aria-label={t.label+(t.id===1?' 核心日常':t.id===2?' 次要日常':' 日常')}><b>{progress(t.stats.daily)}</b><i><em style={{width:(t.stats.daily.total?t.stats.daily.done/t.stats.daily.total*100:0)+'%'}}/></i></button>
 <button className="or-command-meter" onClick={()=>onGame(t.id,'weekly')} aria-label={t.label+' 周常'}><b>{progress(t.stats.weekly)}</b><i><em style={{width:(t.stats.weekly.total?t.stats.weekly.done/t.stats.weekly.total*100:0)+'%'}}/></i></button>
 <button className="or-command-limited" data-deadline-alert={t.stats.dueSoon.length>0||undefined} onClick={()=>onGame(t.id,'limited')} aria-label={t.label+' 限时'}><b>{t.stats.dueSoon.length}{t.stats.dueSoon.length>0&&<span className="or-deadline-count-label" aria-hidden="true"> 临期</span>}</b><small>{t.stats.limited} 可做{t.stats.blockedLimited>0?' · '+t.stats.blockedLimited+' 待就绪':''}</small></button></div>)}
 </div><p className="or-command-footnote">四席制 α ≤ 2 / β ≤ 2 · γ 仅指定维持必做 · 周常独立累计</p></section>
 <div className="or-command-shortcuts or-dual-shortcuts"><button onClick={onResources}><strong>▧ 资料库</strong><small>链接 / 参考</small></button><button onClick={onDomains}><strong>▦ 领域空间</strong><small>项目 / 管理</small></button></div>
 </section>
}
