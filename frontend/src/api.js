// Set when the site is built for Railway. In dev the API is on the same address.
const SERVER = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

/** Sends `body` as JSON if there is one. Throws an error with a message fit for players. */
export async function api(path, body) {
  const options = body && {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }
  const res = await fetch(`${SERVER}/api${path}`, options).catch(() => {
    throw new Error('Check your connection.')
  })
  const reply = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(reply.error ?? 'The server did not respond properly.')
  return reply
}
