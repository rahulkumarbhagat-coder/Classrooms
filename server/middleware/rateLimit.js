/**
 * Small in-memory rate limiter (per process). Good enough for one server instance:
 * it stops one account from hammering the AI or guessing invite codes.
 * `key(req)` picks who is being limited, by default the signed-in user, else the IP address.
 */
export function createRateLimiter({ windowMs, max, message = 'Too many requests. Please wait a moment and try again.', key, now = Date.now }) {
  const hits = new Map() // key -> number[] of timestamps

  const sweep = setInterval(() => {
    const cutoff = now() - windowMs
    for (const [k, list] of hits) {
      const fresh = list.filter((t) => t > cutoff)
      if (fresh.length) hits.set(k, fresh)
      else hits.delete(k)
    }
  }, Math.max(windowMs, 60_000))
  sweep.unref?.() // never keep the process alive just for housekeeping

  return (req, res, next) => {
    const id = (key ? key(req) : req.user?.uid || req.ip) ?? 'anonymous'
    const t = now()
    const fresh = (hits.get(id) ?? []).filter((x) => x > t - windowMs)
    if (fresh.length >= max) {
      const retryAfter = Math.max(1, Math.ceil((fresh[0] + windowMs - t) / 1000))
      res.set('Retry-After', String(retryAfter))
      return res.status(429).json({ error: message })
    }
    fresh.push(t)
    hits.set(id, fresh)
    return next()
  }
}
