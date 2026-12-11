import type {ReactNode} from 'react'
import type {OrbitData,Action} from './orbitData'
import type {OrbitPage} from './orbitNavigation'
import {OrbitGlyph,type OrbitGlyphName} from './OrbitGlyph'
import {safeTaskUrl} from './taskDetailsModel'
export function AcademyPage({data,confirmed,rows,onConfig}:{data:OrbitData;confirmed:OrbitData;rows:(a:Action[])=>ReactNode;onConfig:()=>void}){
 const study=data.actions.filter(a=>a.domain==='成长'&&a.period==='sequence'&&!a.aiCollab)
 const confirmedStudy=confirmed.actions.filter(a=>a.domain==='成长'&&a.period==='sequence'&&!a.aiCollab)
 const other=data.actions.filter(a=>a.domain==='成长'&&a.period!=='sequence'&&a.period!=='limited'&&!a.aiCollab)
 return <section className="or-workspace or-academy-workspace" aria-label="双轨学习"><header className="or-workspace-head"><div><small>DUAL-TRACK ACADEMY</small><h2>今日课程 <span>{confirmedStudy.filter(a=>a.done).length}/{confirmedStudy.length}</span></h2></div><button onClick={onConfig}>学科管理 ›</button></header><div className="or-academy-courses">{study.map((a,i)=><section key={a.id} className="or-panel or-course" data-course={i}><small>{a.title.startsWith('语言')?'LANGUAGE · 语言轨道':a.title.startsWith('知识')?'KNOWLEDGE · 知识轨道':'学习轨道'}</small>{rows([a])}</section>)}</div>{!study.length&&<p className="or-panel or-muted">今日暂无课程。</p>}{!!other.length&&<section className="or-panel"><h2>其他学习行动</h2>{rows(other)}</section>}<p className="or-muted">完成后次日推进各自轨道；未完成则保留原课程。</p></section>
}
export function CreativePage({data}:{data?:OrbitData}){
 const strategy=safeTaskUrl(data?.workspace?.configuration.tasks?.find(t=>t.code==='t005')?.url||'')
 return <section className="or-panel or-creative-workspace" aria-label="创作事业"><div className="or-eyebrow">GUCC / CREATOR OS</div><h2>创作工作站</h2><p>选题、研究、制作、发布、复盘由 GUCC 统一管理。</p><div className="or-launch-grid"><a href="https://inertia77.github.io/GUCC/apps/video-workspace/production-system/" target="_blank" rel="noopener noreferrer"><OrbitGlyph name="external"/><strong>进入 Creator OS</strong><small>作品与下一步行动</small></a><a href="https://inertia77.github.io/GUCC/" target="_blank" rel="noopener noreferrer"><OrbitGlyph name="games"/><strong>GUCC 总控</strong><small>研究与创作资源</small></a>{strategy&&<a href={strategy} target="_blank" rel="noopener noreferrer"><OrbitGlyph name="project"/><strong>UP主发展战略</strong><small>创作方向与长期规划</small></a>}</div></section>
}
const tools:{page:OrbitPage;title:string;icon:OrbitGlyphName;description:string}[]=[{page:'strategy',title:'计划',icon:'plan',description:'单次任务、项目、每日安排'},{page:'resources',title:'资料',icon:'library',description:'知识与外部入口'},{page:'time',title:'时间星环',icon:'time',description:'计时、补记、统计'},{page:'chronicle',title:'星轨档案',icon:'history',description:'星历、趋势、荣誉'},{page:'control',title:'管理终端',icon:'settings',description:'配置、数据治理、账户'}]
export function TerminalHome({open}:{open:(page:OrbitPage)=>void}){return <section className="or-workspace" aria-label="工具终端"><header className="or-workspace-head"><div><small>UTILITY TERMINAL</small><h2>工作台与工具</h2></div></header><div className="or-launch-grid">{tools.map(t=><button key={t.page} onClick={()=>open(t.page)}><OrbitGlyph name={t.icon}/><strong>{t.title}</strong><small>{t.description}</small></button>)}<a href="https://calendar.google.com/" target="_blank" rel="noopener noreferrer"><OrbitGlyph name="plan"/><strong>现实日程</strong><small>Google Calendar</small></a></div></section>}
