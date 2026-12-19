const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const
const LONG_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const

const countryNames = new Intl.DisplayNames(['en'], { type: 'region' })

/** "Japan" for "JP"; falls back to the code if it is not a region code. */
export function countryName(code: string): string {
  try {
    return countryNames.of(code) ?? code
  } catch {
    return code
  }
}

/** "March 2026" (UTC). */
export function monthYear(iso: string): string {
  const d = new Date(iso)
  return `${LONG_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

/** "2 Mar – 16 Apr 2026", "5 – 15 Jun 2024", or "10 Jan 2025" (UTC). */
export function dateRange(startIso: string, endIso: string): string {
  const s = new Date(startIso)
  const e = new Date(endIso)
  const sameYear = s.getUTCFullYear() === e.getUTCFullYear()
  const sameMonth = sameYear && s.getUTCMonth() === e.getUTCMonth()
  const end = `${e.getUTCDate()} ${MONTHS[e.getUTCMonth()]} ${e.getUTCFullYear()}`
  if (sameMonth && s.getUTCDate() === e.getUTCDate()) return end
  if (sameMonth) return `${s.getUTCDate()} – ${end}`
  const start = `${s.getUTCDate()} ${MONTHS[s.getUTCMonth()]}`
  return sameYear
    ? `${start} – ${end}`
    : `${start} ${s.getUTCFullYear()} – ${end}`
}
