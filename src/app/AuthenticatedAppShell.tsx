import { useNativePlanSync } from './useNativePlanSync'
import type { SupabaseHealth } from '../lib/supabaseHealth'
import { BottomNavigation } from '../components/navigation/BottomNavigation'
import { NetworkStatus } from '../components/NetworkStatus'
import { HistoryPage } from '../features/history/HistoryPage'
import { InboxPage } from '../features/inbox/InboxPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { TasksPage } from '../features/tasks/TasksPage'
import { TodayPage } from '../features/today/TodayPage'
import { type SyncSummary } from '../data/offline/models'
import { type OfflineRepository } from '../data/offline/offlineRepository'
import { resolveAppRoute, useAppRouter, type AppRoutePath } from './router'

interface AppShellViewProps {
  pathname: string
  userId: string
  online: boolean
  supabaseHealth: SupabaseHealth
  busy: boolean
  authErrorMessage: string | null
  onNavigate: (path: AppRoutePath) => void
  onSignOut: () => void
  offlineRepository?: OfflineRepository | null
  syncNow?: (force?: boolean) => Promise<SyncSummary>
}

export function AuthenticatedAppShellView({
  pathname,
  userId,
  online,
  supabaseHealth,
  busy,
  authErrorMessage,
  onNavigate,
  onSignOut,
  offlineRepository,
  syncNow,
}: AppShellViewProps) {
  const route = resolveAppRoute(pathname)

  const page = {
    today: <TodayPage userId={userId} online={online} offlineRepository={offlineRepository} syncNow={syncNow} />,
    inbox: <InboxPage key={userId} userId={userId} online={online} />,
    tasks: <TasksPage userId={userId} online={online} />,
    history: <HistoryPage userId={userId} online={online} offlineRepository={offlineRepository} syncNow={syncNow} />,
    settings: (
      <SettingsPage
        online={online}
        supabaseHealth={supabaseHealth}
        busy={busy}
        authErrorMessage={authErrorMessage}
        userId={userId}
        offlineRepository={offlineRepository}
        syncNow={syncNow}
        onSignOut={onSignOut}
      />
    ),
  }[route.key]

  return (
    <div className="app-shell">
      <div className="app-frame">
        <header className="app-header">
          <a className="skip-link" href="#main-content">Skip to content</a>
          <div>
            <p className="app-wordmark">TaskRing</p>
            <p className="app-subtitle">AI Secretary</p>
          </div>
          <a href={import.meta.env.BASE_URL + '?orbit=1'} className="orbit-preview-link">体验 ORBIT</a>
          <NetworkStatus online={online} compact />
        </header>

        <main id="main-content" className="app-content" tabIndex={-1}>
          {page}
        </main>
      </div>

      <BottomNavigation activeRoute={route.key} onNavigate={onNavigate} />
    </div>
  )
}

interface AuthenticatedAppShellProps {
  userId: string
  online: boolean
  supabaseHealth: SupabaseHealth
  busy: boolean
  authErrorMessage: string | null
  onSignOut: () => void
}

export function AuthenticatedAppShell({
  userId,
  online,
  supabaseHealth,
  busy,
  authErrorMessage,
  onSignOut,
}: AuthenticatedAppShellProps) {
  const router = useAppRouter()
  const {offlineRepository,syncNow}=useNativePlanSync(userId,online)

  return (
    <AuthenticatedAppShellView
      pathname={router.path}
      userId={userId}
      online={online}
      supabaseHealth={supabaseHealth}
      busy={busy}
      authErrorMessage={authErrorMessage}
      onNavigate={router.navigate}
      onSignOut={onSignOut}
      offlineRepository={offlineRepository}
      syncNow={syncNow}
    />
  )
}
