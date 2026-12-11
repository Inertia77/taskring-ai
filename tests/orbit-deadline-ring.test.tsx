// @vitest-environment jsdom
import {afterEach,describe,it,expect,vi} from 'vitest'
import {render,fireEvent,screen,cleanup,waitFor} from '@testing-library/react'
import {demoOrbit,type Action} from '../src/features/orbit/orbitData'
import {dueSoonActions,isDueSoon,deadlineBand,remainingLabel,HOUR,gameProgress} from '../src/features/orbit/orbitStats'
import {dialProgress,sectorFraction} from '../src/features/orbit/starDialModel'
import {DeadlineRadar} from '../src/features/orbit/DeadlineRadar'
import {DailyRingMoment} from '../src/features/orbit/DailyRingMoment'

import {claimHonor} from '../src/features/orbit/honorRepository'
vi.mock('../src/features/orbit/honorRepository',()=>({claimHonor:vi.fn()}))
vi.mock('../src/features/orbit/rankMomentModel',()=>({quietMoment:vi.fn(()=>false)}))
const claim=vi.mocked(claimHonor)
const now=Date.parse('2026-12-04T15:00:00+09:00')
const task=(id:string,hours:number,tier=1,patch:Partial<Action>={}):Action=>({id,title:id,domain:'游戏',period:'limited',required:false,optional:true,done:false,game:'zzz',tier,deadlineMs:now+hours*HOUR,opsState:'ready',...patch})
afterEach(()=>{cleanup();localStorage.clear();vi.clearAllMocks()})
describe('deadline radar and ring semantics',()=>{
 it('sorts only actionable, uncompleted, verified deadlines under seven days',()=>{
  const items=[task('late',167),task('over',168),task('soon',1),task('done',2,1,{done:true}),task('upcoming',3,1,{opsState:'upcoming',disabled:true}),task('unverified',4,1,{opsState:'verify'}),task('unknown',5,1,{deadlineMs:undefined}),task('expired',-1),task('middle',48)]
  expect(dueSoonActions(items,now).map(a=>a.id)).toEqual(['soon','middle','late'])
  expect(gameProgress(items,now).dueSoon).toHaveLength(3)
  expect(items.filter(a=>isDueSoon(a,now)).map(a=>a.id)).toEqual(['late','soon','middle'])
  expect(isDueSoon(task('opens later',1,1,{openMs:now+1}),now)).toBe(false)
  expect(isDueSoon(task('regular',1,1,{period:'daily'}),now)).toBe(false)
  expect(isDueSoon(task('at boundary',168),now)).toBe(false)
  expect(deadlineBand(23*HOUR)).toBe('critical')
  expect(deadlineBand(24*HOUR)).toBe('soon')
  expect(deadlineBand(72*HOUR)).toBe('week')
  expect(remainingLabel(167*HOUR)).toBe('6 天 23 小时')
 })
 it('orders all active-tier deadlines together and opens the selected action',()=>{
  const items=[task('自选事件',1,3),task('优先事件1',2),task('优先事件2',3,2),task('优先事件3',4),task('优先事件4',5)]
  const onOpen=vi.fn()
  render(<DeadlineRadar data={demoOrbit()} items={dueSoonActions(items,now)} now={now} onOpen={onOpen}/>)
  expect(screen.getByText('自选事件')).toBeTruthy()
  expect(document.querySelector('.or-deadline-row')?.textContent).toContain('自选事件')
  expect(screen.queryByText('优先事件4')).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:'展开其余 2 项'}))
  fireEvent.click(screen.getByRole('button',{name:/优先事件4/}))
  expect(onOpen).toHaveBeenCalledWith(items[4])
  expect(screen.queryByRole('button',{name:/自选关注/})).toBeNull()
 })
 it('lights non-obligation sectors and ignores incomplete optional work',()=>{
  expect(sectorFraction(0,5,true)).toBe(1)
  expect(sectorFraction(0,0)).toBe(1)
  expect(sectorFraction(1,2)).toBe(.5)
  const data=demoOrbit()
  expect(dialProgress(data).complete).toBe(false)
  data.actions=data.actions.map(a=>({...a,done:a.required&&!a.optional}))
  expect(dialProgress(data).complete).toBe(true)
  data.actions=[]
  expect(dialProgress(data).complete).toBe(false)
 })
 it('gates the daily presentation and deduplicates on remount for the same account and date',async()=>{
  const claimed=new Set<string>()
  claim.mockImplementation(async(uid,code,scope)=>{const key=uid+code+scope;if(claimed.has(key))return false;claimed.add(key);return true})
  const view=(eligible:boolean,date='2026-12-04')=><DailyRingMoment uid="test-user" date={date} eligible={eligible}/>
  const first=render(view(false))
  expect(document.querySelector('.or-daily-moment')).toBeNull()
  first.rerender(view(true))
  await waitFor(()=>expect(document.querySelector('.or-daily-moment')).not.toBeNull())
  expect(claim).toHaveBeenCalledWith('test-user','A','2026-12-04')
  first.unmount()
  localStorage.clear() // another device without local receipts
  const second=render(view(true))
  await waitFor(()=>expect(claim).toHaveBeenCalledTimes(2))
  expect(document.querySelector('.or-daily-moment')).toBeNull()
  second.rerender(view(true,'2026-12-05'))
  await waitFor(()=>expect(document.querySelector('.or-daily-moment')).not.toBeNull())
 })
 it('never plays when the cloud claim fails',async()=>{
  claim.mockRejectedValueOnce(new Error('network'))
  render(<DailyRingMoment uid="test-user" date="2026-12-04" eligible/>)
  await waitFor(()=>expect(claim).toHaveBeenCalledTimes(1))
  expect(document.querySelector('.or-daily-moment')).toBeNull()
 })
})
