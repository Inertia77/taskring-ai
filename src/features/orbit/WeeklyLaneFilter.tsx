import type {Action} from './orbitData'
import {laneCounts,weeklyLanes,type LaneFilter} from './personalOpsModel'
export function WeeklyLaneFilter({actions,value,onChange}:{actions:Action[];value:LaneFilter;onChange:(lane:LaneFilter)=>void}){
 const counts=laneCounts(actions)
 return <div className="or-weekly-lanes" role="group" aria-label="周常执行节奏">{([['all','全部'],...weeklyLanes] as const).map(([key,label])=><button key={key} type="button" data-lane={key} aria-label={label+' '+counts[key]+' 项待完成'} aria-pressed={value===key} onClick={()=>onChange(key)}><span>{label}</span><b>{counts[key]}</b></button>)}</div>
}
