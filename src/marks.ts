import type { Reading } from './readAd'

export type Place = 'job' | 'hours' | 'pay' | 'scam'
export type Piece = { text: string; at?: Place }

const PLACES: Record<keyof Reading['found'], Place> = {
  job: 'job', agency: 'job', hours: 'hours', wage: 'pay', holidayPay: 'pay', probation: 'pay',
}

/** Splits the ad into plain text and the words each answer was read from. */
export function markAd(ad: string, found: Reading['found'], scamQuotes: string[]): Piece[] {
  // One character for one, so positions still match the ad as pasted.
  const text = ad.replace(/[〜∼～]/g, '~')
  const words = [
    ...scamQuotes.map((quote) => ({ quote, at: 'scam' as Place })),
    ...Object.entries(found).flatMap(([key, value]) =>
      (key === 'wage' ? [value] : value.split(/[,;]\s*/)).map((quote) => ({ quote, at: PLACES[key as keyof Reading['found']] }))),
  ]
  const spans: { start: number; end: number; at: Place }[] = []
  for (const { quote, at } of words) {
    const start = text.indexOf(quote)
    const end = start + quote.length
    // One letter, such as a lone weekday, can match anywhere.
    if (quote.length < 2 || start < 0 || spans.some((s) => start < s.end && end > s.start)) continue
    spans.push({ start, end, at })
  }
  spans.sort((a, b) => a.start - b.start)

  const pieces: Piece[] = []
  let from = 0
  for (const { start, end, at } of spans) {
    if (start > from) pieces.push({ text: ad.slice(from, start) })
    pieces.push({ text: ad.slice(start, end), at })
    from = end
  }
  if (from < ad.length) pieces.push({ text: ad.slice(from) })
  return pieces
}
