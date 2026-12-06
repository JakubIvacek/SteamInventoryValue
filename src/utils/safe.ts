// Client-side re-validation of server-provided strings that end up in styles / attributes.
const HEX6_RE = /^[0-9a-fA-F]{6}$/

/** `#rrggbb` for a validated 6-hex colour, otherwise null. Used only via bound style, never v-html. */
export function safeColor(hex: string | undefined): string | null {
  return hex && HEX6_RE.test(hex) ? `#${hex}` : null
}

/** Only https URLs are used for avatars / profile links. */
export function safeHttpsUrl(url: string | undefined): string | null {
  if (!url) return null
  try {
    const u = new URL(url)
    return u.protocol === 'https:' ? u.href : null
  } catch {
    return null
  }
}
