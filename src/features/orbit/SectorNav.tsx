import {OrbitGlyph,type OrbitGlyphName} from './OrbitGlyph'
import type {OrbitPage} from './orbitNavigation'
const sectors:{page:OrbitPage;title:string;icon:OrbitGlyphName}[]=[{page:'personal',title:'生命维护',icon:'life'},{page:'economy',title:'经济战略',icon:'project'},{page:'creative',title:'创作事业',icon:'external'}]
export function SectorNav({page,open}:{page:OrbitPage;open:(page:OrbitPage)=>void}){return <nav className="or-sector-nav" aria-label="个人星域导航">{sectors.map(s=><button key={s.page} aria-current={page===s.page?'page':undefined} onClick={()=>open(s.page)}><OrbitGlyph name={s.icon}/>{s.title}</button>)}</nav>}
