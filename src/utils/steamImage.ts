const ICON_RE = /^[A-Za-z0-9_-]+$/

/** Builds the Steam economy CDN URL from a (server-validated) icon hash; null when the hash is missing/invalid. */
export function steamIconUrl(iconHash: string, size = 128): string | null {
  if (!iconHash || !ICON_RE.test(iconHash)) return null
  return `https://community.cloudflare.steamstatic.com/economy/image/${iconHash}/${size}fx${size}f`
}
