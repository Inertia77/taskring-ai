import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_')
  const configuredBase = env.VITE_BASE_PATH || '/'
  const base = configuredBase.endsWith('/') ? configuredBase : `${configuredBase}/`

  return {
    base,
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'script',
        includeAssets: ['orbit-icon-v4.svg', 'orbit-icon-v4-32.png', 'orbit-icon-v4-192.png', 'orbit-icon-v4-512.png', 'orbit-icon-v4-apple-180.png', 'orbit-icon-v4-maskable-512.png'],
        manifest: {
          name: 'TaskRing ORBIT',
          short_name: 'TaskRing',
          description: 'A private, execution-focused personal task companion.',
          start_url: base,
          scope: base,
          display: 'standalone',
          background_color: '#080f1d',
          theme_color: '#080f1d',
          icons: [
            {
              src: 'orbit-icon-v4-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'orbit-icon-v4-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            { src: 'orbit-icon-v4-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{html,js,css,png,svg,ico,webmanifest}'],
          navigateFallback: 'index.html',
          runtimeCaching: [],
        },
      }),
    ],
  }
})
