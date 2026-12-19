// Builds content/travel/travel.json from the sample fixture. Run: bun run travel:build
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseTravelData } from '../../lib/travel/schema'
import { buildTravelData } from './build'
import { SAMPLE } from './fixtures/sample'

const OUT_FILE = path.join(process.cwd(), 'content', 'travel', 'travel.json')

function main(): void {
  const { data, unplaced } = buildTravelData(SAMPLE)
  const valid = parseTravelData(data)
  mkdirSync(path.dirname(OUT_FILE), { recursive: true })
  writeFileSync(OUT_FILE, `${JSON.stringify(valid, null, 2)}\n`)

  console.log(`${valid.albums.length} albums`)
  console.log(`${valid.stops.length} stops, ${valid.photos.length} photos`)
  if (unplaced.length > 0) {
    console.log(`${unplaced.length} unplaced: ${unplaced.map((p) => p.id).join(', ')}`)
  }
  console.log(`wrote ${path.relative(process.cwd(), OUT_FILE)}`)
}

try {
  main()
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
