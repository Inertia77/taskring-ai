import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import App from './App'
import { installAppUpdateChecks } from './app/appRelease'
import { queryClient } from './app/queryClient'
import './styles.css'
import './features/tasks/tasks.css'
import './features/today/today.css'
import './features/today/execution.css'
import './features/history/history.css'
import './features/offline/offline.css'

const root = document.getElementById('root')

if (!root) {
  throw new Error('Root element is missing')
}

installAppUpdateChecks()

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
)
