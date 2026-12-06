// Supabase Edge Function (Deno). Deploy with `--no-verify-jwt`; authenticates via the x-proxy-secret header.
// Thin pass-through for ONE Steam inventory page (plan D4): Steam throttles Vercel's egress IPs, Supabase's are not.
//   GET ?steamid=<id64>&appid=<id>&contextid=<id>[&start_assetid=<id>]  -> Steam status + body, unchanged
// All limiting, caching and grouping stay in the Vercel /api/inventory function.
import { timingSafeEqual } from '../_shared/ingest.ts'

const ALLOWED = new Map([[730, 2], [570, 2], [440, 2], [252490, 2], [753, 6]]) // appid -> contextid
const STEAM_TIMEOUT_MS = 9_000

function fail(status: number, message: string): Response {
  return new Response(JSON.stringify({ error: message }), { status, headers: { 'Content-Type': 'application/json' } })
}

Deno.serve(async (req) => {
  const secret = Deno.env.get('STEAM_PROXY_SECRET') ?? ''
  if (secret.length < 32 || !timingSafeEqual(req.headers.get('x-proxy-secret') ?? '', secret)) return fail(401, 'unauthorized')
  if (req.method !== 'GET') return fail(405, 'method not allowed')

  // Every value is validated before it goes into the Steam URL (no SSRF surface).
  const q = new URL(req.url).searchParams
  const steamid = q.get('steamid') ?? ''
  const appid = Number(q.get('appid'))
  const contextid = Number(q.get('contextid'))
  const start = q.get('start_assetid')
  if (!/^7656\d{13}$/.test(steamid)) return fail(400, 'bad steamid')
  if (ALLOWED.get(appid) !== contextid) return fail(400, 'bad appid/contextid')
  if (start !== null && !/^\d{1,20}$/.test(start)) return fail(400, 'bad start_assetid')

  const qs = new URLSearchParams({ l: 'english', count: '2000' })
  if (start) qs.set('start_assetid', start)
  let res: Response
  try {
    res = await fetch(`https://steamcommunity.com/inventory/${steamid}/${appid}/${contextid}?${qs}`, {
      signal: AbortSignal.timeout(STEAM_TIMEOUT_MS),
      headers: { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0 (compatible; SteamInventoryValue)' },
    })
  } catch {
    return fail(504, 'steam request failed or timed out')
  }
  // Pass Steam's status through so the caller's existing 403/429/5xx mapping keeps working.
  return new Response(res.body, {
    status: res.status,
    headers: { 'Content-Type': res.headers.get('Content-Type') ?? 'application/json' },
  })
})
