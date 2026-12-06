import { describe, expect, it } from 'vitest'
import { getGame } from '../shared/games.js'
import { fetchInventoryGroups, MAX_PAGES } from '../api/_lib/steamInventory.js'
import { SteamError } from '../api/_lib/steamError.js'

const game = getGame(730)!
const page = (i: number, more: boolean) =>
  new Response(JSON.stringify({
    success: 1,
    assets: [{ classid: String(i), instanceid: '0', amount: '1', assetid: String(i) }],
    descriptions: [{ classid: String(i), instanceid: '0', market_hash_name: `N${i}`, name: `N${i}`, marketable: 1 }],
    more_items: more ? 1 : 0,
    last_assetid: String(i),
  }), { status: 200 })

const base = { startedAt: Date.now(), takeBudget: async () => true, onRateLimited: async () => {}, sleep: async () => {} }

describe('fetchInventoryGroups', () => {
  it('routes pages through the proxy with the secret header when configured', async () => {
    const calls: { url: string; headers: Record<string, string> }[] = []
    let n = 0
    await fetchInventoryGroups('76561198000000000', game, {
      ...base,
      proxy: { url: 'https://x.supabase.co/functions/v1/steam-inventory', secret: 's'.repeat(64) },
      fetchImpl: (async (u: string, init: RequestInit) => {
        calls.push({ url: String(u), headers: init.headers as Record<string, string> })
        n++
        return page(n, n < 2)
      }) as unknown as typeof fetch,
    })
    expect(calls[0].url).toBe('https://x.supabase.co/functions/v1/steam-inventory?steamid=76561198000000000&appid=730&contextid=2')
    expect(calls[1].url).toContain('start_assetid=1')
    expect(calls[0].headers['x-proxy-secret']).toBe('s'.repeat(64))
  })

  it('paginates with start_assetid until more_items is 0', async () => {
    const urls: string[] = []
    let n = 0
    const res = await fetchInventoryGroups('76561198000000000', game, {
      ...base,
      fetchImpl: (async (u: string) => { urls.push(String(u)); n++; return page(n, n < 3) }) as unknown as typeof fetch,
    })
    expect(res.groups).toHaveLength(3)
    expect(res.partial).toBe(false)
    expect(urls[0]).toContain('/inventory/76561198000000000/730/2?')
    expect(urls[0]).toContain('count=2000')
    expect(urls[1]).toContain('start_assetid=1')
  })
  it('stops at MAX_PAGES with partial max_pages', async () => {
    let n = 0
    const res = await fetchInventoryGroups('76561198000000000', game, { ...base, fetchImpl: (async () => page(++n, true)) as unknown as typeof fetch })
    expect(n).toBe(MAX_PAGES)
    expect(res.partial).toBe('max_pages')
  })
  it('budget denied on page 1 -> BUSY; on page 2 -> partial budget', async () => {
    await expect(fetchInventoryGroups('76561198000000000', game, { ...base, takeBudget: async () => false })).rejects.toMatchObject({ code: 'BUSY' })
    let calls = 0
    const res = await fetchInventoryGroups('76561198000000000', game, {
      ...base, takeBudget: async () => ++calls === 1,
      fetchImpl: (async () => page(1, true)) as unknown as typeof fetch,
    })
    expect(res.partial).toBe('budget')
    expect(res.groups).toHaveLength(1)
  })
  it('maps 403 / 429 / 500 and triggers the cooldown callback', async () => {
    const st = (status: number) => ({ ...base, fetchImpl: (async () => new Response('{}', { status })) as unknown as typeof fetch })
    await expect(fetchInventoryGroups('1', game, st(403))).rejects.toMatchObject({ code: 'INVENTORY_PRIVATE' })
    await expect(fetchInventoryGroups('1', game, st(500))).rejects.toMatchObject({ code: 'STEAM_UNAVAILABLE' })
    let cooled = false
    await expect(fetchInventoryGroups('1', game, { ...st(429), onRateLimited: async () => { cooled = true } })).rejects.toBeInstanceOf(SteamError)
    expect(cooled).toBe(true)
  })
  it('treats null body and missing assets as empty; success!=1 as unavailable', async () => {
    const mk = (b: string) => ({ ...base, fetchImpl: (async () => new Response(b, { status: 200 })) as unknown as typeof fetch })
    expect((await fetchInventoryGroups('1', game, mk('null'))).groups).toEqual([])
    expect((await fetchInventoryGroups('1', game, mk('{"success":1,"total_inventory_count":0}'))).groups).toEqual([])
    await expect(fetchInventoryGroups('1', game, mk('{"success":false}'))).rejects.toMatchObject({ code: 'STEAM_UNAVAILABLE' })
  })
  it('deadline stops pagination with partial', async () => {
    let n = 0
    const res = await fetchInventoryGroups('1', game, {
      ...base, startedAt: Date.now() - 40_000,
      fetchImpl: (async () => page(++n, true)) as unknown as typeof fetch,
    })
    expect(n).toBe(1)
    expect(res.partial).toBe('deadline')
  })
})
