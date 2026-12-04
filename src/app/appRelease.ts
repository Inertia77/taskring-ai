// Application shell updates are independent of private workspace data.
export const appRelease = import.meta.env.VITE_APP_RELEASE || 'local-dev'

async function updateRegistration() {
  if (!('serviceWorker' in navigator)) return
  const registration = await navigator.serviceWorker.getRegistration()
  if (!registration) return
  await registration.update()
  return registration
}

// An installed PWA may stay open for days. Recheck on foreground/online,
// but never reload automatically or interrupt an active edit.
export function installAppUpdateChecks() {
  if (!('serviceWorker' in navigator)) return
  const check = () => {
    if (navigator.onLine && document.visibilityState === 'visible') {
      void updateRegistration().catch(() => { /* offline or browser-managed retry */ })
    }
  }
  window.addEventListener('focus', check)
  window.addEventListener('online', check)
  document.addEventListener('visibilitychange', check)
  check()
}

export async function refreshAppShell() {
  const registration = await updateRegistration()
  // autoUpdate uses skipWaiting/clientsClaim. Wait for the worker to activate
  // before reloading rather than navigating against the old precache.
  const worker = registration?.installing || registration?.waiting
  if (worker && worker.state !== 'activated') {
    await new Promise<void>((resolve,reject) => {
      const finish = () => {
        if (worker.state === 'activated') { cleanup(); resolve() }
        else if (worker.state === 'redundant') { cleanup(); reject(new Error('Update superseded')) }
      }
      const timer = window.setTimeout(() => { cleanup(); reject(new Error('Update not activated')) }, 15000)
      const cleanup = () => { window.clearTimeout(timer); worker.removeEventListener('statechange',finish) }
      worker.addEventListener('statechange',finish)
      finish()
    })
  }
  window.location.reload()
}
