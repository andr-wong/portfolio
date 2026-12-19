import { albumRoute } from '@/lib/travel/atlas'
import type { StoryState } from '@/lib/travel/timeline'
import type { Album, Stop, TravelData } from '@/lib/travel/types'
import type { MapView } from './map/MapPort'

/**
 * The album's countries, its route drawn to the state's progress, one dot per stop, and the
 * current stop pulsing until its photo fills the screen: nothing moves under a full photo.
 */
export function storyMapView(album: Album, data: TravelData, state: StoryState): MapView {
  const route = albumRoute(album, data)
  const dots = album.stopIds
    .map((id) => data.stops.find((s) => s.id === id))
    .filter((s): s is Stop => s !== undefined)
    .map((s) => ({ id: s.id, coord: s.center }))
  return {
    countries: [...album.countries],
    routes: route.length > 0 ? [route] : [],
    routeProgress: state.routeProgress,
    dots,
    activeDotId: state.open < 1 ? state.stopId : null,
  }
}
