import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { buildChecks, songsFeed } from './build-checks.js'
import { feedbackHere } from './feedback-here.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    buildChecks(),
    songsFeed(),
    feedbackHere(),
  ],
  // `npm run playtest` offers the finished game to phones on the same Wi-Fi.
  // cors lets the two games play each other's clips.
  preview: { cors: true, allowedHosts: ['.local'] },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
})
