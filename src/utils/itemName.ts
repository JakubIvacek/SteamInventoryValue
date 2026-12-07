const WEAR_RE = /^(.*?)\s*\((Factory New|Minimal Wear|Field-Tested|Well-Worn|Battle-Scarred)\)\s*$/

/** Splits "AK-47 | Redline (Field-Tested)" into the name and its CS wear; wear is null for everything else. */
export function splitWear(name: string): { base: string; wear: string | null } {
  const m = WEAR_RE.exec(name)
  return m ? { base: m[1], wear: m[2] } : { base: name, wear: null }
}

/**
 * Display name and wear for an item. Steam's display `name` omits the wear ("★ Bayonet | Doppler"),
 * so the wear comes from the market hash name ("… (Factory New)") when the name has none.
 */
export function nameParts(item: { name: string; marketHashName: string }): { base: string; wear: string | null } {
  const fromName = splitWear(item.name)
  return { base: fromName.base, wear: fromName.wear ?? splitWear(item.marketHashName).wear }
}
