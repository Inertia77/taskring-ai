import {describe,it,expect} from 'vitest'
import {taskLinks,actionPriority,actionLinks} from '../src/features/orbit/taskDetailsModel'
import {dashboardTiers} from '../src/features/orbit/Dashboard'
import {demoOrbit,projectOrbit,type Action} from '../src/features/orbit/orbitData'
describe('dashboard and task priority',()=>{
 it('preserves primary, conversation, archive and every note URL without duplicating or exposing unsafe protocols',()=>{
  const fields={url:'https://example.com/main',ai_chat_url:'https://example.com/chat',ai_archive_url:'https://example.com/archive',note:'说明\nhttps://example.com/a\nhttps://example.com/b。\nhttps://example.com/main'}
  expect(taskLinks(fields).map(x=>x.url)).toEqual(['https://example.com/main','https://example.com/chat','https://example.com/archive','https://example.com/a','https://example.com/b'])
  expect(taskLinks({url:'javascript:alert(1)'})).toEqual([])
  const config={tasks:[{id:'x',code:'t001',title:'task',days:[3],...fields}]}
  const a=projectOrbit(config,{revision:1,state_meta:{}},[],[],[],Date.parse('2026-12-02T12:00:00+09:00')).actions[0]
  expect(actionLinks(a)).toHaveLength(5);expect(a.note).toBe(fields.note)
 })
 it('separates nonoptional priority from game tier and completion semantics',()=>{
  const a:Action={id:'1',title:'x',domain:'游戏',period:'weekly',required:false,optional:false,done:false,tier:1}
  expect(actionPriority(a)).toBe('must');expect(actionPriority({...a,tier:2})).toBe('regular');expect(actionPriority({...a,optional:true})).toBe('optional');expect(actionPriority({...a,done:true})).toBe('done');expect(actionPriority({...a,period:'limited'})).toBe('limited')
 })
 it('counts every configured S/A/B/D game, even a game with no routine task, excluding F',()=>{
  const data=demoOrbit();data.games=data.games.filter(g=>!g.game_key.startsWith('demo-observe-'));data.actions=data.actions.filter(a=>!a.game?.startsWith('demo-observe-'));data.games.push({game_key:'b',game_name:'B',play_tier:3,sort_order:10},{game_key:'d',game_name:'D',play_tier:4,sort_order:11},{game_key:'f',game_name:'F',play_tier:5,sort_order:12})
  const rows=dashboardTiers(data)
  expect(rows.map(t=>t.games)).toEqual([3,4,1,1]);expect(rows[2].stats.daily.total).toBe(0);expect(rows[0].optional).toBe(2) // one optional daily bundle and one optional weekly routine
 })
})
