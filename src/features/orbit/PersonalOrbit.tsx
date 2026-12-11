import type {ReactNode} from 'react'
import type {OrbitData,TimeDraft,Action} from './orbitData'
import {WorkspaceCompleted,type WorkspaceVisibility} from './WorkspaceCompleted'
import {VitalityTraining} from './VitalityTraining'
import {personalActions,personalProgress,type PersonalPeriod} from './personalOpsModel'
type Props={data:OrbitData;confirmed:OrbitData;rows:(a:Action[])=>ReactNode;onStartTraining:(title:string)=>void;onRecovery:(rest:boolean)=>void;period:PersonalPeriod;onPeriod:(p:PersonalPeriod)=>void;onTime:()=>void;canRecord:boolean;onRecord:(d:TimeDraft)=>Promise<boolean>}&WorkspaceVisibility
export function PersonalOrbit({data,confirmed,rows,onStartTraining,onRecovery,period,onPeriod,onTime,canRecord,onRecord,showDone,onShowDone,visible}:Props){
 const habits=personalActions(data.actions,period,'生活').filter(a=>!a.development)
 const shown=visible(habits)
 const health=personalProgress(personalActions(confirmed.actions,period,'生活'))
 const guide=data.workspace?.configuration.fitness?.sections?.find(s=>s.id==='nutrition') as {guide?:string}|undefined
 return <section className="or-workspace or-vitality-workspace" aria-label="个人星域"><section className="or-panel or-sector-card" data-sector="vitality"><header><div><small>VITALITY / {period==='daily'?'DAILY':'WEEKLY'}</small><h2>{period==='daily'?'今日生命维护':'本周生命维护'}</h2></div><b>{health.done}/{health.total}</b></header><div className="or-workspace-period" role="group" aria-label="生命维护周期">{(['daily','weekly'] as const).map(k=>{const count=personalProgress(personalActions(confirmed.actions,k,'生活'));return <button key={k} aria-label={k==='daily'?'健康日常':'健康周常'} aria-pressed={period===k} onClick={()=>onPeriod(k)}>{k==='daily'?'日常':'周常'} <b>{count.total?count.done+'/'+count.total:'—'}</b></button>})}</div><WorkspaceCompleted items={habits} showDone={showDone} onShowDone={onShowDone}/>{shown.length?rows(shown):<p className="or-muted">{habits.length?'当前习惯任务已处理。可勾选显示已完成查看或撤销。':period==='daily'?'今日暂无日常习惯。':'暂无固定健康周常；本周弹性训练进度见下方训练模块。'}</p>}</section>
 <section className="or-panel or-sector-card" data-sector="vitality"><header><div><small>VITALITY / TRAINING</small><h2>弹性训练</h2></div></header><VitalityTraining data={data} progress={confirmed.development} onRecovery={onRecovery} canRecord={canRecord} onSave={onRecord} onStart={onStartTraining}/></section>
 <section className="or-panel or-sector-card" data-sector="vitality"><header><h2>健康资料与记录</h2></header><div className="or-sector-actions"><button onClick={onTime}>时间与运动历史 ›</button></div>{guide?.guide&&<details><summary>饮食指南（不打卡）</summary><p style={{whiteSpace:'pre-wrap'}}>{guide.guide.replaceAll('\\n','\n')}</p></details>}</section></section>
}
