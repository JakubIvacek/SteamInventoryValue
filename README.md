<p align="center">
  <img src="public/favicon.svg" alt="Steam Inventory Value" width="96">
</p>

<h1 align="center">Steam Inventory Value</h1>

<p align="center">
  Paste a Steam profile, pick a game, see what the inventory is worth — priced from Skinport, in EUR, USD or GBP.
</p>

<p align="center">
  <a href="https://steam-inventory-value.vercel.app"><img alt="Live demo" src="https://img.shields.io/badge/live%20demo-steam--inventory--value.vercel.app-3987e5?style=flat-square&logo=vercel&logoColor=white"></a>
  <img alt="Version" src="https://img.shields.io/badge/version-0.1.0-2b2e33?style=flat-square">
  <img alt="Vue 3" src="https://img.shields.io/badge/Vue-3-42b883?style=flat-square&logo=vuedotjs&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178c6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-3ecf8e?style=flat-square&logo=supabase&logoColor=white">
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-brightgreen?style=flat-square"></a>
</p>

<p align="center">
  <b>→ Try it live: <a href="https://steam-inventory-value.vercel.app">steam-inventory-value.vercel.app</a></b>
</p>

---

## What is this

Paste a Steam profile (URL, vanity name or SteamID64), pick Counter-Strike 2, Dota 2, Team Fortress 2 or Rust, and get an estimated value of the inventory, printed as an appraisal receipt: the top five items, a total, and below it a searchable, sortable list of every item. Prices come from [Skinport](https://skinport.com) (EUR) and are converted to USD/GBP at the ECB rate. Not affiliated with Valve.

Two decisions define it. Prices are never fetched per request: a Supabase edge function refreshes them into Postgres on a schedule (every 6 hours per game, FX daily), so a lookup only has to fetch the inventory itself. And because Steam rate-limits Vercel's egress IPs, inventory pages are fetched through a second Supabase edge function (`steam-inventory`, eu-central-1) that the Vercel API calls as a proxy.

## Screenshots

<p align="center">
  <img src="docs/screenshots/home.png" alt="Home page with profile input and game picker" width="100%">
  <br><em>Home — profile link, vanity name or SteamID64, then pick a game; or open one of the example inventories</em>
</p>

<p align="center">
  <img src="docs/screenshots/results.png" alt="Inventory results as an appraisal receipt with the top items and the total" width="100%">
  <br><em>Results — the appraisal receipt: top five items, the rest folded into one line, and the total</em>
</p>

<p align="center">
  <img src="docs/screenshots/results-table.png" alt="Searchable, sortable list of every item" width="100%">
  <br><em>Item list — search by name, filter on hold / no price, sort by name, quantity, unit price or total</em>
</p>

<p align="center">
  <img src="docs/screenshots/results-mobile.png" alt="Inventory results on a phone-width screen" width="280">
  <br><em>Results at phone width (400 px)</em>
</p>

<sub>Screenshots use the public Counter-Strike 2 inventory of SteamID64 <a href="https://steam-inventory-value.vercel.app/inventory/76561198152168882/730">76561198152168882</a>.</sub>

## Features

- **Flexible profile input** — profile URL, vanity name or SteamID64 (`/api/resolve` turns it into a SteamID64); one-click example inventories on the home page
- **Four games** — Counter-Strike 2, Dota 2, Team Fortress 2, Rust (Steam Community items are hidden: there is no free bulk price source)
- **Estimated value** — total, item and stack counts, and per-status counts: priced, approximate, on hold, no price, not marketable
- **Appraisal receipt** — the top five items with images, the rest folded into one line, the total, and the share of the most valuable item when it is 20 % or more
- **Item list** — search by name, filter on hold / no price, sort by name / quantity / unit price / total; renders 50 rows at a time, so inventories of thousands of items stay fast
- **Currencies** — EUR, USD, GBP (Skinport EUR converted via Frankfurter/ECB rates)
- **Trade-held items** — temporarily non-marketable items are valued and included in the total, marked "on hold"
- **10 languages** — English, Slovak, Czech, German, Polish, Spanish, Brazilian Portuguese, Russian, Simplified Chinese and Japanese (`vue-i18n`)
- **Privacy** — no accounts or cookies; IP addresses are only stored hashed, for rate limiting
- **Fail-soft backend** — every Supabase dependency fails open; cached inventory responses are served from the CDN/DB cache

## Limitations

- **Steam budget** — a global budget of 6 inventory pages per minute is shared across all users. Cache and CDN hits are unlimited; only fresh Steam fetches count.
- **Skinport coverage** — illiquid items often have no Skinport price and show as "no price".
- **Doppler phases** — priced at the lowest phase (approximate).
- **TF2 Unusuals** — priced effect-agnostic (approximate).
- **Hosting** — Vercel Hobby is personal / non-commercial use only: no ads or monetisation while hosted there.
- **Estimate only** — Skinport suggested price is not what Steam Market or a trade would actually get you.

## Getting started

1. `npm i`; `npm i -g vercel`; `vercel link`.
2. Steam Web API key: https://steamcommunity.com/dev/apikey.
3. Supabase project (free): `supabase link`, `supabase db push` (applies `0001_init.sql`), `supabase functions deploy refresh-prices --no-verify-jwt`, `supabase secrets set REFRESH_SECRET=$(openssl rand -hex 32)` (keep the value). Invoke the function once per app id manually (`{"app_id":730}`, `570`, `440`, `252490`, and `{"fx":true}`) with header `x-refresh-secret`. Then copy `supabase/manual/cron.sql.example` to `supabase/manual/cron.sql`, fill in the project URL and the **same** REFRESH_SECRET, and run it once in the Dashboard SQL editor (never commit the filled copy; `supabase/manual/*.sql` is gitignored). Enable pg_cron / pg_net in Dashboard -> Integrations if `create extension` fails.
4. Inventory proxy (needed when Steam rate-limits your host's egress IPs, as it does Vercel's): `supabase functions deploy steam-inventory --no-verify-jwt` and `supabase secrets set STEAM_PROXY_SECRET=$(openssl rand -hex 32)` (keep the value; it must equal the Vercel env var of the same name).
5. Vercel env (Production + Preview + Development): `STEAM_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `IP_HASH_SALT`, plus `STEAM_PROXY_URL` and `STEAM_PROXY_SECRET` to route inventory fetches through the proxy (both must be set, otherwise Vercel fetches Steam directly). Then `vercel env pull .env.local`. The Supabase CLI masks secret keys unless you run `supabase projects api-keys --reveal`.
6. `npm run dev:full` (= `vercel dev`) runs UI + API locally. `npm run dev` runs the UI only; set `VITE_API_MOCK=1` for fixtures from `src/api/mock.ts`, and in dev use `?mockError=CODE` to force any API error.
7. Deploy: `vercel --prod`.

Scripts: `npm run build`, `npm run typecheck:api`, `npm test`.

Env reference (see `.env.example`, `api/_lib/env.ts`):

| Variable | Where | Required |
| --- | --- | --- |
| `STEAM_API_KEY`, `IP_HASH_SALT` | Vercel | yes |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Vercel | optional (everything fails open without it) |
| `STEAM_PROXY_URL`, `STEAM_PROXY_SECRET` | Vercel | optional, both or neither |
| `REFRESH_SECRET`, `STEAM_PROXY_SECRET` | Supabase edge function secrets (`supabase secrets set`) | yes for the respective function |
| `VITE_API_MOCK=1` | local, UI-only dev | no |

## Tech stack

- **Frontend:** Vue 3 + Vite + TypeScript, vue-i18n, IBM Plex (self-hosted via Fontsource)
- **API:** Vercel Node functions in `api/` (`resolve`, `inventory`, `health`), region `fra1`
- **Data:** Supabase Postgres (`prices`, `price_sources`, `fx_rates`, `api_cache`, `rate_limits`; RPCs `get_prices`, `rl_hit`, `housekeeping`), pg_cron, two edge functions
- **Prices:** Skinport suggested price (EUR); FX from Frankfurter (ECB)
- **Tests:** Vitest

## Project structure

- `src/` — Vue SPA (`views`/`components`/`composables`, `api/` client + mock, `i18n/locales`, 10 languages)
- `api/` — Vercel functions; `api/_lib/` holds Steam, pricing, cache, rate-limit and env helpers
- `shared/` — types, game config and SteamID parsing shared by UI and API
- `supabase/migrations/0001_init.sql` — schema and RPCs
- `supabase/functions/refresh-prices` — price + FX ingestion (pg_cron: every 6 h per game, FX daily, housekeeping every 30 min)
- `supabase/functions/steam-inventory` — Steam inventory proxy
- `supabase/manual/cron.sql.example` — cron template (fill in and run once in the Dashboard)
- `tests/` — Vitest suites

<details>
<summary><b>Ops notes</b></summary>

> Carried over from the previous README; the Phase 0 / S1 note predates the `steam-inventory` proxy (see Getting started, step 4).

- **On-hold detector (TODO).** Temporarily trade-held items are valued as `on_hold` only via the `market_marketable_restriction > 0` rule (plus "a price row exists"). The `cache_expiration` and `owner_descriptions` ("Tradable/Marketable After") signals are NOT implemented; see `detectHeldUntil` in `api/_lib/steamInventory.ts`. Verify them against a real trade-held CS2 inventory before adding.
- **Phase 0 spikes still pending** (S1 Steam rate limits from Vercel egress, S2 market search/render, S3 edge-function CPU on the full CS2 payload, S4 `get_prices` with 1,500 names). The 6 pages/min Steam budget in `api/inventory.ts` is a starting value pending S1. S3 note: Skinport TF2 alone returned ~81k rows on 2026-12-04, well above the plan's 5k estimate, so check CPU/memory and DB size for 440 specifically; fallback is a Vercel runner (D3).
- **DB size** (free cap 500 MB, read-only when exceeded): `select pg_size_pretty(pg_database_size(current_database()));`
- **Match rate** per game (priced marketable groups / marketable groups) is not recorded yet; it needs the deployed DB and real inventories (Phase 3 acceptance).
- Not verified without a deployed Supabase/Vercel: limiter + cache behaviour against the real DB, `vercel dev` ESM import resolution, grants (`anon` must get permission denied on `rl_hit` / `get_prices`), edge function under Deno.

</details>

---

License: [MIT](./LICENSE)
