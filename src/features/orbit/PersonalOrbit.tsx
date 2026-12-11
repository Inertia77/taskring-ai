import type {OrbitData,Domain,TimeDraft} from './orbitData'
import {VitalityTraining} from './VitalityTraining'
import {safeTaskUrl} from './taskDetailsModel'
import {executionStats} from './orbitStats'
import type {PersonalPeriod} from './personalOpsModel'
type Props={data:OrbitData;onToday:(domain:Domain|'全部',period?:PersonalPeriod,optionalOnly?:boolean)=>void;onEconomy:()=>void;onTime:()=>void;onBack:()=>void;canRecord:boolean;onRecord:(d:TimeDraft)=>Promise<boolean>}
const link=(url:string,label:string)=><a className="or-sector-link" href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a>
export function PersonalOrbit({data,onToday,onEconomy,onTime,onBack,canRecord,onRecord}:Props){
 const health=executionStats(data.actions.filter(a=>a.domain==='生活'&&a.required&&!a.aiCollab&&!a.optional))
 const study=executionStats(data.actions.filter(a=>a.period==='sequence'&&!a.aiCollab))
 const refs=data.workspace?.configuration.tasks||[]
 const source=(code:string)=>safeTaskUrl(refs.find(t=>t.code===code)?.url||'')
 const economy=source('t034'),ec=source('t035'),creator=source('t005')
 const guide=data.workspace?.configuration.fitness?.sections?.find(s=>s.id==='nutrition') as {guide?:string}|undefined
 return <section className="or-queue or-personal-hub" aria-label="个人星域">
 <button className="or-section-back" onClick={onBack}>‹ 星环指挥中心</button>
 <header className="or-panel or-sector-hero"><small>PERSONAL SYSTEM</small><h2>个人星域</h2><p>生命质量 · 经济自主 · 创作事业</p><svg viewBox="0 0 320 148" role="img" aria-label="个人星域三条星轨"><ellipse cx="160" cy="72" rx="139" ry="49" fill="none" stroke="#49667d" strokeDasharray="2 5"/><circle cx="160" cy="72" r="30" fill="#142a3c" stroke="#7194ad"/><text x="160" y="76" textAnchor="middle" fill="#c5d9ec" fontSize="10">PERSONAL</text>{[{x:47,y:44,c:'#70dbc9',label:'生命维护'},{x:273,y:44,c:'#eac98a',label:'经济战略'},{x:160,y:123,c:'#b4a0f6',label:'创作事业'}].map(p=><g key={p.label}><line x1="160" y1="72" x2={p.x} y2={p.y} stroke={p.c} strokeOpacity=".35"/><circle cx={p.x} cy={p.y} r="21" fill="#102435" stroke={p.c}/><ellipse cx={p.x} cy={p.y} rx="26" ry="8" transform={'rotate(-28 '+p.x+' '+p.y+')'} fill="none" stroke={p.c} strokeOpacity=".5"/><text x={p.x} y={p.y+3} fontSize="9" fill={p.c} textAnchor="middle">{p.label}</text></g>)}</svg></header>
 <section className="or-panel or-sector-card" data-sector="vitality"><header><div><small>VITALITY</small><h2>生命维护</h2></div><b>{health.total?health.done+'/'+health.total:'—'}</b></header><p>睡眠、身体活动、饮食及日常护理。只记录真实行动。</p><div className="or-sector-actions"><button onClick={()=>onToday('生活')}>今日习惯 ›</button><button onClick={onTime}>训练与时间记录 ›</button></div><VitalityTraining data={data} canRecord={canRecord} onSave={onRecord}/>{guide?.guide&&<details><summary>饮食指南（不打卡）</summary><p style={{whiteSpace:'pre-wrap'}}>{guide.guide.replaceAll('\\n','\n')}</p></details>}</section>
 <section className="or-panel or-sector-card" data-sector="economy"><header><div><small>ECONOMIC STRATEGY</small><h2>经济战略</h2></div><b>自主推进</b></header><div className="or-sector-income"><span>本职工作<small>基础收入</small></span><span>游戏UP主<small>第一副业</small></span><span>第二副业<small>机会探索</small></span><span>第三副业<small>长期储备</small></span></div><p>AI 商业机会 · 市场研究 · 小规模验证 · 实际运营。项目持续推进，不每日清零。</p><div className="or-sector-actions"><button onClick={onEconomy}>经济项目工作台 ›</button>{economy&&link(economy,'原经济战略资料')}{ec&&link(ec,'EC 项目资料')}</div></section>
 <section className="or-panel or-sector-card" data-sector="creative"><header><div><small>CREATIVE VENTURE</small><h2>创作事业</h2></div><b>GUCC LINK</b></header><p>GUCC 是创作项目、工作流、下一步行动、成果及发布的正式数据源。此处只提供协同入口。</p><div className="or-sector-actions">{link('https://inertia77.github.io/GUCC/','GUCC 总控')}{link('https://inertia77.github.io/GUCC/apps/video-workspace/production-system/','Creator OS')}{creator&&link(creator,'UP主发展战略')}</div></section>
 <section className="or-panel or-sector-card" data-sector="study"><header><div><small>DUAL-TRACK ACADEMY</small><h2>双轨学习 · 独立星域</h2></div><b>{study.total?study.done+'/'+study.total:'—'}</b></header><div className="or-sector-actions"><button onClick={()=>onToday('成长')}>今日课程 ›</button></div></section>
 <div className="or-sector-actions">{link('https://calendar.google.com/','现实日程参考 · Calendar')}<button onClick={()=>onToday('全部')}>全部循环行动 ›</button></div>
 </section>
}
