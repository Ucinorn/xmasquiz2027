import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** Checks that a question's picture exists and is described for people who can't see it. */
export function checkImage({ image, description }) {
  if (!/^[\w-]+\.(jpe?g|png|webp|svg)$/.test(image ?? '')) throw new Error('"image" should be a file name')
  if (!existsSync(fileURLToPath(new URL(`../frontend/public/images/${image}`, import.meta.url)))) {
    throw new Error(`there is no frontend/public/images/${image}`)
  }
  if (!description) throw new Error('"description" is missing')
}
