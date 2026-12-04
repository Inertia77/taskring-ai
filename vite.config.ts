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
        injectRegister: false,
        includeAssets: ['orbit-icon-v6.svg', 'orbit-icon-v6-16.png', 'orbit-icon-v6-32.png', 'orbit-icon-v6-192.png', 'orbit-icon-v6-512.png', 'orbit-icon-v6-apple-180.png', 'orbit-icon-v6-maskable-512.png'],
        manifest: {
          name: 'TaskRing ORBIT',
          short_name: 'TR ORBIT',
          description: 'A private, execution-focused personal task companion.',
          start_url: base,
          scope: base,
          display: 'standalone',
          background_color: '#080f1d',
          theme_color: '#080f1d',
          icons: [
            {
              src: 'orbit-icon-v6-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'orbit-icon-v6-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            { src: 'orbit-icon-v6-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          globPatterns: ['**/*.{html,js,css,png,svg,ico,webmanifest}'],
          importScripts: ['orbit-navigation.js'],
          navigateFallback: 'index.html',
          runtimeCaching: [],
        },
      }),
    ],
  }
})
