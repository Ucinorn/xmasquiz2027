import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// In dev the server's API runs inside Vite, so `npm run dev` is the only process needed.
const api = {
  name: 'quiz-api',
  apply: 'serve',
  async configureServer(vite) {
    const { createApp } = await import('../server/app.js')
    const { openStore } = await import('../server/store.js')
    // Restarting reloads the questions, and open pages refresh themselves.
    const file = fileURLToPath(new URL('../questions.md', import.meta.url))
    vite.watcher.add(file)
    vite.watcher.on('change', (path) => path === file && vite.restart())
    const server = createApp(openStore())
    vite.middlewares.use((req, res, next) => (/^\/(api|admin)\b/.test(req.url) ? server(req, res, next) : next()))
  },
}

export default defineConfig(({ command }) => {
  // The address is built into the page, so a deploy without it would be broken for everyone.
  const { RAILWAY_ENVIRONMENT_NAME, VITE_API_URL } = process.env
  if (command === 'build' && RAILWAY_ENVIRONMENT_NAME && !/^https:\/\/[^/]+/.test(VITE_API_URL ?? '')) {
    throw new Error('Set VITE_API_URL to the public address of the server service. See README.md.')
  }
  return { plugins: [vue(), api] }
})
