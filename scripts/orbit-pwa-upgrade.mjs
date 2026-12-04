/* global document, navigator, localStorage, indexedDB, setTimeout, clearTimeout, console */
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname,sep} from 'node:path'
import {pathToFileURL,URL} from 'node:url'
import {Buffer} from 'node:buffer'
import {env} from 'node:process'
const {chromium}=await import(pathToFileURL(env.ORBIT_PLAYWRIGHT_ENTRY).href)
const prefix='/taskring-ai/'
let dir=resolve(env.ORBIT_OLD_DIST)
let probe=false
let unavailable=false
let failedRequests=0
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml'}
const server=createServer(async(req,res)=>{
 try{
  if(unavailable){failedRequests++;res.destroy();return}
  const path=new URL(req.url,'http://localhost').pathname
  if(!path.startsWith(prefix)){res.writeHead(404).end();return}
  const file=resolve(dir,path.slice(prefix.length)||'index.html')
  if(!file.startsWith(dir+sep)){res.writeHead(403).end();return}
  let data=await readFile(file)
  if(probe&&file.endsWith('index.html'))data=Buffer.from(data.toString().replace('<html ','<html data-network-probe="yes" '))
  res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(data)
 }catch{res.writeHead(404).end()}
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const base='http://127.0.0.1:'+server.address().port+prefix
const browser=await chromium.launch({headless:true})
try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'allow'})
 const page=await context.newPage()
 await page.goto(base+'?orbit=demo')
 await page.getByRole('heading',{name:'星环指挥中心'}).waitFor()
 await page.evaluate(async()=>{await navigator.serviceWorker.ready})
 // An active worker does not necessarily control the document that installed it.
 // Reopen the OLD shell before swapping releases, just as an installed PWA starts.
 await page.reload()
 await page.getByRole('heading',{name:'星环指挥中心'}).waitFor()
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
 console.log('Old release is installed and controlled by its real worker.')
 assert.equal(await page.locator('.or-header small').getAttribute('title'),null,'old build must be genuinely pre-update')
 await page.evaluate(async()=>{
  localStorage.setItem('orbit-upgrade-test','preserved')
  await new Promise((resolve,reject)=>{
   const request=indexedDB.open('orbit-upgrade-test',1)
   request.onupgradeneeded=()=>request.result.createObjectStore('sentinel')
   request.onerror=reject
   request.onsuccess=()=>{const db=request.result,tx=db.transaction('sentinel','readwrite');tx.objectStore('sentinel').put('preserved','key');tx.oncomplete=()=>{db.close();resolve()};tx.onerror=reject}
  })
 })
 // Switch the server under the same origin and same registration. No reinstall,
 // unregister, storage deletion or new browser context.
 dir=resolve('dist')
 await page.reload()
 // Explicitly trigger the browser's registration update check for deterministic
 // CI; real navigations also cause browsers to schedule this check.
 await page.evaluate(async()=>{
  const r=await navigator.serviceWorker.getRegistration()
  await r.update()
  const worker=r.installing||r.waiting
  if(worker&&worker.state!=='activated')await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('worker activation timeout')),20000)
   const done=()=>{if(worker.state==='activated'){clearTimeout(timer);resolve()}else if(worker.state==='redundant'){clearTimeout(timer);reject(Error('worker redundant'))}}
   worker.addEventListener('statechange',done);done()
  })
 })
 await page.reload()
 await page.waitForFunction(()=>document.querySelector('.or-header small')?.title.includes('bbbbbbbb'))
 assert.equal(await page.locator('.or-header small').getAttribute('title'),'应用版本 bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb')
 assert.equal(await page.evaluate(()=>localStorage.getItem('orbit-upgrade-test')),'preserved')
 assert.equal(await page.evaluate(()=>new Promise((resolve,reject)=>{
  const request=indexedDB.open('orbit-upgrade-test',1)
  request.onerror=reject
  request.onsuccess=()=>{const db=request.result;const read=db.transaction('sentinel').objectStore('sentinel').get('key');read.onsuccess=()=>{db.close();resolve(read.result)};read.onerror=reject}
 })),'preserved')
 // A controlled client must retrieve current online HTML rather than precache.
 probe=true
 await page.reload()
 assert.equal(await page.locator('html').getAttribute('data-network-probe'),'yes')
 console.log('Old-to-new migration, storage preservation and online-first HTML assertions passed.')
 // Fail the server transport itself: browser-context offline emulation may not
 // affect requests issued by a Service Worker. Keep the same origin and worker.
 unavailable=true
 await page.reload()
 await page.getByRole('heading',{name:'星环指挥中心'}).waitFor()
 assert.ok(failedRequests>0,'server-side network failure was actually exercised')
 assert.equal(await page.locator('html').getAttribute('data-network-probe'),null)
 assert.equal(await page.evaluate(()=>localStorage.getItem('orbit-upgrade-test')),'preserved')
 console.log('Real cached old-to-new SW migration, online-first HTML, offline fallback and local storage preservation passed.')
 await context.close()
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
