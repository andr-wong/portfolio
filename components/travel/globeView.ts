import { albumRoute, allCountries } from '@/lib/travel/atlas'
import type { Album, TravelData } from '@/lib/travel/types'
import type { MapView } from './map/MapPort'

/** No album highlighted: every country lit, no routes. An album highlighted: only its countries and its route. */
export function globeView(data: TravelData, highlightedSlug: string | null): MapView {
  const album = data.albums.find((a) => a.slug === highlightedSlug)
  if (!album) {
    return { countries: allCountries(data), routes: [], routeProgress: 1, dots: [], activeDotId: null }
  }
  const route = albumRoute(album, data)
  return {
    countries: [...album.countries],
    routes: route.length > 0 ? [route] : [],
    routeProgress: 1,
    dots: [],
    activeDotId: null,
  }
}

export function albumsForCountry(data: TravelData, iso: string): readonly Album[] {
  return data.albums.filter((album) => album.countries.includes(iso))
}
