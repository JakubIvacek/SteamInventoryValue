// Supabase Edge Function (Deno). Deploy with `--no-verify-jwt`; authenticates via the x-refresh-secret header.
//   POST {"app_id": 730}  -> Skinport /v1/items -> prices upsert + price_sources
//   POST {"fx": true}     -> Frankfurter v2 -> fx_rates upsert
import { createClient } from 'npm:@supabase/supabase-js@2'
import {
  chunk,
  mapAndDedupe,
  timingSafeEqual,
  UPSERT_BATCH_SIZE,
  type SkinportItem,
} from '../_shared/ingest.ts'

const ALLOWED_APP_IDS = new Set([730, 570, 440, 252490])
const SKINPORT_TIMEOUT_MS = 100_000
const FX_TIMEOUT_MS = 15_000

const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', {
  auth: { persistSession: false, autoRefreshToken: false },
})

function respond(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

async function recordFailure(appid: number, message: string): Promise<void> {
  const { error } = await supabase.from('price_sources').upsert(
    { appid, source: 'skinport', last_attempt_at: new Date().toISOString(), last_error: message.slice(0, 500) },
    { onConflict: 'appid' },
  )
  if (error) console.error('price_sources failure write failed', error.message)
}

async function refreshSkinport(appid: number): Promise<Response> {
  const attemptedAt = new Date().toISOString()
  // No retry on any failure: Skinport extends the block for every request made while limited.
  let items: SkinportItem[]
  try {
    const res = await fetch(`https://api.skinport.com/v1/items?app_id=${appid}&currency=EUR`, {
      headers: { 'Accept-Encoding': 'br', Accept: 'application/json' },
      signal: AbortSignal.timeout(SKINPORT_TIMEOUT_MS),
    })
    if (!res.ok) {
      const msg = `skinport HTTP ${res.status}`
      await recordFailure(appid, msg)
      return respond(502, { ok: false, error: msg })
    }
    const parsed: unknown = await res.json()
    if (!Array.isArray(parsed)) throw new Error('skinport response is not an array')
    items = parsed as SkinportItem[]
  } catch (e) {
    const msg = `skinport fetch/parse failed: ${e instanceof Error ? e.message : String(e)}`
    await recordFailure(appid, msg)
    return respond(502, { ok: false, error: msg })
  }

  const rows = mapAndDedupe(items, appid, attemptedAt)
  if (rows.length === 0) {
    await recordFailure(appid, 'skinport returned no usable rows')
    return respond(502, { ok: false, error: 'no usable rows' })
  }

  for (const batch of chunk(rows, UPSERT_BATCH_SIZE)) {
    const { error } = await supabase.from('prices').upsert(batch, { onConflict: 'appid,market_hash_name,variant' })
    if (error) {
      await recordFailure(appid, `upsert failed: ${error.message}`)
      return respond(500, { ok: false, error: error.message })
    }
  }

  const { error } = await supabase.from('price_sources').upsert(
    {
      appid,
      source: 'skinport',
      last_success_at: new Date().toISOString(),
      last_attempt_at: attemptedAt,
      item_count: rows.length,
      last_error: null,
    },
    { onConflict: 'appid' },
  )
  if (error) return respond(500, { ok: false, error: error.message })
  return respond(200, { ok: true, appid, received: items.length, upserted: rows.length })
}

interface FrankfurterRate {
  date: string
  base: string
  quote: string
  rate: number
}

async function refreshFx(): Promise<Response> {
  try {
    const res = await fetch('https://api.frankfurter.dev/v2/rates?base=EUR&quotes=USD,GBP', {
      signal: AbortSignal.timeout(FX_TIMEOUT_MS),
    })
    if (!res.ok) return respond(502, { ok: false, error: `frankfurter HTTP ${res.status}` })
    const data: unknown = await res.json()
    if (!Array.isArray(data)) return respond(502, { ok: false, error: 'frankfurter response is not an array' })
    const now = new Date().toISOString()
    const rows = (data as FrankfurterRate[])
      .filter((r) => (r.quote === 'USD' || r.quote === 'GBP') && typeof r.rate === 'number' && r.rate > 0)
      .map((r) => ({ quote: r.quote, rate: r.rate, rate_date: r.date, fetched_at: now }))
    if (rows.length === 0) return respond(502, { ok: false, error: 'no usable fx rows' })
    const { error } = await supabase.from('fx_rates').upsert(rows, { onConflict: 'quote' })
    if (error) return respond(500, { ok: false, error: error.message })
    return respond(200, { ok: true, quotes: rows.map((r) => r.quote) })
  } catch (e) {
    return respond(502, { ok: false, error: `fx failed: ${e instanceof Error ? e.message : String(e)}` })
  }
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== 'POST') return respond(405, { ok: false, error: 'method not allowed' })

  const expected = Deno.env.get('REFRESH_SECRET') ?? ''
  const provided = req.headers.get('x-refresh-secret') ?? ''
  if (expected.length < 32 || !timingSafeEqual(provided, expected)) {
    return respond(401, { ok: false, error: 'unauthorized' })
  }

  let body: { app_id?: unknown; fx?: unknown }
  try {
    body = await req.json()
  } catch {
    return respond(400, { ok: false, error: 'invalid json' })
  }

  if (body.fx === true) return await refreshFx()
  if (typeof body.app_id === 'number' && ALLOWED_APP_IDS.has(body.app_id)) return await refreshSkinport(body.app_id)
  return respond(400, { ok: false, error: 'expected {"app_id": 730|570|440|252490} or {"fx": true}' })
})
