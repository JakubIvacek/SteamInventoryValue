import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Handler-level tests for api/inventory.ts: global fetch (Steam) and getSupabase (DB) are faked.
type Row = { key: string; value: unknown; created_at: string; expires_at: string; stale_until: string }
const h = vi.hoisted(() => ({ db: null as unknown }))
vi.mock('../api/_lib/supabase.js', () => ({ getSupabase: () => h.db }))

const ID = '76561198000000001'
const URL_OK = `https://x.test/api/inventory?steamid=${ID}&appid=730`
const GROUPS = [{ k: '1_0', n: 'Case', nm: 'Case', t: 'Base Grade Container', i: '', q: 2, m: true, tr: true, h: null }]
const PROFILE = { steamid: ID, personaName: 'Cached Name', avatarUrl: '', profileUrl: `https://steamcommunity.com/profiles/${ID}` }
const iso = (offsetMs: number) => new Date(Date.now() + offsetMs).toISOString()

function row(key: string, value: unknown, fresh: boolean): Row {
  return { key, value, created_at: iso(-60_000), expires_at: iso(fresh ? 600_000 : -1000), stale_until: iso(3_600_000) }
}

function fakeDb(rows: Row[], opts: { rlAllow?: boolean; prices?: boolean } = {}) {
  const store = new Map(rows.map((r) => [r.key, r]))
  const { rlAllow = true, prices = true } = opts
  return {
    store,
    from(table: string) {
      if (table === 'api_cache') {
        return {
          select: () => {
            let key = ''
            const chain = {
              eq: (_c: string, k: string) => ((key = k), chain),
              gt: () => chain,
              maybeSingle: async () => {
                const r = store.get(key)
                return { data: r && Date.parse(r.stale_until) > Date.now() ? r : null, error: null }
              },
            }
            return chain
          },
          upsert: async (r: Row) => (store.set(r.key, r), { error: null }),
        }
      }
      if (table === 'price_sources') {
        const chain = { eq: () => chain, maybeSingle: async () => ({ data: { last_success_at: iso(-3600_000) }, error: null }) }
        return { select: () => chain }
      }
      return {
        select: async () => ({
          data: [
            { quote: 'USD', rate: 1.1, rate_date: '2026-01-01' },
            { quote: 'GBP', rate: 0.85, rate_date: '2026-01-01' },
          ],
          error: null,
        }),
      }
    },
    rpc: async (fn: string) =>
      fn === 'rl_hit'
        ? { data: rlAllow, error: null }
        : { data: prices ? [{ n: 'Case', v: '', p: 250, q: 10, u: iso(-3600_000) }] : [], error: null },
  }
}

type SteamMode = { inventory: number | 'ok'; profile: number | 'ok' }
let steam: SteamMode
let steamCalls: string[]

beforeEach(() => {
  vi.resetModules()
  process.env.STEAM_API_KEY = 'k'
  process.env.IP_HASH_SALT = 's'
  steam = { inventory: 'ok', profile: 'ok' }
  steamCalls = []
  vi.stubGlobal('fetch', async (input: unknown) => {
    const u = String(input)
    steamCalls.push(u.includes('GetPlayerSummaries') ? 'profile' : u.includes('/inventory/') ? 'inventory' : u)
    if (u.includes('GetPlayerSummaries')) {
      if (steam.profile !== 'ok') return new Response('', { status: steam.profile })
      return Response.json({ response: { players: [{ personaname: 'Live Name', communityvisibilitystate: 3 }] } })
    }
    if (steam.inventory !== 'ok') return new Response('', { status: steam.inventory })
    return Response.json({
      success: 1,
      assets: [{ classid: '1', instanceid: '0', amount: '2' }],
      descriptions: [{ classid: '1', instanceid: '0', market_hash_name: 'Case', name: 'Case', marketable: 1, tradable: 1 }],
    })
  })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => vi.unstubAllGlobals())

async function get(url = URL_OK) {
  const { GET } = await import('../api/inventory.js')
  const res = await GET(new Request(url, { headers: { 'x-real-ip': '9.9.9.9' } }))
  return { res, body: (await res.json()) as any }
}

describe('GET /api/inventory handler', () => {
  it('fresh cache hit: no Steam inventory call, profile from cache, CDN-cacheable', async () => {
    h.db = fakeDb([row(`inv:${ID}:730`, { v: 1, partial: false, groups: GROUPS }, true), row(`profile:${ID}`, PROFILE, true)])
    const { res, body } = await get()
    expect(res.status).toBe(200)
    expect(body.fromCache).toBe(true)
    expect(body.staleInventory).toBe(false)
    expect(body.profile.personaName).toBe('Cached Name')
    expect(body.totals.valueCents).toBe(500)
    expect(steamCalls).toEqual([])
    expect(res.headers.get('cache-control')).toBe('public, s-maxage=300, stale-while-revalidate=300')
  })

  it('live fetch writes the cache and returns §9 public caching', async () => {
    const db = fakeDb([])
    h.db = db
    const { res, body } = await get()
    expect(res.status).toBe(200)
    expect(body.fromCache).toBe(false)
    expect(steamCalls).toContain('inventory')
    expect(db.store.has(`inv:${ID}:730`)).toBe(true)
    expect(db.store.get(`profile:${ID}`)).toBeDefined()
    expect(res.headers.get('cache-control')).toBe('public, s-maxage=300, stale-while-revalidate=300')
  })

  it('Steam 429 with a stale row: serves it as stale with short caching, and starts the cooldown', async () => {
    const db = fakeDb([row(`inv:${ID}:730`, { v: 1, partial: false, groups: GROUPS }, false), row(`profile:${ID}`, PROFILE, true)])
    h.db = db
    steam.inventory = 429
    const first = await get()
    expect(first.res.status).toBe(200)
    expect(first.body.staleInventory).toBe(true)
    expect(first.res.headers.get('cache-control')).toBe('public, s-maxage=60')
    expect(db.store.has('steam:cooldown')).toBe(true)
    steamCalls = []
    const second = await get()
    expect(second.body.staleInventory).toBe(true)
    expect(steamCalls).not.toContain('inventory') // cooldown: no new Steam call
  })

  it('cooldown active and nothing cached -> 503 BUSY with Retry-After, no-store', async () => {
    h.db = fakeDb([row('steam:cooldown', { until: 1 }, true), row(`profile:${ID}`, PROFILE, true)])
    const { res, body } = await get()
    expect(res.status).toBe(503)
    expect(body.error.code).toBe('BUSY')
    expect(Number(res.headers.get('retry-after'))).toBeGreaterThan(0)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(steamCalls).not.toContain('inventory')
  })

  it('403 from Steam -> INVENTORY_PRIVATE, no-store, never served from stale cache', async () => {
    h.db = fakeDb([row(`inv:${ID}:730`, { v: 1, partial: false, groups: GROUPS }, false), row(`profile:${ID}`, PROFILE, true)])
    steam.inventory = 403
    const { res, body } = await get()
    expect(res.status).toBe(403)
    expect(body.error.code).toBe('INVENTORY_PRIVATE')
    expect(res.headers.get('cache-control')).toBe('no-store')
  })

  it('Supabase down: still 200, prices.source null, short caching', async () => {
    h.db = null
    const { res, body } = await get()
    expect(res.status).toBe(200)
    expect(body.prices.source).toBeNull()
    expect(body.prices.stale).toBe(false)
    expect(body.items[0].priceStatus).toBe('unknown')
    expect(res.headers.get('cache-control')).toBe('public, s-maxage=60')
  })

  it('profile lookup failing falls back to a stale profile row so a cached inventory is still served', async () => {
    h.db = fakeDb([row(`inv:${ID}:730`, { v: 1, partial: false, groups: GROUPS }, true), row(`profile:${ID}`, PROFILE, false)])
    steam.profile = 500
    const { res, body } = await get()
    expect(res.status).toBe(200)
    expect(body.profile.personaName).toBe('Cached Name')
    expect(body.fromCache).toBe(true)
  })

  it('profile lookup failing with no profile row keeps the Steam error', async () => {
    h.db = fakeDb([row(`inv:${ID}:730`, { v: 1, partial: false, groups: GROUPS }, true)])
    steam.profile = 429
    const { res, body } = await get()
    expect(res.status).toBe(429)
    expect(body.error.code).toBe('STEAM_RATE_LIMITED')
    expect(res.headers.get('cache-control')).toBe('no-store')
  })

  it('per-IP limit -> 429 RATE_LIMITED with Retry-After no larger than the window', async () => {
    h.db = fakeDb([], { rlAllow: false })
    const { res, body } = await get()
    expect(res.status).toBe(429)
    expect(body.error.code).toBe('RATE_LIMITED')
    const ra = Number(res.headers.get('retry-after'))
    expect(ra).toBeGreaterThanOrEqual(1)
    expect(ra).toBeLessThanOrEqual(60)
    expect(res.headers.get('cache-control')).toBe('no-store')
  })

  it('non-canonical query -> 400 INVALID_INPUT before any I/O', async () => {
    h.db = fakeDb([])
    const { res, body } = await get(`https://x.test/api/inventory?appid=730&steamid=${ID}`)
    expect(res.status).toBe(400)
    expect(body.error.code).toBe('INVALID_INPUT')
    expect(steamCalls).toEqual([])
  })
})
