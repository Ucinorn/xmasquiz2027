import { fileURLToPath } from 'node:url'
import { createApp } from './app.js'
import { openStore } from './store.js'

if (process.env.RAILWAY_ENVIRONMENT_NAME && !process.env.RAILWAY_VOLUME_MOUNT_PATH) {
  console.warn('WARNING: no Railway volume attached. Results will be lost on the next deploy.')
}

const port = process.env.PORT || 3000
const staticDir = fileURLToPath(new URL('../dist', import.meta.url))
createApp(openStore(), { staticDir }).listen(port, () => {
  console.log(`Quiz listening on port ${port}`)
})
