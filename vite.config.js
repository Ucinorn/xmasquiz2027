import { join } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { createApp } from './server/app.js'
import { openStore } from './server/store.js'

// In dev the API runs inside Vite, so `npm run dev` is the only process needed.
const api = {
  name: 'quiz-api',
  configureServer(server) {
    // Restarting reloads the questions, and open pages refresh themselves.
    const file = join(server.config.root, 'questions.md')
    server.watcher.on('change', (path) => path === file && server.restart())
    server.middlewares.use(createApp(openStore()))
  },
}

export default defineConfig({ plugins: [vue(), api] })
