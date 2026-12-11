import type {Domain} from './orbitData'
/** Stable legacy storage keys are deliberately not renamed. */
export const domainLabel=(domain:Domain|'全部')=>domain==='成长'?'双轨学习':domain==='生活'?'生命维护':domain==='事务'?'兼容行动':domain==='事业'?'事业推进':domain==='游戏'?'游戏星域':domain
export const dialDomainLabel=(domain:Domain)=>domain==='成长'?'学习':domain==='生活'?'健康':domain==='事务'?'兼容':domain==='事业'?'事业':domainLabel(domain)
