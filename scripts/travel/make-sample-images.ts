// Writes one placeholder SVG per sample photo. Run: bun scripts/travel/make-sample-images.ts
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { buildTravelData } from './build'
import { SAMPLE, SAMPLE_TINTS } from './fixtures/sample'

const OUT_DIR = path.join(process.cwd(), 'public', 'travel', 'sample')

const escapeXml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

interface Labelled {
  readonly width: number
  readonly height: number
  readonly place: string
}

export function sampleSvg(photo: Labelled, tint: string): string {
  const { width, height } = photo
  const big = Math.round(Math.min(width, height) * 0.16)
  const small = Math.round(big * 0.4)
  const place = escapeXml(photo.place)
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<rect width="${width}" height="${height}" fill="${tint}"/>`,
    `<text x="50%" y="48%" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="${big}" fill="#f2eee4">SAMPLE</text>`,
    `<text x="50%" y="58%" text-anchor="middle" font-family="sans-serif" font-size="${small}" fill="#f2eee4">${place}</text>`,
    `</svg>`,
    '',
  ].join('\n')
}

/** Labelled with the published place, so a pinned photo's own place name never reaches a committed file. */
function main(): void {
  mkdirSync(OUT_DIR, { recursive: true })
  const placed = buildTravelData(SAMPLE).data.photos
  for (const photo of placed) {
    writeFileSync(path.join(OUT_DIR, `${photo.id}.svg`), sampleSvg(photo, SAMPLE_TINTS[photo.id]))
  }
  console.log(`wrote ${placed.length} images to ${path.relative(process.cwd(), OUT_DIR)}`)
}

main()
