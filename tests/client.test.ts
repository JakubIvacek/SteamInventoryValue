import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchInventory, resolveProfile } from '../src/api/client'
import { canonicalParams } from '../api/_lib/http.js'

afterEach(() => vi.unstubAllGlobals())

function captureUrl(): { get: () => URL } {
  let seen = ''
  vi.stubGlobal('window', { location: { search: '' } })
  vi.stubGlobal('fetch', async (u: string) => {
    seen = u
    return new Response('{}')
  })
  return { get: () => new URL(seen, 'https://x.test') }
}

describe('client requests pass server canonicalisation', () => {
  it('inventory', async () => {
    const c = captureUrl()
    await fetchInventory('76561198000000001', 730)
    expect(canonicalParams(c.get(), ['steamid', 'appid'])).toEqual({ steamid: '76561198000000001', appid: '730' })
  })
  it('resolve with characters that need encoding', async () => {
    const c = captureUrl()
    const input = 'https://steamcommunity.com/id/some name/?a=1&b=é'
    await resolveProfile(`  ${input}  `)
    expect(canonicalParams(c.get(), ['input'])).toEqual({ input })
  })
})
