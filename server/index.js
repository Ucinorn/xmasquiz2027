import { createApp } from './app.js'
import { openStore } from './store.js'

if (process.env.RAILWAY_ENVIRONMENT_NAME && !process.env.RAILWAY_VOLUME_MOUNT_PATH) {
  console.warn('WARNING: no Railway volume attached. Results will be lost on the next deploy.')
}

const port = process.env.PORT || 3000
createApp(openStore()).listen(port, () => {
  console.log(`Quiz server listening on port ${port}`)
})
