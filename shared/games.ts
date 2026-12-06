export interface GameConfig {
  appid: number
  contextid: number
  key: 'cs2' | 'dota2' | 'tf2' | 'rust' | 'steam'
  label: string
  priceSource: 'skinport' | null
  enabled: boolean
}

export const GAMES: GameConfig[] = [
  { appid: 730, contextid: 2, key: 'cs2', label: 'Counter-Strike 2', priceSource: 'skinport', enabled: true },
  { appid: 570, contextid: 2, key: 'dota2', label: 'Dota 2', priceSource: 'skinport', enabled: true },
  { appid: 440, contextid: 2, key: 'tf2', label: 'Team Fortress 2', priceSource: 'skinport', enabled: true },
  { appid: 252490, contextid: 2, key: 'rust', label: 'Rust', priceSource: 'skinport', enabled: true },
  // D1: hidden in the MVP — Skinport has no 753 feed and Steam market search/render is gone.
  { appid: 753, contextid: 6, key: 'steam', label: 'Steam Community', priceSource: null, enabled: false },
]

export const ALLOWED_APPIDS: ReadonlySet<number> = new Set(GAMES.filter((g) => g.enabled).map((g) => g.appid))

export function getGame(appid: number): GameConfig | undefined {
  return GAMES.find((g) => g.appid === appid && g.enabled)
}
