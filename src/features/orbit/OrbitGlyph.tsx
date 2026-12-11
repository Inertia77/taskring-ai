import type {ReactNode} from 'react'
export type OrbitGlyphName='orbit'|'games'|'plan'|'time'|'domains'|'task'|'study'|'life'|'library'|'settings'|'config'|'project'|'history'|'external'|'economy'|'creator'
const paths:Record<OrbitGlyphName,ReactNode>={
 orbit:<><circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="11" ry="4" transform="rotate(-35 12 12)"/><path d="M12 8.5 13 11 15.5 12 13 13 12 15.5 11 13 8.5 12 11 11Z" fill="currentColor" stroke="none"/></>,
 games:<><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z"/><circle cx="12" cy="12" r="2"/></>,
 plan:<><path d="M4 6h16v14H4zM4 10h16M8 3v6M16 3v6M8 14h3m2 0h3m-8 3h3"/></>,
 time:<><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2M12 3v1m9 8h-1m-8 9v-1M3 12h1"/></>,
 domains:<><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
 task:<><rect x="5" y="3" width="14" height="18" rx="2"/><path d="m8 12 2 2 5-5M8 17h8"/></>,
 study:<><path d="M12 6c-3-3-6-3-9-2v15c3-1 6-1 9 2 3-3 6-3 9-2V4c-3-1-6-1-9 2Zm0 0v15"/></>,
 life:<><path d="M12 21 4 13C-1 7 7 2 12 8c5-6 13-1 8 5Z"/><path d="M5 12h4l2-3 2 6 2-3h4"/></>,
 library:<><path d="M4 4h4v16H4zM10 4h4v16h-4zM16 5l4-1 3 15-4 1z"/></>,
 settings:<><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="8"/></>,
 config:<><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/></>,
 project:<><path d="M3 6h7l2 3h9v12H3zM3 6V4h7l2 2h9v3"/></>,
 history:<><path d="M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v5l4 3"/></>,
 economy:<><path d="M3.5 3.5v17h17M7 15l5-5 3.5 3 5-6M16.5 7h4v4"/><path d="M7 18h3m3 0h3" strokeOpacity=".55"/></>,
 creator:<><rect x="3.5" y="8.5" width="17" height="12" rx="1.7"/><path d="m3.5 8.5 16.6-4.2-.9-3.1L2.7 5.4zM7.2 4.3l2.4 2.7m2.2-3.9 2.3 2.7m2.4-3.9 2.3 2.7M3.5 12h17"/><path d="m10 14 4 2.4-4 2.4z"/></>,
 external:<><path d="M14 3h7v7m0-7L10 14M10 4H4v16h16v-6"/></>
}
export function OrbitGlyph({name}:{name:OrbitGlyphName}){return <svg className="or-glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>}
