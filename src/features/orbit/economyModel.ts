import type {Project,Task,VentureStage} from '../../data/models'
export const ventureStages:readonly {key:VentureStage;label:string;description:string}[]=[
 {key:'opportunity',label:'机会池',description:'值得进一步观察的问题与商业机会'},
 {key:'research',label:'可行性研究',description:'需求、竞争、成本与收入假设'},
 {key:'validation',label:'小规模验证',description:'用有限投入验证关键假设'},
 {key:'operation',label:'实际运营',description:'稳定交付、反馈与持续改进'}
]
export function economyProjects(projects:Project[],tasks:Task[]){
 return projects.flatMap(p=>{
  if(!ventureStages.some(s=>s.key===p.venture_stage))return []
  const linked=tasks.filter(t=>t.project_id===p.id&&t.status!=='cancelled'),next=linked.find(t=>t.status==='active')
  return [{project:p,stage:p.venture_stage as VentureStage,closed:['done','cancelled'].includes(p.status),done:linked.filter(t=>['done','completed'].includes(t.status)).length,total:linked.length,next}]
 })
}
