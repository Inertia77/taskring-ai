import {parsePrimaryWeights} from './primaryWeightModel'
import {supabase} from '../../lib/supabaseClient'
import type {Json} from '../../types/database.types'
import {businessDate,type OrbitData} from './orbitData'
import {captureSnapshot,type ChronicleDay,type ChronicleSnapshot} from './chronicleModel'
import {parseWeeklyDevelopment} from './weeklyChronicleModel'
const validCount=(v:unknown):boolean=>{if(!v||typeof v!=='object')return false;const c=v as {done:number;total:number};return Number.isSafeInteger(c.done)&&Number.isSafeInteger(c.total)&&c.done>=0&&c.total>=c.done}
function parseSnapshot(v:Json,date:string):ChronicleSnapshot|null{
 if(!v||typeof v!=='object'||Array.isArray(v))return null
 const s=v as unknown as ChronicleSnapshot
 if(s.version!==1||!['voyaging','A','A+','S','S+'].includes(s.rank)||!validCount(s.primary)||!validCount(s.free)||!Number.isSafeInteger(s.starlight)||s.starlight<0||!Array.isArray(s.domains)||!s.domains.every(d=>typeof d?.label==='string'&&validCount(d.primary)&&validCount(d.free))||!Array.isArray(s.scope)||!s.scope.every(a=>typeof a?.id==='string'&&typeof a.title==='string'&&typeof a.domain==='string'&&typeof a.period==='string'&&typeof a.done==='boolean'&&typeof a.optional==='boolean'))return null
 const development=parseWeeklyDevelopment(s.development,date)
 return {...s,development,weightedPrimary:parsePrimaryWeights(s.weightedPrimary,date,s.primary)}
}
export async function saveChronicle(uid:string,data:OrbitData,observedAt:number){
 if(!supabase||!data.workspace||data.date!==businessDate()||!Number.isSafeInteger(data.revision)||!Number.isSafeInteger(data.workspace.config_revision))throw new Error('当前业务日未确认')
 const payload={user_id:uid,business_date:data.date,config_revision:data.workspace.config_revision,state_revision:data.revision,observed_at:new Date(observedAt).toISOString(),snapshot:captureSnapshot(data) as unknown as Json}
 const {data:saved,error}=await supabase.from('taskring_orbit_day_snapshots').upsert(payload,{onConflict:'user_id,business_date'}).select('business_date,config_revision,state_revision,observed_at,snapshot').single()
 if(error||!saved||saved.config_revision<payload.config_revision||saved.state_revision<payload.state_revision||!parseSnapshot(saved.snapshot,saved.business_date))throw new Error('星轨快照未确认')
}
export async function loadChronicle(uid:string,from:string,to:string):Promise<ChronicleDay[]>{
 if(!supabase)throw new Error('云端不可用')
 const {data,error}=await supabase.from('taskring_orbit_day_snapshots').select('*').eq('user_id',uid).gte('business_date',from).lte('business_date',to).order('business_date')
 if(error)throw error
 return (data||[]).flatMap(r=>{const snapshot=parseSnapshot(r.snapshot,r.business_date);return snapshot?[{date:r.business_date,observedAt:r.observed_at,configRevision:r.config_revision,stateRevision:r.state_revision,snapshot}]:[]})
}
