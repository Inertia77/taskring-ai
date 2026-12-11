export const orbitPages=['orbit','today','plan','personal','economy','creative','study','terminal','domains','games','resources','time','manage','projects','config','todayPlan','chronicle','history','settings','gameConfig','create','newTask','newProject','control','aiConfig','studyConfig','developmentConfig','strategy','governance'] as const
export type OrbitPage=typeof orbitPages[number]
export function parseOrbitPage(hash:string):OrbitPage{
 const value=hash.startsWith('#orbit/')?hash.slice(7):''
 if(value==='domains')return 'strategy'
 return orbitPages.includes(value as OrbitPage)?value as OrbitPage:'orbit'
}
export function orbitHash(page:OrbitPage){return '#orbit/'+page}
export const routeKey='taskringOrbitRouteV2'
