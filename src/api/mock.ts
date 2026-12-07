import type { InventoryItem, InventoryResponse, InventoryTotals, SteamProfile } from '../../shared/apiTypes.js'

const profile: SteamProfile = {
  steamid: '76561198000000000',
  personaName: 'Mock Trader',
  avatarUrl: 'https://avatars.steamstatic.com/fef49e7fa7e1997310d705b2a6158ff8dc1cdfeb_full.jpg',
  profileUrl: 'https://steamcommunity.com/profiles/76561198000000000',
}

const item = (
  key: string,
  name: string,
  type: string,
  quantity: number,
  unitPriceCents: number | null,
  priceStatus: InventoryItem['priceStatus'],
  extra: Partial<InventoryItem> = {},
): InventoryItem => ({
  key,
  marketHashName: name,
  name,
  type,
  iconUrl: '',
  quantity,
  marketable: priceStatus !== 'not_marketable',
  tradable: true,
  unitPriceCents,
  priceStatus,
  ...extra,
})

const items: InventoryItem[] = [
  item('1_0', '★ Butterfly Knife | Doppler (Factory New)', 'Covert Knife', 1, 112000, 'approx', { nameColor: '8650ac' }),
  item('2_0', 'AWP | Asiimov (Field-Tested)', 'Covert Sniper Rifle', 1, 6450, 'priced', { nameColor: 'eb4b4b' }),
  item('3_0', 'AK-47 | Redline (Field-Tested)', 'Classified Rifle', 2, 2890, 'priced', { nameColor: 'd32ce6' }),
  item('4_0', 'Sticker | Natus Vincere (Holo) | Austin 2025', 'Remarkable Sticker', 3, 1900, 'on_hold'),
  item('5_0', 'Operation Breakout Weapon Case', 'Base Grade Container', 24, 85, 'priced'),
  item('6_0', 'Glock-18 | Fade (Factory New)', 'Restricted Pistol', 1, null, 'unknown', { nameColor: '8847ff' }),
  item('7_0', 'Service Medal 2024', 'Collectible', 1, null, 'not_marketable'),
]

function totalsOf(list: InventoryItem[]): InventoryTotals {
  const t: InventoryTotals = {
    valueCents: 0, itemCount: 0, groupCount: list.length, pricedCount: 0,
    approxCount: 0, onHoldCount: 0, unknownCount: 0, notMarketableCount: 0,
  }
  for (const i of list) {
    t.itemCount += i.quantity
    if (i.priceStatus === 'unknown') t.unknownCount += i.quantity
    else if (i.priceStatus === 'not_marketable') t.notMarketableCount += i.quantity
    else {
      t.pricedCount += i.quantity
      t.valueCents += (i.unitPriceCents ?? 0) * i.quantity
      if (i.priceStatus === 'approx') t.approxCount += i.quantity
      if (i.priceStatus === 'on_hold') t.onHoldCount += i.quantity
    }
  }
  return t
}

/** Realistic fixture for `npm run dev` without functions (VITE_API_MOCK=1). Totals are derived, not hand-typed. */
export function mockInventory(appid: number, steamid = profile.steamid): InventoryResponse {
  const now = new Date()
  // Dev-only: `?mockEmpty=1` returns an empty inventory so the empty state can be reproduced.
  const list = import.meta.env.DEV && new URLSearchParams(window.location.search).get('mockEmpty') === '1' ? [] : items
  return {
    profile: { ...profile, steamid, profileUrl: `https://steamcommunity.com/profiles/${steamid}` },
    appid,
    items: list,
    totals: totalsOf(list),
    truncated: false,
    prices: { source: 'skinport', updatedAt: new Date(now.getTime() - 3 * 3600 * 1000).toISOString(), stale: false },
    fx: { base: 'EUR', rates: { USD: 1.085, GBP: 0.845 }, date: now.toISOString().slice(0, 10) },
    fetchedAt: new Date(now.getTime() - 120 * 1000).toISOString(),
    fromCache: true,
    staleInventory: false,
  }
}

export function mockProfile(steamid: string): SteamProfile {
  return { ...profile, steamid, profileUrl: `https://steamcommunity.com/profiles/${steamid}` }
}
