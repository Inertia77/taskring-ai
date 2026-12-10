import type {Domain} from './orbitData'
/** Display-only alias; retain stable domain keys and completion history. */
export const domainLabel=(domain:Domain|'全部')=>domain==='成长'?'学习':domain
