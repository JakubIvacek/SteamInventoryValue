import { describe, expect, it } from 'vitest'
import { isSteamId64, parseProfileInput } from '../shared/steamid.js'

const ID = '76561198000000000'

describe('parseProfileInput', () => {
  it('parses a /profiles/ URL', () => {
    expect(parseProfileInput(`https://steamcommunity.com/profiles/${ID}/inventory/?x=1#y`)).toEqual({ kind: 'steamid', steamid: ID })
    expect(parseProfileInput(`http://www.steamcommunity.com/profiles/${ID}`)).toEqual({ kind: 'steamid', steamid: ID })
  })
  it('parses an /id/ vanity URL', () => {
    expect(parseProfileInput('https://steamcommunity.com/id/gaben/')).toEqual({ kind: 'vanity', vanity: 'gaben' })
    expect(parseProfileInput('  https://steamcommunity.com/id/some_user-1/games?tab=all ')).toEqual({ kind: 'vanity', vanity: 'some_user-1' })
  })
  it('parses a bare SteamID64', () => {
    expect(parseProfileInput(ID)).toEqual({ kind: 'steamid', steamid: ID })
  })
  it('parses a bare vanity', () => {
    expect(parseProfileInput('gaben')).toEqual({ kind: 'vanity', vanity: 'gaben' })
  })
  it('accepts future 7656120… ids', () => {
    expect(parseProfileInput('76561202255233023')).toEqual({ kind: 'steamid', steamid: '76561202255233023' })
    expect(isSteamId64('76561202255233023')).toBe(true)
  })
  it('rejects junk', () => {
    for (const bad of ['', '   ', 'a', 'has space', 'x'.repeat(33), 'https://evil.com/id/gaben', 'https://steamcommunity.com/id/', 'https://steamcommunity.com/profiles/123', '12345678901234567', '76561197960265727', 'ftp://steamcommunity.com/id/x', 'a'.repeat(300)]) {
      expect(parseProfileInput(bad), JSON.stringify(bad)).toBeNull()
    }
  })
  it('rejects ids below the individual-account minimum', () => {
    expect(isSteamId64('76561197960265728')).toBe(false)
    expect(isSteamId64('76561197960265729')).toBe(true)
  })
})
