import { GAMES } from '../shared/games.js'
import { json } from './_lib/http.js'

export async function GET(_request: Request): Promise<Response> {
  return json(
    { ok: true, commit: process.env.VERCEL_GIT_COMMIT_SHA ?? null, games: GAMES.filter((g) => g.enabled).length },
    200,
    'no-store',
  )
}
