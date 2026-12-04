// Application updates are independent of workspace writes and local storage.
export const appRelease = import.meta.env.VITE_APP_RELEASE || 'local-dev'
let latest = ''
let registrationPromise: Promise<ServiceWorkerRegistration | undefined> | undefined
let checking: Promise<void> | undefined
const subscribers = new Set<() => void>()

export function subscribeAppUpdate(listener: () => void) {
  subscribers.add(listener)
  return () => { subscribers.delete(listener) }
}
export function appUpdateAvailable() { return !!latest && latest !== appRelease }

async function registration() {
  if (!('serviceWorker' in navigator)) return
  if (!import.meta.env.PROD) return navigator.serviceWorker.getRegistration()
  const base = new URL(import.meta.env.BASE_URL, window.location.origin)
  registrationPromise ||= navigator.serviceWorker.register(new URL('sw.js', base), {
    scope: base.pathname, updateViaCache: 'none',
  }).catch(error => { registrationPromise = undefined; throw error })
  return registrationPromise
}
async function checkRelease() {
  if (appRelease === 'local-dev') return
  const url = new URL(import.meta.env.BASE_URL + 'release.json', window.location.origin)
  url.searchParams.set('check', String(Date.now()))
  const response = await fetch(url, {cache:'no-store', credentials:'same-origin'})
  if (!response.ok) return
  const {sha} = await response.json() as {sha?: string}
  if (typeof sha !== 'string' || !/^[a-f0-9]{40}$/.test(sha) || latest === sha) return
  latest = sha
  subscribers.forEach(listener => listener())
}

export function installAppUpdateChecks() {
  if (!('serviceWorker' in navigator)) return
  const check = () => {
    if (!navigator.onLine || document.visibilityState !== 'visible' || checking) return
    checking = Promise.allSettled([
      registration().then(r => r?.update()),
      checkRelease(),
    ]).then(() => undefined).finally(() => { checking = undefined })
  }
  window.addEventListener('focus', check)
  window.addEventListener('online', check)
  window.addEventListener('pageshow', check)
  document.addEventListener('visibilitychange', check)
  navigator.serviceWorker.addEventListener('controllerchange', check)
  check()
}

export async function refreshAppShell() {
  const r = await registration()
  if (r) {
    await r.update()
    const worker = r.installing || r.waiting
    if (worker && worker.state !== 'activated') {
      await new Promise<void>((resolve,reject) => {
        const finish = () => {
          if (worker.state === 'activated') { cleanup(); resolve() }
          else if (worker.state === 'redundant') { cleanup(); reject(new Error('Update superseded')) }
        }
        const timer = window.setTimeout(() => { cleanup(); reject(new Error('Update not activated')) }, 20000)
        const cleanup = () => { window.clearTimeout(timer); worker.removeEventListener('statechange',finish) }
        worker.addEventListener('statechange',finish)
        finish()
      })
    }
  }
  window.location.reload()
}
