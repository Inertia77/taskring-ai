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
   assert.equal(await page.getByRole('navigation',{name:'主导航'}).getByRole('button').count(),5)
  }
  await checkLayout()
  const task=page.getByRole('checkbox',{name:/处理重要事务/})
  const homePosition=await task.boundingBox()
  if(width<600)assert.ok(homePosition.y<450,name+' home first task below target: '+homePosition.y)
  await page.screenshot({path:'orbit-browser-results/'+name+'-home.png'})
  await task.click();await task.waitFor({state:'detached'});assert.equal(await task.count(),0)
  await page.getByRole('button',{name:'撤销',exact:true}).click();assert.equal(await task.isChecked(),false)
  await page.getByRole('button',{name:/余力日常/}).click()
  await page.getByRole('heading',{name:'游戏作战'}).waitFor()
  await checkLayout()
  assert.equal(await page.getByRole('checkbox',{name:/每日常规挑战/}).count(),3)
  const gamePosition=await page.getByRole('checkbox',{name:/每日常规挑战/}).first().boundingBox()
  await page.screenshot({path:'orbit-browser-results/'+name+'-games.png'})
  if(width<600)assert.ok(gamePosition.y<460,name+' game first task below target: '+gamePosition.y)
  await page.getByRole('button',{name:'选择 阴阳师'}).click()
  assert.equal(await page.getByRole('checkbox',{name:/每日常规挑战/}).count(),1)
  page.once('dialog',async dialog=>{assert.ok(dialog.message().includes('阴阳师'));await dialog.accept()})
  await page.getByRole('button',{name:'完成剩余 1 项常规'}).click()
  assert.equal(await page.getByRole('checkbox',{name:/每日常规挑战/}).count(),0)
  await page.getByRole('button',{name:'选择 崩坏：星穹铁道'}).click()
  assert.equal(await page.getByRole('checkbox',{name:/每日常规挑战/}).count(),1)
  await page.getByRole('button',{name:'撤销',exact:true}).click()
  await page.getByRole('button',{name:'全部',exact:true}).click()
  await page.getByRole('button',{name:'搜索与筛选'}).click()
  await page.getByRole('textbox',{name:'搜索当前任务'}).fill('阴阳师')
  assert.equal(await page.getByRole('heading',{name:'阴阳师',exact:true}).count(),1)
  assert.equal(await page.getByRole('heading',{name:'崩坏：星穹铁道',exact:true}).count(),0)
  await page.screenshot({path:'orbit-browser-results/'+name+'-filtered.png'})
  await checkLayout()
  await page.getByRole('button',{name:'时间',exact:true}).click()
  await page.getByRole('heading',{name:'时间星环',exact:true}).waitFor()
  await checkLayout()
  await page.getByRole('button',{name:'星环',exact:true}).click()
  await page.getByRole('heading',{name:'星环指挥中心'}).waitFor()
  await checkLayout()
  await page.getByRole('button',{name:/新增/}).click()
  await page.getByRole('heading',{name:'选择新增类型'}).waitFor()
  await page.getByRole('button',{name:/单次任务/}).click()
  await page.getByRole('heading',{name:'新增单次任务'}).waitFor()
  await page.goBack()
  await page.getByRole('heading',{name:'选择新增类型'}).waitFor()
  await page.goBack()
  await page.getByRole('heading',{name:'星环指挥中心'}).waitFor()
  await checkLayout()
  assert.deepEqual(errors,[])
  await context.close()
 }
}finally{await browser.close()}
