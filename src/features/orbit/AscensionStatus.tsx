import type {OrbitData} from './orbitData'
import {ascensionProgress,rankInfo} from './ascensionModel'
export function AscensionStatus({data,onPersonal,onEconomy,onChronicle,chronicleStatus}:{data:OrbitData;onPersonal?:()=>void;onEconomy?:()=>void;onChronicle?:()=>void;chronicleStatus?:'idle'|'saved'|'error'}){
 const {rank,primary,free,starlight}=ascensionProgress(data),info=rankInfo[rank]
 return <section className="or-panel" aria-label="星轨升格" style={{padding:'12px 14px',gridColumn:'1/-1',minWidth:0}}>
  <div className="or-section-head"><div><small>ORBIT ASCENSION</small><h2 style={{color:info.color,margin:'2px 0'}}>{rank==='voyaging'?info.label:rank+' · '+info.label}</h2></div><small>✦ {starlight}</small></div>
  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
   {[{label:'主轨行动',count:primary,color:'#70dbc9'},{label:'自由航行',count:free,color:'#b4a0f6'}].map(({label,count,color})=><div key={label}><div style={{display:'flex',justifyContent:'space-between',fontSize:12}}><span>{label}</span><b>{count.total?count.done+'/'+count.total:'无适用项'}</b></div><div style={{height:3,marginTop:6,background:'#33455c',borderRadius:4}}><div style={{width:(count.total?count.done/count.total*100:0)+'%',height:3,background:color,borderRadius:4}}/></div></div>)}
  </div>
  {onChronicle&&<button className="or-strategy-brief" onClick={onChronicle}><span aria-hidden="true">◷</span><span><strong>星轨档案</strong><small>{chronicleStatus==='error'?'快照同步未确认':chronicleStatus==='saved'?'今日快照已确认':'历史完成度与荣誉'}</small></span><span>›</span></button>}
  <p className="or-muted" style={{fontSize:12,margin:'10px 0 0'}}>{rank==='voyaging'?'主轨达成即为完整胜利。':'今日主轨已归位，可以安心结束行动。'} 自由行动与游戏星辉不设完成义务。</p>
  <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:6,marginTop:10}}>{onPersonal&&<button onClick={onPersonal}>个人星域 ›</button>}{onEconomy&&<button onClick={onEconomy}>经济战略 ›</button>}<a className="or-telemetry-fleet-link" href="https://inertia77.github.io/GUCC/" target="_blank" rel="noopener noreferrer"><span>创作事业 · GUCC ↗</span></a><a className="or-telemetry-fleet-link" href="https://calendar.google.com/" target="_blank" rel="noopener noreferrer"><span>现实日程 · Calendar ↗</span></a></div>
 </section>
}
