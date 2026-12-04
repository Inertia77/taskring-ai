import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { env } from 'node:process'
import { inflateSync } from 'node:zlib'
import { Buffer } from 'node:buffer'

const dist = 'dist'
const manifestPath = join(dist, 'manifest.webmanifest')
const swPath = join(dist, 'sw.js')
const icon192Path = join(dist, 'orbit-icon-v6-192.png')
const icon512Path = join(dist, 'orbit-icon-v6-512.png')

assert.ok(existsSync(manifestPath), 'manifest.webmanifest must exist after build')
assert.ok(existsSync(swPath), 'sw.js must exist after build')
assert.ok(existsSync(icon192Path), '192x192 PWA icon must exist')
assert.ok(existsSync(icon512Path), '512x512 PWA icon must exist')

function assertPngDimensions(path, expectedWidth, expectedHeight) {
  const png = readFileSync(path)
  const expectedSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
  assert.deepEqual([...png.subarray(0, 8)], expectedSignature, `${path} must be a PNG file`)
  assert.equal(png.toString('ascii', 12, 16), 'IHDR', `${path} must contain a PNG IHDR header`)
  assert.equal(png.readUInt32BE(16), expectedWidth, `${path} width must be ${expectedWidth}`)
  assert.equal(png.readUInt32BE(20), expectedHeight, `${path} height must be ${expectedHeight}`)
}

assertPngDimensions(icon192Path, 192, 192)
assertPngDimensions(icon512Path, 512, 512)
assertPngDimensions(join(dist,'orbit-icon-v6-maskable-512.png'),512,512)
assertPngDimensions(join(dist,'orbit-icon-v6-16.png'),16,16)
assertPngDimensions(join(dist,'orbit-icon-v6-32.png'),32,32)
assertPngDimensions(join(dist,'orbit-icon-v6-apple-180.png'),180,180)
assert.ok(existsSync(join(dist,'orbit-icon-v6.svg')))
assert.ok(!readFileSync(icon512Path).equals(readFileSync(join(dist,'orbit-icon-v6-maskable-512.png'))),'maskable asset must be separately padded')

// Generated PNGs use filter zero and one or more IDAT chunks. Check the actual alpha, not merely the extension.
for(const size of [16,32,192,512]){
 const png=readFileSync(join(dist,'orbit-icon-v6-'+size+'.png'))
 assert.equal(png[25],6,'transparent artwork must be RGBA')
 const chunks=[]
 for(let p=8;p<png.length;){const len=png.readUInt32BE(p);if(png.toString('ascii',p+4,p+8)==='IDAT')chunks.push(png.subarray(p+8,p+8+len));p+=12+len}
 const pixels=inflateSync(Buffer.concat(chunks)),stride=size*4+1
 const alpha=(x,y)=>pixels[y*stride+1+x*4+3]
 for(const [x,y] of [[0,0],[size-1,0],[0,size-1],[size-1,size-1]])assert.equal(alpha(x,y),0,'outer corner must be transparent')
 assert.equal(alpha(size>>1,size>>1),255,'star core must remain opaque')
 assert.ok(pixels.some((a,i)=>i%stride>0&&(i%stride)%4===0&&a>0&&a<255),'rounded edge must be antialiased')
}
for(const name of ['maskable-512','apple-180'])assert.equal(readFileSync(join(dist,'orbit-icon-v6-'+name+'.png'))[25],2,'OS-masked asset remains opaque')
assert.match(readFileSync(join(dist,'orbit-icon-v6.svg'),'utf8'),/clip-path="url\(#silhouette\)"/)
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
const configuredBase = env.VITE_BASE_PATH || '/'
const expectedBase = configuredBase.endsWith('/') ? configuredBase : `${configuredBase}/`

assert.equal(manifest.name, 'TaskRing ORBIT')
assert.equal(manifest.short_name, 'TR ORBIT')
assert.equal(manifest.display, 'standalone')
assert.equal(manifest.start_url, expectedBase)
assert.equal(manifest.scope, expectedBase)

const iconSizes = new Set((manifest.icons ?? []).map((icon) => icon.sizes))
assert.ok(iconSizes.has('192x192'), 'manifest must declare a 192x192 icon')
assert.ok(iconSizes.has('512x512'), 'manifest must declare a 512x512 icon')
assert.ok(manifest.icons.some(icon=>icon.purpose==='any'&&icon.sizes==='192x192'))
assert.ok(manifest.icons.some(icon=>icon.purpose==='any'&&icon.sizes==='512x512'))
assert.ok(manifest.icons.some(icon=>icon.purpose==='maskable'&&icon.sizes==='512x512'))
for(const icon of manifest.icons)assert.ok(existsSync(join(dist,icon.src)), 'manifest icon exists: '+icon.src)
const html=readFileSync(join(dist,'index.html'),'utf8')
for(const name of ['orbit-icon-v6.svg','orbit-icon-v6-16.png','orbit-icon-v6-32.png','orbit-icon-v6-apple-180.png'])assert.ok(html.includes(expectedBase+name),'base-aware icon link: '+name)


const assets = readdirSync(join(dist, 'assets'))
assert.ok(assets.some((name) => name.endsWith('.js')), 'built JavaScript asset must exist')
assert.ok(assets.some((name) => name.endsWith('.css')), 'built CSS asset must exist')
assert.ok(existsSync(join(dist, 'index.html')), 'built index.html must exist')

const sw = readFileSync(swPath, 'utf8')
for(const name of ['orbit-icon-v6.svg','orbit-icon-v6-192.png','orbit-icon-v6-512.png','orbit-icon-v6-maskable-512.png'])assert.ok(sw.includes(name),'offline icon asset: '+name)
assert.ok(sw.includes('index.html'), 'service worker must precache the application entry point for offline shell startup')
for (const forbidden of ['supabase.co', '/rest/v1/', '/auth/v1/', '/storage/v1/']) {
  assert.ok(!sw.includes(forbidden), `service worker must not cache private endpoint marker: ${forbidden}`)
}

const viteConfig = readFileSync('vite.config.ts', 'utf8')
assert.match(viteConfig, /runtimeCaching:\s*\[\s*\]/, 'PWA config must keep runtimeCaching explicitly empty')
assert.ok(!/urlPattern\s*:/.test(viteConfig), 'PWA config must not define runtime cache URL patterns')
assert.ok(
  !/supabase\.co|\/rest\/v1\/|\/auth\/v1\/|\/storage\/v1\//.test(viteConfig),
  'PWA config must not reference private API caching targets',
)

if (env.VITE_APP_RELEASE) {
  const receipt = JSON.parse(readFileSync(join(dist,'release.json'),'utf8'))
  assert.equal(receipt.sha, env.VITE_APP_RELEASE, 'release identity must match build')
  assert.ok(assets.filter(n=>n.endsWith('.js')).some(n=>readFileSync(join(dist,'assets',n),'utf8').includes(env.VITE_APP_RELEASE)), 'built app must contain release identity')
  assert.ok(!sw.includes('release.json'), 'release identity must not be precached')
}

assert.ok(sw.includes('orbit-navigation.js'), 'worker must import network-first navigation handler')
assert.ok(existsSync(join(dist,'orbit-navigation.js')), 'navigation handler must exist in release')
assert.match(viteConfig,/injectRegister:\s*false/, 'only explicit registration controls worker cache policy')

assert.match(sw,/skipWaiting\s*\(/, 'generated worker must activate without closing all old clients')
assert.match(sw,/clientsClaim\s*\(/, 'generated worker must claim existing clients')
