/* global document */
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { URL, pathToFileURL } from 'node:url'
import { env } from 'node:process'
const { chromium } = await import(pathToFileURL(env.ORBIT_PLAYWRIGHT_ENTRY).href)
const base=env.ORBIT_BROWSER_URL
const origin=new URL(base).origin
const browser=await chromium.launch({headless:true})
await mkdir('orbit-browser-results',{recursive:true})
try{
 for(const [name,width,height] of [['mobile-small',360,800],['mobile',390,844],['desktop',1440,900]]){
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,serviceWorkers:'block'})
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort())
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(base+'?orbit=demo')
  await page.getByRole('heading',{name:'星环指挥中心'}).waitFor()
  const checkLayout=async()=>{
   const dimensions=await page.evaluate(()=>({viewport:document.documentElement.clientWidth,content:document.documentElement.scrollWidth}))
   assert.ok(dimensions.content<=dimensions.viewport+1,name+' horizontal overflow: '+JSON.stringify(dimensions))
   assert.equal(await page.getByRole('navigation',{name:'主导航'}).getByRole('button').count(),3)
  }
  await checkLayout()
  await page.screenshot({path:'orbit-browser-results/'+name+'-home.png'})
  const task=page.getByRole('checkbox',{name:/处理重要事务/})
  await task.check();assert.equal(await task.isChecked(),true)
  await page.getByRole('button',{name:'撤销',exact:true}).click();assert.equal(await task.isChecked(),false)
  await page.getByRole('button',{name:/余力日常/}).click()
  await page.getByRole('heading',{name:'游戏作战'}).waitFor()
  await checkLayout()
  assert.equal(await page.getByRole('checkbox',{name:/每日常规挑战/}).count(),3)
  await page.screenshot({path:'orbit-browser-results/'+name+'-games.png'})
  assert.equal(await page.locator('.or-toast').count(),0,'navigation clears stale feedback')
  await page.getByRole('button',{name:'切换舰队'}).click()
  await page.screenshot({path:'orbit-browser-results/'+name+'-fleet.png'})
  await page.getByRole('textbox',{name:'搜索当前任务'}).fill('阴阳师')
  assert.equal(await page.getByRole('button',{name:/阴阳师/}).getAttribute('aria-expanded'),'true')
  await checkLayout()
  await page.getByRole('button',{name:'星环',exact:true}).click()
  await page.getByRole('heading',{name:'星环指挥中心'}).waitFor()
  await checkLayout()
  assert.deepEqual(errors,[])
  await context.close()
 }
}finally{await browser.close()}
