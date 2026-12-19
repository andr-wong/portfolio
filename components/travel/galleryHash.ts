const PREFIX = '#all-'

/** '#all-<stopId>' gives the stop id when that stop exists, otherwise null. */
export function parseGalleryHash(hash: string, stopIds: readonly string[]): string | null {
  if (!hash.startsWith(PREFIX)) return null
  const id = hash.slice(PREFIX.length)
  return stopIds.includes(id) ? id : null
}

export function galleryHash(stopId: string): string {
  return `${PREFIX}${stopId}`
}
