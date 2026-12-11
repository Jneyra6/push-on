import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Relative paths so the built app works from https://jneyra6.github.io/push-on/.
  base: './',
  plugins: [
    react(),
    // Installable from the browser ("Add to Home Screen").
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Push On',
        short_name: 'Push On',
        description: 'Track workouts with friends and family.',
        theme_color: '#0f172a',
        background_color: '#0f172a',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Workouts always come live from Supabase; never serve them from the cache.
        navigateFallbackDenylist: [/^\/auth\//],
      },
    }),
  ],
})
