import type {ReactNode} from 'react'
import type {OrbitData,Domain,TimeDraft,Action} from './orbitData'
import {VitalityTraining} from './VitalityTraining'
import {executionStats} from './orbitStats'
import type {PersonalPeriod} from './personalOpsModel'
type Props={data:OrbitData;confirmed:OrbitData;rows:(a:Action[])=>ReactNode;onStartTraining:(title:string)=>void;onToday:(domain:Domain|'全部',period?:PersonalPeriod,optionalOnly?:boolean)=>void;onEconomy:()=>void;onTime:()=>void;onBack:()=>void;canRecord:boolean;onRecord:(d:TimeDraft)=>Promise<boolean>}
export function PersonalOrbit({data,confirmed,rows,onStartTraining,onToday,onTime,canRecord,onRecord}:Props){
 const habits=data.actions.filter(a=>a.domain==='生活'&&a.period==='daily'&&!a.aiCollab)
 const health=executionStats(confirmed.actions.filter(a=>a.domain==='生活'&&a.period==='daily'&&a.required&&!a.aiCollab&&!a.optional))
 const guide=data.workspace?.configuration.fitness?.sections?.find(s=>s.id==='nutrition') as {guide?:string}|undefined
 return <section className="or-workspace or-vitality-workspace" aria-label="个人星域"><section className="or-panel or-sector-card" data-sector="vitality"><header><div><small>VITALITY / DAILY</small><h2>今日生命维护</h2></div><b>{health.done}/{health.total}</b></header>{habits.length?rows(habits):<p className="or-muted">今日暂无日常习惯。</p>}<div className="or-sector-actions"><button onClick={()=>onToday('生活','weekly')}>健康周常 ›</button></div></section>
 <section className="or-panel or-sector-card" data-sector="vitality"><header><div><small>VITALITY / TRAINING</small><h2>弹性训练</h2></div></header><VitalityTraining data={data} canRecord={canRecord} onSave={onRecord} onStart={onStartTraining}/></section>
 <section className="or-panel or-sector-card" data-sector="vitality"><header><h2>健康资料与记录</h2></header><div className="or-sector-actions"><button onClick={onTime}>时间与运动历史 ›</button></div>{guide?.guide&&<details><summary>饮食指南（不打卡）</summary><p style={{whiteSpace:'pre-wrap'}}>{guide.guide.replaceAll('\\n','\n')}</p></details>}</section></section>
}
