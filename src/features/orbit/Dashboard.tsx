import type {Action,Domain,OrbitData} from './orbitData'
import {executionStats,gameProgress} from './orbitStats'
import type {DeckPeriod} from './deckPrefs'
export const tiers=[{id:1,label:'S 核心'},{id:2,label:'A 余力'},{id:3,label:'B 自由'},{id:4,label:'D 观察'}]
export function dashboardTiers(data:OrbitData){
 return tiers.map(t=>{const games=data.games.filter(g=>g.play_tier===t.id),actions=data.actions.filter(a=>a.domain==='游戏'&&a.tier===t.id),stats=gameProgress(actions);return {...t,games:games.length,stats,optional:actions.filter(a=>a.period!=='limited'&&a.optional&&!a.done).length}})
}
const progress=(r:{done:number;total:number})=>r.total?r.done+'/'+r.total:'—'
export function Dashboard({data,today,onToday,onGame,onPlan,onTime,onDomains}:{data:OrbitData;today:Action[];onToday:(domain:Domain|'全部')=>void;onGame:(tier:number,period:DeckPeriod)=>void;onPlan:()=>void;onTime:()=>void;onDomains:()=>void}){
 const groups=dashboardTiers(data),games=groups.reduce((sum,t)=>sum+t.games,0)
 const todayStats=executionStats(today),must=executionStats(today.filter(a=>!a.optional)),weekly=data.actions.filter(a=>a.domain!=='游戏'&&a.period==='weekly')
 return <section className="or-queue or-dashboard">
 <section className="or-panel or-dashboard-card"><div className="or-section-head"><h2>今日行动</h2><button onClick={()=>onToday('全部')}>查看今日行动 ›</button></div>
 <div className="or-dashboard-headline"><strong>{must.total-must.done}</strong><span>必做未完成 · {progress(must)} 已完成</span></div>
 <div className="or-dashboard-sub">全部循环任务 {progress(todayStats)} · 可选剩余 {today.filter(a=>a.optional&&!a.done).length}</div>
 <div className="or-domain-dashboard">{(['事务','成长','生活'] as Domain[]).map(domain=>{const group=today.filter(a=>a.domain===domain),stats=executionStats(group);return <button key={domain} onClick={()=>onToday(domain)}><strong>{domain}</strong><b>{progress(stats)}</b><small>{group.filter(a=>!a.optional&&!a.done).length} 必做待办</small></button>})}</div>
 </section>
 <section className="or-panel or-dashboard-card"><div className="or-section-head"><h2>游戏作战</h2><small>{games} 款管理中 · S/A/B/D</small></div><p className="or-dashboard-sub">常规完成度不包含可选任务；— 表示没有配置该周期任务。</p>
 <div className="or-dashboard-tiers">{groups.map(t=><section className="or-dashboard-tier" data-tier={t.id} key={t.id}><div className="or-dashboard-tier-head"><strong>{t.label}</strong><small>{t.games} 款 · {t.optional} 可选待办</small></div><div className="or-dashboard-metrics">
 <button onClick={()=>onGame(t.id,'daily')} aria-label={t.label+(t.id===1?' 核心日常':t.id===2?' 余力日常':' 日常')}><small>日常</small><b>{progress(t.stats.daily)}</b></button>
 <button onClick={()=>onGame(t.id,'weekly')} aria-label={t.label+' 周常'}><small>周常</small><b>{progress(t.stats.weekly)}</b></button>
 <button onClick={()=>onGame(t.id,'limited')} aria-label={t.label+' 限时'}><small>可做限时</small><b>{t.stats.limited}</b></button>
 </div><small className="or-dashboard-sub">{t.stats.urgent.length} 项临期 · {t.stats.blockedLimited} 项未就绪</small></section>)}</div>
 </section>
 <div className="or-dashboard-links"><button onClick={onPlan}><strong>本周计划</strong><small>{progress(executionStats(weekly))} 已完成 · {weekly.filter(a=>a.planned&&!a.done).length} 今日安排</small></button><button onClick={onTime}><strong>时间星环</strong><small>计时 · 补记 · 统计</small></button><button onClick={onDomains}><strong>领域与资料</strong><small>配置 · 管理 · 历史</small></button></div>
 </section>
}
