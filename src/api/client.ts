import {
  API_ERROR_CODES,
  type ApiErrorBody,
  type ApiErrorCode,
  type InventoryResponse,
  type ResolveResponse,
} from '../../shared/apiTypes.js'
import { mockInventory, mockProfile } from './mock'

export class ApiError extends Error {
  readonly code: ApiErrorCode | 'NETWORK'
  readonly status: number
  readonly retryAfterSec: number | undefined

  constructor(code: ApiErrorCode | 'NETWORK', status: number, message: string, retryAfterSec?: number) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.retryAfterSec = retryAfterSec
  }
}

const isMock = import.meta.env.VITE_API_MOCK === '1'

const STATUS_FOR_MOCK: Partial<Record<ApiErrorCode, number>> = {
  INVALID_INPUT: 400, INVALID_APPID: 400, PROFILE_NOT_FOUND: 404, PROFILE_PRIVATE: 403, INVENTORY_PRIVATE: 403,
  STEAM_RATE_LIMITED: 429, STEAM_UNAVAILABLE: 502, RATE_LIMITED: 429, BUSY: 503, INTERNAL: 500,
}

/** Dev-only: `?mockError=CODE` forces that error from any API call so every ErrorState can be reproduced. */
function devMockError(): ApiError | null {
  if (!import.meta.env.DEV) return null
  const code = new URLSearchParams(window.location.search).get('mockError')
  if (!code || !(API_ERROR_CODES as readonly string[]).includes(code)) return null
  const typed = code as ApiErrorCode
  const retry = typed === 'RATE_LIMITED' || typed === 'BUSY' || typed === 'STEAM_RATE_LIMITED' ? 30 : undefined
  return new ApiError(typed, STATUS_FOR_MOCK[typed] ?? 500, `mock error ${typed}`, retry)
}

async function getJson<T>(path: string, params: Record<string, string>): Promise<T> {
  const url = `${path}?${new URLSearchParams(params)}`
  let res: Response
  try {
    res = await fetch(url, { headers: { Accept: 'application/json' } })
  } catch {
    throw new ApiError('NETWORK', 0, 'Network error')
  }
  if (!res.ok) {
    let code: ApiErrorCode = 'INTERNAL'
    let message = `HTTP ${res.status}`
    let retry: number | undefined
    try {
      const body = (await res.json()) as Partial<ApiErrorBody>
      if (body.error && (API_ERROR_CODES as readonly string[]).includes(body.error.code)) {
        code = body.error.code
        message = body.error.message
        retry = body.error.retryAfterSec
      }
    } catch {
      // non-JSON error body (e.g. platform 5xx page) -> INTERNAL
    }
    const header = Number(res.headers.get('Retry-After'))
    throw new ApiError(code, res.status, message, retry ?? (Number.isFinite(header) && header > 0 ? header : undefined))
  }
  try {
    return (await res.json()) as T
  } catch {
    throw new ApiError('INTERNAL', res.status, 'Invalid JSON from server')
  }
}

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

export async function resolveProfile(input: string): Promise<ResolveResponse> {
  const forced = devMockError()
  if (forced) throw forced
  if (isMock) {
    await delay(150)
    return { profile: mockProfile('76561198000000000') }
  }
  return getJson<ResolveResponse>('/api/resolve', { input: input.trim() })
}

export async function fetchInventory(steamid: string, appid: number): Promise<InventoryResponse> {
  const forced = devMockError()
  if (forced) throw forced
  if (isMock) {
    await delay(300)
    return mockInventory(appid, steamid)
  }
  return getJson<InventoryResponse>('/api/inventory', { steamid, appid: String(appid) })
}
