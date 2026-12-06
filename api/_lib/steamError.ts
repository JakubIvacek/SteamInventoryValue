export type SteamErrorCode = 'INVENTORY_PRIVATE' | 'STEAM_RATE_LIMITED' | 'STEAM_UNAVAILABLE' | 'BUSY'

export class SteamError extends Error {
  readonly code: SteamErrorCode
  readonly retryAfterSec?: number
  constructor(code: SteamErrorCode, message: string, retryAfterSec?: number) {
    super(message)
    this.name = 'SteamError'
    this.code = code
    if (retryAfterSec !== undefined) this.retryAfterSec = retryAfterSec
  }
}
