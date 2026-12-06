// Pure SteamID64 + profile-input parsing. Used by the client and by api/ (the server never trusts the client parse).

/** Lowest valid individual-account SteamID64 (account id 1). */
const MIN_STEAMID64 = 76561197960265729n

const STEAMID64_RE = /^7656\d{13}$/
const VANITY_RE = /^[A-Za-z0-9_-]{2,32}$/
const PROFILE_URL_RE = /^https?:\/\/(?:www\.)?steamcommunity\.com\/(profiles|id)\/([^/?#\s]+)(?:[/?#].*)?$/i

export function isSteamId64(value: string): boolean {
  return STEAMID64_RE.test(value) && BigInt(value) >= MIN_STEAMID64
}

export type ParsedProfileInput =
  | { kind: 'steamid'; steamid: string }
  | { kind: 'vanity'; vanity: string }

/** Returns null for anything that is not one of the four accepted forms. */
export function parseProfileInput(raw: string): ParsedProfileInput | null {
  const input = raw.trim()
  if (!input || input.length > 200) return null

  const url = PROFILE_URL_RE.exec(input)
  if (url) {
    const [, kind, part] = url as unknown as [string, string, string]
    if (kind.toLowerCase() === 'profiles') return isSteamId64(part) ? { kind: 'steamid', steamid: part } : null
    return VANITY_RE.test(part) ? { kind: 'vanity', vanity: part } : null
  }

  // 17 digits is always treated as a SteamID64 (never a vanity); shorter numeric strings may be numeric vanities.
  if (/^\d{17}$/.test(input)) return isSteamId64(input) ? { kind: 'steamid', steamid: input } : null
  if (VANITY_RE.test(input)) return { kind: 'vanity', vanity: input }
  return null
}
