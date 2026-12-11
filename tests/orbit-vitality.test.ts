import {describe,it,expect} from 'vitest'
import {vitalityProgress,activityTitles} from '../src/features/orbit/vitalityModel'
import type {TimeLog} from '../src/features/orbit/orbitData'
const log=(id:string,title:string,minutes:number,date:string):TimeLog=>({id,title,category:'body',started_at:date+'T10:00:00+09:00',ended_at:date+'T10:30:00+09:00',duration_minutes:minutes,status:'completed'})
describe('vitality exercise ledger',()=>{
 it('uses actual tagged exercise and counts distinct strength days, never generic body time or previous weeks',()=>{
  const rows=[log('1',activityTitles.strength,10,'2026-12-07'),log('2',activityTitles.strength,5,'2026-12-07'),log('3',activityTitles.strength,15,'2026-12-09'),log('4',activityTitles.cardio,20,'2026-12-08'),log('5','旧健身打卡',30,'2026-12-08'),log('6',activityTitles.cardio,30,'2026-12-06'),log('7',activityTitles.cardio,60,'2026-12-12')]
  expect(vitalityProgress(rows,'2026-12-11')).toMatchObject({strengthDays:2,cardio:20,total:50,recommended:'cardio'})
 })
 it('uses flexible recommendations rather than weekday debt',()=>{
  expect(vitalityProgress([],'2026-12-11').recommended).toBe('strength')
  expect(vitalityProgress([log('1',activityTitles.strength,15,'2026-12-10')],'2026-12-11').recommended).toBe('cardio')
 })
})
