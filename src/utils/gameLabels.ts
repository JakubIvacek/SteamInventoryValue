import type { GameConfig } from '../../shared/games.js'

// Brand names, not translated. Long form where there is room, short form on narrow screens.
const LONG: Record<GameConfig['key'], string> = { cs2: 'Counter-Strike 2', dota2: 'Dota 2', tf2: 'TF2', rust: 'Rust', steam: 'Steam' }
const SHORT: Record<GameConfig['key'], string> = { cs2: 'CS2', dota2: 'Dota 2', tf2: 'TF2', rust: 'Rust', steam: 'Steam' }

export const longGameLabel = (g: GameConfig): string => LONG[g.key]
export const shortGameLabel = (g: GameConfig): string => SHORT[g.key]
