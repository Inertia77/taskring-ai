import {describe,expect,it} from 'vitest'
import {creatorStrategyLink} from '../src/features/orbit/creatorStrategyLink'
import type {OrbitData} from '../src/features/orbit/orbitData'
const url='https://drive.google.com/drive/folders/test-strategy-folder'
const data=(items:{id:string;title:string;url:string;enabled:boolean}[]):OrbitData=>({date:'2026-12-11',revision:0,actions:[],games:[],refs:[{id:'moved-group',title:'创作',items,enabled:true}]})
describe('creator strategy resource',()=>{
 it('uses the configured Drive folder regardless of resource group',()=>{expect(creatorStrategyLink(data([{id:'test',title:'Strategies IP(GameUp)',url,enabled:true}]))).toBe(url)})
 it('does not expose a Notion link or disabled reference',()=>{expect(creatorStrategyLink(data([{id:'test',title:'Strategies IP(GameUp)',url:'https://www.notion.so/test',enabled:true}]))).toBeNull();expect(creatorStrategyLink(data([{id:'test',title:'Strategies IP(GameUp)',url,enabled:false}]))).toBeNull()})
})
