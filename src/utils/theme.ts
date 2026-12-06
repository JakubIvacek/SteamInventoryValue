/** Read a CSS custom property from :root, so chart colors stay in sync with tokens.css. */
export function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}
