import type {OrbitRank} from './ascensionModel'
export type BonusRank='A+'|'S'|'S+'
export const rankMomentSpec:Record<BonusRank,{title:string;en:string;caption:string;color:string;orbits:number;particles:number;duration:number}>={
 'A+':{title:'星辉降临',en:'STELLAR BLESSING',caption:'星辉已汇入今日的轨迹。',color:'#84bce9',orbits:3,particles:24,duration:3000},
 S:{title:'万象共振',en:'COSMIC RESONANCE',caption:'探索与主轨，此刻共鸣。',color:'#b4a0f6',orbits:5,particles:50,duration:4800},
 'S+':{title:'星海纪元',en:'CELESTIAL GENESIS',caption:'群星见证今日的航迹。',color:'#f5d68f',orbits:7,particles:80,duration:6000}
}
export function bonusRank(rank:OrbitRank):BonusRank|null{return rank==='A+'||rank==='S'||rank==='S+'?rank:null}
export function rankMomentKey(uid:string,date:string,rank:BonusRank){return 'taskring-orbit-ascension:'+encodeURIComponent(uid)+':'+date+':'+rank}
export function quietMoment(now:number){const jst=new Date(now+9*3600000),hour=jst.getUTCHours();return hour>=23||hour<7}
