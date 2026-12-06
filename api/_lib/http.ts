import { createHash } from 'node:crypto'
import type { ApiErrorBody, ApiErrorCode } from '../../shared/apiTypes.js'

export const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  INVALID_INPUT: 400,
  INVALID_APPID: 400,
  PROFILE_NOT_FOUND: 404,
  PROFILE_PRIVATE: 403,
  INVENTORY_PRIVATE: 403,
  STEAM_RATE_LIMITED: 429,
  STEAM_UNAVAILABLE: 502,
  RATE_LIMITED: 429,
  BUSY: 503,
  INTERNAL: 500,
}

export const CACHE_NONE = 'no-store'
export const CACHE_OK = 'public, s-maxage=300, stale-while-revalidate=300'
export const CACHE_DEGRADED = 'public, s-maxage=60'
export const CACHE_RESOLVE = 'public, s-maxage=600'

export function json(body: unknown, status: number, cacheControl: string, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cacheControl, ...extra },
  })
}

export function errorResponse(code: ApiErrorCode, message: string, retryAfterSec?: number): Response {
  const body: ApiErrorBody = { error: { code, message, ...(retryAfterSec !== undefined ? { retryAfterSec } : {}) } }
  const extra: Record<string, string> = retryAfterSec !== undefined ? { 'Retry-After': String(retryAfterSec) } : {}
  return json(body, STATUS_BY_CODE[code], CACHE_NONE, extra)
}

/**
 * Accepts only the allowed query params, each exactly once, with no surrounding whitespace, in the order given by
 * `allowed` and serialised exactly as URLSearchParams would (what src/api/client.ts sends). Returns null on
 * anything else (reordered or percent-encoded variants would otherwise bust the CDN cache key).
 */
export function canonicalParams(url: URL, allowed: readonly string[]): Record<string, string> | null {
  const out: Record<string, string> = {}
  for (const [key, value] of url.searchParams) {
    if (!allowed.includes(key) || key in out) return null
    if (value !== value.trim()) return null
    out[key] = value
  }
  const canonical = new URLSearchParams(allowed.filter((k) => k in out).map((k) => [k, out[k]!])).toString()
  if (url.search !== (canonical ? `?${canonical}` : '')) return null
  return out
}

/** Canonical positive integer string: no sign, no leading zeros. */
export function parseCanonicalInt(value: string): number | null {
  if (!/^[1-9]\d{0,9}$/.test(value)) return null
  return Number(value)
}

export function clientIp(request: Request): string {
  const real = request.headers.get('x-real-ip')?.trim()
  if (real) return real
  const fwd = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return fwd || 'unknown'
}

export function hashIp(ip: string, salt: string): string {
  return createHash('sha256').update(ip + salt).digest('hex').slice(0, 32)
}
